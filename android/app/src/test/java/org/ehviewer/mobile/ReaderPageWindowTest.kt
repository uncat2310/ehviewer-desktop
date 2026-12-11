package org.ehviewer.mobile

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ReaderPageWindowTest {
    @Test fun adjacentPagesFollowNavigationDirection() {
        assertEquals(listOf(8, 9, 10, 11, 7), readerPageOrder(8, 30, 1, 3, false))
        assertEquals(listOf(8, 7, 6, 5, 9), readerPageOrder(8, 30, 1, 3, true))
    }

    @Test fun visibleSpreadAlwaysPrecedesSpeculation() {
        assertEquals(listOf(6, 5, 7, 8, 4), readerPageOrder(6, 30, 2, 2, false))
        assertEquals(listOf(6, 5), readerPageOrder(6, 30, 2, 0, false))
    }

    @Test fun endpointsAndOddSpreadsDoNotSpeculateOutsideGallery() {
        assertEquals(listOf(1), readerPageOrder(1, 1, 2, 10, true))
        assertEquals(listOf(9, 8, 7, 6), readerPageOrder(9, 9, 2, 3, true))
        val pages = readerPageOrder(1, 9, 2, 10, false)
        assertEquals((1..9).toList(), pages)
        assertTrue(pages.all { it in 1..9 })
    }
}
