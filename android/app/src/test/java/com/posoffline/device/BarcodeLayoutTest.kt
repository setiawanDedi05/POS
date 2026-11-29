package com.posoffline.device

import org.junit.Assert.*
import org.junit.Test

class BarcodeLayoutTest {
  @Test fun widthAndQuietZonesStayInsidePaper() {
    for (bits in listOf("10101", "10".repeat(86))) {
      val dots = BarcodeLayout.moduleDots(bits); val left = BarcodeLayout.left(bits)
      assertTrue(dots >= 2); assertTrue(left >= dots * 10); assertTrue(384 - left - bits.length * dots >= dots * 10)
    }
  }
  @Test fun renderedPixelsAndEscPosPreserveExactModuleWidths() {
    val bits = "10101"; val dots = BarcodeLayout.moduleDots(bits); val left = BarcodeLayout.left(bits)
    val pixels = BarcodeLayout.pixels(bits); assertEquals(384 * 96, pixels.size)
    for (y in 0 until 96) for (x in 0 until 384) {
      val black = x >= left && x < left + bits.length * dots && bits[(x - left) / dots] == '1'
      assertEquals(if (black) 0xff000000.toInt() else -1, pixels[y * 384 + x])
    }
    val bytes = EscPosRaster.encode(384, 96, pixels)
    for (x in 0 until 384) {
      val printed = bytes[8 + x / 8].toInt() and (0x80 shr (x % 8)) != 0
      assertEquals(pixels[x] == 0xff000000.toInt(), printed)
    }
  }
  @Test fun batchTimeoutIsBoundedAndAllowsPaperFeedTime() {
    assertEquals(22L, BarcodeLayout.timeoutSeconds(1)); assertEquals(60L, BarcodeLayout.timeoutSeconds(20))
    for (copies in listOf(0, 21)) try { BarcodeLayout.timeoutSeconds(copies); fail() } catch (_: IllegalArgumentException) {}
  }
  @Test fun tooWideOrMalformedDataRejected() {
    for (bits in listOf("", "1".repeat(173), "101x")) {
      try { BarcodeLayout.moduleDots(bits); fail("Expected invalid barcode") } catch (_: IllegalArgumentException) {}
    }
  }
}
