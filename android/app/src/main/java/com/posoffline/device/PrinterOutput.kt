package com.posoffline.device

import java.io.OutputStream

// Small packets and pacing reduce bursts on portable Bluetooth printer buffers.
class PrinterOutput(
  private val output: OutputStream,
  private val progress: () -> Unit = {},
  private val pause: (Long) -> Unit = { Thread.sleep(it) }
) : OutputStream() {
  override fun write(value: Int) = write(byteArrayOf(value.toByte()), 0, 1)
  override fun write(bytes: ByteArray, offset: Int, length: Int) {
    require(offset >= 0 && length >= 0 && offset <= bytes.size - length)
    var position = offset
    val end = offset + length
    while (position < end) {
      val count = minOf(256, end - position)
      output.write(bytes, position, count)
      output.flush()
      progress()
      pause(30)
      position += count
    }
  }
  override fun flush() = output.flush()
  fun finish() { flush(); pause(500) }
}
