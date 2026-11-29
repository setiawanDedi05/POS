package com.posoffline.device

import org.junit.Assert.*
import org.junit.Test

class EscPosRasterTest {
  @Test fun blackWhiteAndBitOrder() {
    val pixels = intArrayOf(0xff000000.toInt(), -1, -1, -1, -1, -1, -1, 0xff000000.toInt())
    val data = EscPosRaster.encode(8, 1, pixels)
    assertArrayEquals(byteArrayOf(0x1d, 0x76, 0x30, 0, 1, 0, 1, 0, 0x81.toByte()), data)
    assertEquals(0, EscPosRaster.encode(8, 1, IntArray(8) { -1 }).last().toInt())
  }
  @Test fun rowsAndChunkHeader() {
    val data = EscPosRaster.encode(384, 128, IntArray(384 * 128) { 0xff000000.toInt() })
    assertEquals(8 + 48 * 128, data.size); assertEquals(48, data[4].toInt()); assertEquals(128, data[6].toInt() and 255)
    assertTrue(data.drop(8).all { it.toInt() == -1 })
  }
  @Test fun invalidDimensionsRejected() {
    for (width in listOf(0, 7, 577)) try { EscPosRaster.encode(width, 1, IntArray(maxOf(0, width))); fail() } catch (_: IllegalArgumentException) {}
    try { EscPosRaster.encode(8, 129, IntArray(8 * 129)); fail() } catch (_: IllegalArgumentException) {}
  }
}
