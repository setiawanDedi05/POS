package com.posoffline.device

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PackagingScanReadingsTest {
  @Test fun goodFirstReadSurvivesBadAndBlankLaterFrames() {
    val scan = PackagingScanReadings()
    scan.add("Sampoerna Mild 16")
    scan.add("Samporna Mid")
    scan.add("")
    scan.add("Mild")
    assertEquals(listOf("Sampoerna Mild 16", "Samporna Mid", "Mild"), scan.snapshot())
  }

  @Test fun repeatedReadingsAreKeptForRankingAndNewSessionStartsEmpty() {
    val scan = PackagingScanReadings()
    scan.add("Sampoerna Mild 16")
    scan.add("Sampoerna Mild 16")
    assertEquals(2, scan.snapshot().size)
    val previous = scan.snapshot()
    scan.clear()
    assertTrue(scan.snapshot().isEmpty())
    assertEquals(2, previous.size)
  }

  @Test fun boundsIntentPayloadWithoutDiscardingFirstRead() {
    val scan = PackagingScanReadings()
    repeat(30) { scan.add("$it " + "A".repeat(3000)) }
    assertEquals(12, scan.snapshot().size)
    assertTrue(scan.snapshot().first().startsWith("0 "))
    assertTrue(scan.snapshot().all { it.length <= 2000 })
  }
}
