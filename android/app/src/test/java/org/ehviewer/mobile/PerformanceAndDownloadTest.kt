package org.ehviewer.mobile

import kotlinx.coroutines.CancellationException
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.IOException

class PerformanceAndDownloadTest {
    @Test
    fun snapshotFreshnessRespectsMetaMinutesAndClockSkew() {
        val now = 1_700_000_000_000L
        assertTrue(isSnapshotFresh(now - 60_000L, now, 15))
        assertFalse(isSnapshotFresh(now - 16 * 60_000L, now, 15))
        assertFalse(isSnapshotFresh(now - 1_000L, now, 0))
        assertFalse(isSnapshotFresh(now + 10_000L, now, 15))
    }

    @Test
    fun downloadParallelismScalesByQualitySafely() {
        assertEquals(6, effectiveDownloadParallelism(PictureQuality.Standard, 6))
        assertEquals(8, effectiveDownloadParallelism(PictureQuality.Standard, 12))
        assertEquals(1, effectiveDownloadParallelism(PictureQuality.Standard, 0))
        assertEquals(2, effectiveDownloadParallelism(PictureQuality.Preferred, 6))
        assertEquals(1, effectiveDownloadParallelism(PictureQuality.Preferred, 1))
        assertEquals(1, effectiveDownloadParallelism(PictureQuality.Original, 8))
    }

    @Test
    fun retryClassificationSeparatesTransientNetworkFromPermanentErrors() {
        assertTrue(isRetryableDownloadError(ReaderFailure("连接超时，请重试或检查代理。")))
        assertTrue(isRetryableDownloadError(ReaderFailure("网络请求失败，请检查连接和代理。")))
        assertTrue(isRetryableDownloadError(ReaderFailure("请求过于频繁，请稍后重试。")))
        assertTrue(isRetryableDownloadError(ReaderFailure("站点返回 HTTP 503。")))
        assertTrue(isRetryableDownloadError(IOException("reset by peer")))

        assertFalse(isRetryableDownloadError(ReaderFailure("图片配额已用完，请等待恢复。")))
        assertFalse(isRetryableDownloadError(ReaderFailure("站点拒绝访问。请检查会话和网络。")))
        assertFalse(isRetryableDownloadError(ReaderFailure("站点找不到此内容。")))
        assertFalse(isRetryableDownloadError(ReaderFailure("站点没有提供可用的原图链接。可在设置更改图片质量。")))
        assertFalse(isRetryableDownloadError(CancellationException("paused")))
    }

    @Test
    fun transferRateFormattingCoversBytesKilobytesAndMegabytes() {
        assertEquals("", formatTransferRate(0L))
        assertEquals("", formatTransferRate(-100L))
        assertEquals("512 B/s", formatTransferRate(512L))
        assertEquals("256 KB/s", formatTransferRate(256L * 1024L))
        assertEquals("3.5 MB/s", formatTransferRate((3.5 * 1024 * 1024).toLong()))
    }
}
