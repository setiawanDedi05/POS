package com.posoffline.device

import java.io.ByteArrayOutputStream
import java.io.IOException
import java.io.OutputStream
import org.junit.Assert.*
import org.junit.Test

class PrinterOutputTest {
  @Test fun rasterBytesStayIntactWithBoundedPacedPackets() {
    val actual = ByteArrayOutputStream()
    val sizes = mutableListOf<Int>()
    val delays = mutableListOf<Long>()
    var progress = 0
    val sink = object : OutputStream() {
      override fun write(value: Int) { actual.write(value) }
      override fun write(bytes: ByteArray, offset: Int, length: Int) {
        sizes.add(length); actual.write(bytes, offset, length)
      }
    }
    val output = PrinterOutput(sink, { progress++ }, { delays.add(it) })
    val raster = EscPosRaster.encode(384, 24, IntArray(384 * 24) { 0xff000000.toInt() })
    val expected = ByteArrayOutputStream()
    repeat(30) { output.write(raster); expected.write(raster) }
    output.write(10); expected.write(10); output.finish()
    assertArrayEquals(expected.toByteArray(), actual.toByteArray())
    assertTrue(sizes.all { it in 1..256 })
    assertEquals(sizes.size, progress)
    assertEquals(sizes.size, delays.count { it == 30L })
    assertEquals(500L, delays.last())
  }
  @Test fun partialFailureStopsWithoutRetryOrSendingRemainingBytes() {
    var writes = 0
    val sink = object : OutputStream() {
      override fun write(value: Int) { error("Unexpected single byte write") }
      override fun write(bytes: ByteArray, offset: Int, length: Int) {
        writes++; if (writes == 2) throw IOException("Disconnected")
      }
    }
    val output = PrinterOutput(sink, pause = {})
    try { output.write(ByteArray(2000)); fail("Expected failure") } catch (_: IOException) {}
    assertEquals(2, writes)
  }
}
