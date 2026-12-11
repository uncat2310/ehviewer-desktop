# WorkManager can resume jobs recorded by a previous, unoptimized APK.
-keep class org.ehviewer.mobile.DownloadWorker {
    public <init>(android.content.Context, androidx.work.WorkerParameters);
}
-keepclassmembers class org.ehviewer.mobile.ReaderViewModel {
    public <init>(android.app.Application, androidx.lifecycle.SavedStateHandle);
}
