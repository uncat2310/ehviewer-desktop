package org.ehviewer.mobile

import android.content.Intent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.automirrored.outlined.NavigateBefore
import androidx.compose.material.icons.automirrored.outlined.NavigateNext
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.outlined.Archive
import androidx.compose.material.icons.outlined.BookmarkBorder
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.CloudQueue
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.MoreVert
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.core.net.toUri
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.launch
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DetailsScreen(state: DetailState, vm: ReaderViewModel, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val library by vm.library.collectAsStateWithLifecycle()
    val session by vm.session.collectAsStateWithLifecycle()
    val downloads by vm.downloads.collectAsStateWithLifecycle()
    val counts by vm.counts.collectAsStateWithLifecycle()
    val latest = state.detail.value
    val gallery = latest?.gallery ?: state.seed
    val entry = library[gallery.key]
    val favorite = entry?.favorite == true
    val progress = entry?.page ?: 0
    val downloadRecord = downloads[gallery.key]
    val downloadedPages = counts[gallery.key] ?: 0
    val scope = rememberCoroutineScope()
    val startDownload = rememberDownloadStarter(vm)

    var more by rememberSaveable(gallery.key) { mutableStateOf(false) }
    var commentsExpanded by rememberSaveable(gallery.key) { mutableStateOf(false) }
    var modal by rememberSaveable(gallery.key) { mutableStateOf("") }
    var archive by remember(gallery.key) { mutableStateOf(Load<ArchiveOptions>()) }
    var folderOptions by remember(gallery.key) { mutableStateOf(Load<FavoriteOptions>()) }
    var pendingArchive by remember(gallery.key) { mutableStateOf<ArchiveOption?>(null) }

    val output = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/zip")) { uri ->
        val files = archive.value
        val selection = pendingArchive
        pendingArchive = null
        if (uri != null && files != null && selection != null) {
            modal = ""
            vm.archive(files, selection, uri)
        }
    }

    fun showArchive() {
        val address = latest?.archive
        if (address == null) {
            vm.message.value = "当前画廊未提供官方归档入口"
            return
        }
        modal = "archive"
        archive = Load(busy = true)
        scope.launch {
            archive = readerResult { vm.app.repository.archiveOptions(address) }
                .fold({ Load(it) }, { Load(error = it.userMessage()) })
        }
    }

    fun showCloud() {
        if (!session.connected) {
            vm.message.value = "请先在设置中登录账号以使用云端收藏"
            return
        }
        modal = "cloud"
        folderOptions = Load(busy = true)
        scope.launch {
            folderOptions = readerResult { vm.app.repository.favoriteOptions(gallery) }
                .fold({ Load(it) }, { Load(error = it.userMessage()) })
        }
    }

    LaunchedEffect(state.openArchiveOnLoad, latest?.archive) {
        if (state.openArchiveOnLoad && latest != null) {
            vm.consumeOpenArchiveFlag()
            showArchive()
        }
    }

    val colors = MaterialTheme.colorScheme
    val extra = LocalEhColors.current

    Column(modifier.fillMaxSize()) {
        BackBar("画廊详情", vm::closeDetail) {
            Box {
                GlyphButton(Icons.Outlined.MoreVert, "更多操作", { more = true })
                DropdownMenu(more, { more = false }) {
                    if (progress > 1) {
                        DropdownMenuItem(
                            text = { Text("从第 1 页开始读") },
                            onClick = { more = false; vm.openReader(gallery, 1) }
                        )
                    }
                    if (progress > 0) {
                        DropdownMenuItem(
                            text = { Text("清除阅读进度") },
                            onClick = { more = false; modal = "clear" }
                        )
                    }
                    DropdownMenuItem(
                        text = { Text("在浏览器打开") },
                        onClick = {
                            more = false
                            runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, gallery.url.toUri())) }
                        }
                    )
                }
            }
        }

        LazyVerticalGrid(
            columns = GridCells.Adaptive(102.dp),
            modifier = Modifier.weight(1f).fillMaxWidth().clipToBounds(),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 14.dp, bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            item(key = "hero", span = { GridItemSpan(maxLineSpan) }) {
                Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(14.dp),
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.Top
                    ) {
                        Cover(gallery.cover, Modifier.size(114.dp, 158.dp), radius = 12.dp) {
                            if (gallery.pages > 0) {
                                Box(
                                    Modifier
                                        .align(Alignment.BottomEnd)
                                        .padding(6.dp)
                                        .clip(RoundedCornerShape(6.dp))
                                        .background(extra.badgeBg)
                                        .padding(horizontal = 6.dp, vertical = 2.dp)
                                ) {
                                    Text(
                                        "${gallery.pages} 页",
                                        style = MaterialTheme.typography.labelSmall.copy(fontFeatureSettings = "tnum"),
                                        color = extra.badgeInk
                                    )
                                }
                            }
                        }
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                            Text(
                                gallery.title,
                                style = MaterialTheme.typography.titleLarge,
                                modifier = Modifier.semantics { heading() }
                            )
                            if (latest?.originalTitle?.isNotBlank() == true && latest.originalTitle != gallery.title) {
                                Text(
                                    latest.originalTitle,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colors.onSurfaceVariant,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                if (gallery.categoryLabel.isNotBlank()) {
                                    StatusPill(
                                        text = gallery.categoryLabel,
                                        containerColor = colors.surfaceContainer,
                                        contentColor = colors.onSurface,
                                        leadingDot = categoryColor(gallery.category)
                                    )
                                }
                                if (gallery.languageLabel.isNotBlank()) {
                                    StatusPill(
                                        text = gallery.languageLabel,
                                        containerColor = colors.surfaceContainer,
                                        contentColor = colors.onSurfaceVariant
                                    )
                                }
                                if (latest?.size?.isNotBlank() == true) {
                                    StatusPill(
                                        text = latest.size,
                                        containerColor = colors.surfaceContainer,
                                        contentColor = colors.onSurfaceVariant
                                    )
                                }
                            }
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                val ratingVal = gallery.rating.takeIf { it.isNotBlank() && it != "0.0" }
                                if (ratingVal != null) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(3.dp)
                                    ) {
                                        Icon(Icons.Filled.Star, contentDescription = null, tint = extra.star, modifier = Modifier.size(15.dp))
                                        Text(
                                            buildString {
                                                append(ratingVal)
                                                if (latest?.ratingCount?.isNotBlank() == true) append(" (${latest.ratingCount})")
                                            },
                                            style = MaterialTheme.typography.labelMedium.copy(fontFeatureSettings = "tnum"),
                                            color = colors.onSurface
                                        )
                                    }
                                }
                                if (latest?.favoritedCount?.isNotBlank() == true) {
                                    Text(
                                        "收藏 ${latest.favoritedCount}",
                                        style = MaterialTheme.typography.labelMedium.copy(fontFeatureSettings = "tnum"),
                                        color = colors.onSurfaceVariant
                                    )
                                }
                            }
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                if (latest?.uploader?.isNotBlank() == true) {
                                    Text(
                                        latest.uploader,
                                        style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.SemiBold),
                                        color = colors.primary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(6.dp))
                                            .clickable {
                                                vm.closeDetail()
                                                vm.navigate(Section.Browse)
                                                vm.search("uploader:\"${latest.uploader}\"")
                                            }
                                            .padding(vertical = 2.dp)
                                    )
                                }
                                if (gallery.posted.isNotBlank()) {
                                    Text(
                                        gallery.posted.take(16),
                                        style = MaterialTheme.typography.labelSmall.copy(fontFeatureSettings = "tnum"),
                                        color = colors.onSurfaceVariant
                                    )
                                }
                            }
                        }
                    }

                    // Tier 1: Primary Reading & Offline Download CTAs
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Button(
                            onClick = { vm.openReader(gallery) },
                            enabled = gallery.pages > 0,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.weight(1.25f).height(48.dp)
                        ) {
                            Icon(Icons.AutoMirrored.Outlined.MenuBook, contentDescription = null, modifier = Modifier.size(18.dp))
                            Gap(6.dp)
                            Text(
                                if (progress > 0) "续读 · 第 $progress 页" else "开始阅读",
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        val dlLabel = when {
                            downloadRecord == null -> "离线下载"
                            gallery.pages > 0 && downloadedPages >= gallery.pages -> "已下载"
                            downloadedPages > 0 -> "下载中 $downloadedPages/${gallery.pages}"
                            else -> "查看下载"
                        }
                        FilledTonalButton(
                            onClick = {
                                if (downloadRecord != null) {
                                    vm.closeDetail()
                                    vm.navigate(Section.Downloads)
                                } else {
                                    startDownload(gallery)
                                }
                            },
                            enabled = gallery.pages > 0,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.weight(1f).height(48.dp)
                        ) {
                            Icon(Icons.Outlined.Download, contentDescription = null, modifier = Modifier.size(18.dp))
                            Gap(6.dp)
                            Text(dlLabel, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                    }

                    // Tier 2: Direct Quick Action Strip (No hiding inside overflow menu!)
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = colors.surfaceContainerLowest,
                        border = BorderStroke(0.75.dp, extra.cardBorder)
                    ) {
                        Row(Modifier.fillMaxWidth().padding(vertical = 4.dp)) {
                            QuickActionCell(
                                icon = if (favorite) Icons.Filled.Bookmark else Icons.Outlined.BookmarkBorder,
                                label = if (favorite) "已收藏" else "本地收藏",
                                active = favorite,
                                onClick = { vm.app.library.favorite(gallery) },
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionCell(
                                icon = Icons.Outlined.CloudQueue,
                                label = "云端收藏",
                                onClick = ::showCloud,
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionCell(
                                icon = Icons.Outlined.Archive,
                                label = "官方原包",
                                enabled = latest?.archive != null,
                                onClick = ::showArchive,
                                modifier = Modifier.weight(1f)
                            )
                            QuickActionCell(
                                icon = Icons.Outlined.Share,
                                label = "分享链接",
                                onClick = {
                                    val share = Intent(Intent.ACTION_SEND)
                                        .setType("text/plain")
                                        .putExtra(Intent.EXTRA_TEXT, gallery.url)
                                    context.startActivity(Intent.createChooser(share, "分享画廊"))
                                },
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }

                    if (state.detail.busy && latest == null) StatePanel("正在加载画廊详情", busy = true)
                    if (state.detail.error != null) {
                        StatePanel("详情加载失败", state.detail.error, "重试", { vm.loadDetail(state.overview) })
                    }

                    if (latest != null) {
                        if (latest.tags.isNotEmpty()) {
                            InsetGroup(title = "标签") {
                                Column(
                                    Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 10.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    latest.tags.forEach { (namespace, values) ->
                                        Row(
                                            Modifier.fillMaxWidth(),
                                            verticalAlignment = Alignment.Top,
                                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                                        ) {
                                            Text(
                                                namespaceLabel(namespace),
                                                style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.SemiBold),
                                                color = colors.onSurfaceVariant,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis,
                                                modifier = Modifier.width(50.dp).padding(top = 5.dp)
                                            )
                                            FlowRow(
                                                modifier = Modifier.weight(1f),
                                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                                verticalArrangement = Arrangement.spacedBy(6.dp)
                                            ) {
                                                values.forEach { tag ->
                                                    Surface(
                                                        onClick = {
                                                            vm.closeDetail()
                                                            vm.navigate(Section.Browse)
                                                            vm.search(if (namespace.isBlank()) tag else "$namespace:\"$tag$\"")
                                                        },
                                                        shape = RoundedCornerShape(8.dp),
                                                        color = colors.surfaceContainer,
                                                        contentColor = colors.onSurface
                                                    ) {
                                                        Text(
                                                            tag,
                                                            style = MaterialTheme.typography.labelMedium,
                                                            modifier = Modifier.padding(horizontal = 9.dp, vertical = 5.dp)
                                                        )
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        if (latest.comments.isNotEmpty()) {
                            InsetGroup {
                                Row(
                                    Modifier
                                        .fillMaxWidth()
                                        .heightIn(min = 48.dp)
                                        .clickable { commentsExpanded = !commentsExpanded }
                                        .padding(horizontal = 16.dp, vertical = 12.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        "评论 · ${latest.comments.size}",
                                        style = MaterialTheme.typography.titleSmall.copy(fontFeatureSettings = "tnum"),
                                        modifier = Modifier.weight(1f)
                                    )
                                    Icon(
                                        if (commentsExpanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                                        contentDescription = if (commentsExpanded) "收起评论" else "展开评论",
                                        tint = colors.onSurfaceVariant
                                    )
                                }
                                if (commentsExpanded) {
                                    latest.comments.forEach { comment ->
                                        InsetDivider()
                                        Column(
                                            Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 11.dp),
                                            verticalArrangement = Arrangement.spacedBy(4.dp)
                                        ) {
                                            Row(
                                                Modifier.fillMaxWidth(),
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Text(
                                                    comment.author,
                                                    style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.SemiBold),
                                                    color = colors.primary
                                                )
                                                if (comment.posted.isNotBlank()) {
                                                    Text(
                                                        comment.posted,
                                                        style = MaterialTheme.typography.labelSmall.copy(fontFeatureSettings = "tnum"),
                                                        color = colors.onSurfaceVariant
                                                    )
                                                }
                                            }
                                            Text(comment.text, style = MaterialTheme.typography.bodyMedium)
                                        }
                                    }
                                }
                            }
                        }

                        if (latest.previews.isNotEmpty()) {
                            Row(
                                Modifier.fillMaxWidth().padding(top = 4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text(
                                    "页面预览",
                                    style = MaterialTheme.typography.titleMedium,
                                    modifier = Modifier.semantics { heading() }
                                )
                                val pList = latest.previews.keys.sorted()
                                if (pList.isNotEmpty()) {
                                    Text(
                                        "第 ${pList.first()}–${pList.last()} / ${gallery.pages} 页",
                                        style = MaterialTheme.typography.labelMedium.copy(fontFeatureSettings = "tnum"),
                                        color = colors.onSurfaceVariant
                                    )
                                }
                            }
                        }
                    }
                }
            }

            val previews = latest?.previews?.values.orEmpty().sortedBy(Preview::page)
            items(previews, key = { it.page }, contentType = { "preview" }) { preview ->
                var image by remember(preview) { mutableStateOf<Any?>(null) }
                LaunchedEffect(preview) {
                    image = readerResult { vm.app.repository.thumbnail(preview) }.getOrNull()
                }
                Cover(
                    model = image,
                    radius = 10.dp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .aspectRatio(0.74f)
                        .clickable(onClickLabel = "阅读第 ${preview.page} 页") { vm.openReader(gallery, preview.page) }
                ) {
                    Box(
                        Modifier
                            .align(Alignment.BottomEnd)
                            .padding(5.dp)
                            .clip(RoundedCornerShape(6.dp))
                            .background(extra.badgeBg)
                            .padding(horizontal = 5.dp, vertical = 1.dp)
                    ) {
                        Text(
                            "${preview.page}",
                            style = MaterialTheme.typography.labelSmall.copy(fontFeatureSettings = "tnum"),
                            color = extra.badgeInk
                        )
                    }
                }
            }

            if (previews.isNotEmpty() && (state.overview > 0 || previews.last().page < gallery.pages)) {
                item(key = "preview-nav", span = { GridItemSpan(maxLineSpan) }) {
                    Box(Modifier.fillMaxWidth().padding(top = 8.dp), contentAlignment = Alignment.Center) {
                        Surface(
                            shape = RoundedCornerShape(999.dp),
                            color = colors.surfaceContainerLowest,
                            border = BorderStroke(0.5.dp, extra.cardBorder)
                        ) {
                            Row(
                                Modifier.padding(horizontal = 6.dp, vertical = 4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                GlyphButton(
                                    Icons.AutoMirrored.Outlined.NavigateBefore,
                                    "上一组预览",
                                    { vm.loadDetail(state.overview - 1) },
                                    state.overview > 0 && !state.detail.busy,
                                    size = 38.dp
                                )
                                Box(
                                    Modifier
                                        .clip(RoundedCornerShape(999.dp))
                                        .background(colors.primaryContainer.copy(alpha = 0.72f))
                                        .padding(horizontal = 14.dp, vertical = 7.dp)
                                ) {
                                    Text(
                                        "第 ${previews.first().page}–${previews.last().page} 页",
                                        style = MaterialTheme.typography.labelLarge.copy(
                                            fontWeight = FontWeight.SemiBold,
                                            fontFeatureSettings = "tnum"
                                        ),
                                        color = colors.primary
                                    )
                                }
                                GlyphButton(
                                    Icons.AutoMirrored.Outlined.NavigateNext,
                                    "下一组预览",
                                    { vm.loadDetail(state.overview + 1) },
                                    previews.last().page < gallery.pages && !state.detail.busy,
                                    size = 38.dp
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    when (modal) {
        "archive" -> {
            val value = archive.value
            val archiveSheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
            ModalBottomSheet(
                onDismissRequest = { modal = "" },
                sheetState = archiveSheetState,
                containerColor = colors.surfaceContainerLow
            ) {
                Column(
                    Modifier
                        .fillMaxWidth()
                        .navigationBarsPadding()
                        .padding(horizontal = 20.dp, vertical = 6.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(
                        Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text("官方归档下载", style = MaterialTheme.typography.titleLarge)
                        if (value?.balance?.isNotBlank() == true) {
                            StatusPill(
                                text = value.balance.removePrefix("Current funds:").trim(),
                                containerColor = colors.surfaceContainerHigh,
                                contentColor = colors.onSurface
                            )
                        }
                    }
                    Text(
                        gallery.title,
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    if (archive.busy) {
                        Row(
                            Modifier.fillMaxWidth().padding(vertical = 18.dp),
                            horizontalArrangement = Arrangement.Center,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.dp)
                            Gap(10.dp)
                            Text("正在查询归档费用与大小…", style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                    if (archive.error != null) {
                        Text(archive.error.orEmpty(), color = colors.error, style = MaterialTheme.typography.bodyMedium)
                    }
                    if (value != null) {
                        HorizontalDivider(thickness = 0.75.dp, color = extra.hairline)
                        value.options.forEachIndexed { idx, option ->
                            val isOrg = option.type == "org"
                            val title = if (isOrg) "原图归档 (Original)" else "重采样归档 (Resample)"
                            val isFree = option.cost.contains("free", true)
                            val costDisplay = if (isFree) "免费" else option.cost
                            Row(
                                Modifier.fillMaxWidth().padding(vertical = 6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                    Text(title, style = MaterialTheme.typography.titleSmall)
                                    Row(
                                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        if (option.size.isNotBlank()) {
                                            Text(
                                                option.size,
                                                style = MaterialTheme.typography.bodySmall.copy(fontFeatureSettings = "tnum"),
                                                color = colors.onSurfaceVariant
                                            )
                                        }
                                        StatusPill(
                                            text = costDisplay,
                                            containerColor = if (isFree) extra.successContainer else colors.primaryContainer,
                                            contentColor = if (isFree) extra.success else colors.primary
                                        )
                                    }
                                }
                                if (isOrg) {
                                    Button(
                                        onClick = {
                                            pendingArchive = option
                                            output.launch("${safeName(gallery.title)} - Original.zip")
                                        },
                                        shape = RoundedCornerShape(10.dp)
                                    ) { Text("下载原包") }
                                } else {
                                    OutlinedButton(
                                        onClick = {
                                            pendingArchive = option
                                            output.launch("${safeName(gallery.title)} - Resample.zip")
                                        },
                                        shape = RoundedCornerShape(10.dp)
                                    ) { Text("下载重采样") }
                                }
                            }
                            if (idx < value.options.lastIndex) {
                                HorizontalDivider(thickness = 0.75.dp, color = extra.hairline)
                            }
                        }
                        Text(
                            "点击下载后先选择保存位置，取消保存不会扣除任何 GP 或 Credits。",
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.onSurfaceVariant
                        )
                    }
                    Spacer(Modifier.height(10.dp))
                }
            }
        }

        "cloud" -> {
            val options = folderOptions.value
            var slot by rememberSaveable(options?.selected) { mutableIntStateOf(options?.selected ?: 0) }
            var note by rememberSaveable(options?.note) { mutableStateOf(options?.note.orEmpty()) }
            var showNote by rememberSaveable(options?.note) { mutableStateOf(options?.note?.isNotBlank() == true) }
            val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
            ModalBottomSheet(
                onDismissRequest = { modal = "" },
                sheetState = sheetState,
                containerColor = colors.surfaceContainerLow
            ) {
                Column(
                    Modifier
                        .fillMaxWidth()
                        .imePadding()
                        .navigationBarsPadding()
                ) {
                    // Fixed Sheet Header
                    Column(
                        Modifier
                            .fillMaxWidth()
                            .padding(start = 20.dp, end = 20.dp, bottom = 10.dp),
                        verticalArrangement = Arrangement.spacedBy(2.dp)
                    ) {
                        Text("云端收藏", style = MaterialTheme.typography.titleLarge)
                        Text(
                            gallery.title,
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.onSurfaceVariant,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }

                    // Scrollable Middle Area (fits all 10 folders on one screen without scrolling on modern phones)
                    Column(
                        Modifier
                            .fillMaxWidth()
                            .weight(1f, fill = false)
                            .verticalScroll(rememberScrollState())
                            .padding(horizontal = 20.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        if (folderOptions.busy) {
                            Row(
                                Modifier.fillMaxWidth().padding(vertical = 22.dp),
                                horizontalArrangement = Arrangement.Center,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.dp)
                                Gap(10.dp)
                                Text("正在加载云端收藏夹…", style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                        if (folderOptions.error != null) {
                            Text(
                                folderOptions.error.orEmpty(),
                                color = colors.error,
                                style = MaterialTheme.typography.bodyMedium,
                                modifier = Modifier.padding(bottom = 12.dp)
                            )
                        }
                        if (options != null) {
                            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                options.folders.chunked(2).forEach { pair ->
                                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        pair.forEach { folder ->
                                            val active = slot == folder.slot
                                            Surface(
                                                onClick = { slot = folder.slot },
                                                shape = RoundedCornerShape(10.dp),
                                                color = if (active) colors.primaryContainer.copy(alpha = 0.72f) else colors.surfaceContainerLowest,
                                                border = BorderStroke(
                                                    width = if (active) 1.25.dp else 0.75.dp,
                                                    color = if (active) colors.primary else extra.cardBorder
                                                ),
                                                modifier = Modifier.weight(1f).heightIn(min = 40.dp)
                                            ) {
                                                Row(
                                                    Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
                                                    verticalAlignment = Alignment.CenterVertically,
                                                    horizontalArrangement = Arrangement.spacedBy(7.dp)
                                                ) {
                                                    CategoryDot(favoriteSlotColor(folder.slot), 8.dp)
                                                    Text(
                                                        folder.label,
                                                        style = MaterialTheme.typography.labelLarge.copy(
                                                            fontWeight = if (active) FontWeight.SemiBold else FontWeight.Medium
                                                        ),
                                                        color = if (active) colors.primary else colors.onSurface,
                                                        maxLines = 1,
                                                        overflow = TextOverflow.Ellipsis,
                                                        modifier = Modifier.weight(1f)
                                                    )
                                                    if (active) {
                                                        Icon(Icons.Outlined.Check, contentDescription = null, tint = colors.primary, modifier = Modifier.size(16.dp))
                                                    }
                                                }
                                            }
                                        }
                                        if (pair.size == 1) Spacer(Modifier.weight(1f))
                                    }
                                }
                            }

                            if (showNote) {
                                OutlinedTextField(
                                    value = note,
                                    onValueChange = { note = it.take(200) },
                                    label = { Text("备注（最多 200 字）") },
                                    supportingText = { Text("${note.length} / 200") },
                                    shape = RoundedCornerShape(12.dp),
                                    singleLine = false,
                                    maxLines = 3,
                                    modifier = Modifier.fillMaxWidth()
                                )
                            } else {
                                Row(
                                    Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(10.dp))
                                        .clickable { showNote = true }
                                        .padding(horizontal = 4.dp, vertical = 6.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(
                                        "添加备注（可选）",
                                        style = MaterialTheme.typography.labelLarge,
                                        color = colors.onSurfaceVariant
                                    )
                                    Icon(
                                        Icons.Outlined.ExpandMore,
                                        contentDescription = "展开备注输入框",
                                        tint = colors.onSurfaceVariant,
                                        modifier = Modifier.size(18.dp)
                                    )
                                }
                            }
                            Spacer(Modifier.height(4.dp))
                        }
                    }

                    // Pinned Bottom Action Bar: Always visible at thumb reach without ever scrolling
                    if (options != null) {
                        HorizontalDivider(thickness = 0.5.dp, color = extra.hairline)
                        Row(
                            Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 20.dp, vertical = 12.dp),
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            if (options.selected != null) {
                                OutlinedButton(
                                    onClick = {
                                        modal = ""
                                        vm.runTask("已移出云端收藏") {
                                            vm.app.repository.updateFavorite(gallery, null, "")
                                            vm.invalidateCloudCatalog()
                                        }
                                    },
                                    shape = RoundedCornerShape(12.dp),
                                    border = BorderStroke(1.dp, colors.error.copy(alpha = 0.45f)),
                                    modifier = Modifier.height(46.dp)
                                ) {
                                    Text("移出云端", color = colors.error)
                                }
                            }
                            Button(
                                onClick = {
                                    modal = ""
                                    vm.runTask("云端收藏已保存") {
                                        vm.app.repository.updateFavorite(gallery, slot, note)
                                        vm.invalidateCloudCatalog()
                                    }
                                },
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.weight(1f).height(46.dp)
                            ) {
                                Text(if (options.selected != null) "更新云端收藏" else "保存至云端收藏")
                            }
                        }
                    } else {
                        Spacer(Modifier.height(10.dp))
                    }
                }
            }
        }

        "clear" -> AlertDialog(
            onDismissRequest = { modal = "" },
            title = { Text("清除阅读进度？") },
            text = { Text("此画廊下次打开将从第 1 页开始阅读。") },
            confirmButton = {
                TextButton(onClick = { vm.app.library.removeProgress(gallery); modal = "" }) {
                    Text("清除", color = colors.error)
                }
            },
            dismissButton = { TextButton(onClick = { modal = "" }) { Text("取消") } }
        )
    }
}

@Composable
private fun QuickActionCell(
    icon: ImageVector,
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    active: Boolean = false,
    enabled: Boolean = true
) {
    val colors = MaterialTheme.colorScheme
    val tint = when {
        !enabled -> colors.onSurface.copy(alpha = 0.30f)
        active -> colors.primary
        else -> colors.onSurfaceVariant
    }
    Column(
        modifier
            .clip(RoundedCornerShape(10.dp))
            .clickable(enabled = enabled, onClick = onClick)
            .padding(vertical = 8.dp, horizontal = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        Icon(icon, contentDescription = null, tint = tint, modifier = Modifier.size(20.dp))
        Text(
            label,
            style = MaterialTheme.typography.labelSmall.copy(
                fontWeight = if (active) FontWeight.SemiBold else FontWeight.Medium
            ),
            color = tint,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

fun safeName(title: String): String = title.trim()
    .replace(Regex("[\\p{Cntrl}\\\\/:*?\"<>|]"), "_").trim('.', ' ')
    .take(92).ifBlank { "CatViewer" }

fun storageSize(bytes: Long): String =
    String.format(Locale.ROOT, "%.1f MB", bytes / (1024.0 * 1024.0))

private fun namespaceLabel(namespace: String): String = when (namespace.lowercase()) {
    "language" -> "语言"
    "artist" -> "画师"
    "group" -> "社团"
    "parody" -> "原作"
    "character" -> "角色"
    "female" -> "女性"
    "male" -> "男性"
    "mixed" -> "混合"
    "cosplayer" -> "扮演者"
    "reclass" -> "重分类"
    "other", "" -> "其他"
    else -> namespace
}
