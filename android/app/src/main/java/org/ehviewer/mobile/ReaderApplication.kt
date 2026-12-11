package org.ehviewer.mobile

import android.app.Application
import android.content.Context
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkInfo
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import coil.ImageLoader
import coil.ImageLoaderFactory
import coil.disk.DiskCache
import coil.memory.MemoryCache
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.io.File

class ReaderApplication : Application(), ImageLoaderFactory {
    val preferences by lazy { PreferencesStore(this) }
    val sessions by lazy { SessionStore(this) }
    val library by lazy { LibraryStore(this) }
    val downloads by lazy { DownloadStore(this) }
    val network by lazy { Network(preferences, sessions) }
    val repository by lazy { GalleryRepository(this, preferences, sessions, network, downloads) }
    val updater by lazy { AppUpdater(this, network) }
    val transfer by lazy { DownloadQueue(this) }

    override fun newImageLoader(): ImageLoader = ImageLoader.Builder(this)
        .callFactory { okhttp3.Call.Factory { request -> network.covers().newCall(request) } }
        .memoryCache {
            MemoryCache.Builder(this)
                .maxSizePercent(0.30)
                .build()
        }
        .diskCache {
            DiskCache.Builder()
                .directory(File(cacheDir, "coil_covers"))
                .maxSizeBytes(128L * 1024 * 1024)
                .build()
        }
        .allowHardware(true)
        .respectCacheHeaders(false)
        .crossfade(120)
        .build()
}

class DownloadQueue(private val app: ReaderApplication) {
    private val manager = WorkManager.getInstance(app)
    private val locks = List(32) { Mutex() }
    val work: Flow<Map<String, WorkInfo>> = manager.getWorkInfosByTagFlow(TAG).map { list ->
        list.flatMap { info -> info.tags.filter { it.startsWith(PREFIX) }.map { it.removePrefix(PREFIX) to info } }
            .groupBy({ it.first }, { it.second }).mapValues { (_, work) ->
                work.firstOrNull { !it.state.isFinished } ?: work.first()
            }
    }

    fun enqueue(record: DownloadRecord) {
        app.downloads.add(record)
        val key = record.gallery.key
        val request = OneTimeWorkRequestBuilder<DownloadWorker>()
            .setInputData(workDataOf("gallery" to key))
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .addTag(TAG).addTag(PREFIX + key)
            .build()
        manager.enqueueUniqueWork(PREFIX + key, ExistingWorkPolicy.KEEP, request)
    }

    fun pause(key: String) {
        manager.cancelUniqueWork(PREFIX + key)
    }

    suspend fun remove(record: DownloadRecord) = withContext(Dispatchers.IO) {
        manager.cancelUniqueWork(PREFIX + record.gallery.key).result.get()
        lock(record.gallery.key).withLock { app.downloads.remove(record) }
    }

    fun lock(key: String) = locks[stripe(key, locks.size)]

    companion object {
        private const val TAG = "offline-download"
        private const val PREFIX = "gallery-download:"
    }
}

class DownloadWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        val app = applicationContext as ReaderApplication
        val key = inputData.getString("gallery") ?: return@withContext Result.failure()
        app.transfer.lock(key).withLock {
            val record = app.downloads.records.value[key] ?: return@withLock Result.failure()
            readerResult {
                val gallery = record.gallery
                val total = gallery.pages
                if (total <= 0) throw ReaderFailure("站点没有提供画廊页数。")
                val remaining = (1..total).filterNot { app.downloads.page(gallery, it, record.quality).isFile }
                var completed = total - remaining.size
                val parallel = if (record.quality == PictureQuality.Standard) app.preferences.state.value.downloadParallelism else 1
                setProgress(workDataOf("completed" to completed))
                for (batch in remaining.chunked(parallel)) {
                    coroutineScope {
                        batch.map { page ->
                            async {
                                val source = app.repository.page(gallery, page, record.quality)
                                val target = app.downloads.page(gallery, page, record.quality)
                                val directory = requireNotNull(target.parentFile)
                                directory.mkdirs()
                                val temp = File.createTempFile("download-", ".part", directory)
                                try {
                                    source.copyTo(temp, overwrite = true)
                                    currentCoroutineContext().ensureActive()
                                    java.nio.file.Files.move(temp.toPath(), target.toPath(),
                                        java.nio.file.StandardCopyOption.REPLACE_EXISTING)
                                } finally {
                                    temp.delete()
                                }
                            }
                        }.awaitAll()
                    }
                    completed += batch.size
                    setProgress(workDataOf("completed" to completed))
                }
            }.fold(
                onSuccess = { Result.success() },
                onFailure = { error -> Result.failure(workDataOf("error" to error.userMessage())) }
            )
        }
    }
}
