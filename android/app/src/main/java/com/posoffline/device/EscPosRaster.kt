package com.posoffline.device

object EscPosRaster {
  fun encode(width: Int, height: Int, pixels: IntArray): ByteArray {
    require(width in 8..576 && width % 8 == 0 && height in 1..128 && pixels.size == width * height)
    val bytesPerRow = width / 8
    val data = ByteArray(8 + bytesPerRow * height)
    byteArrayOf(0x1d, 0x76, 0x30, 0, bytesPerRow.toByte(), 0, height.toByte(), 0).copyInto(data)
    pixels.forEachIndexed { index, pixel ->
      val red = (pixel shr 16) and 255; val green = (pixel shr 8) and 255; val blue = pixel and 255
      if (red + green + blue < 384) {
        val target = 8 + index / width * bytesPerRow + (index % width) / 8
        data[target] = (data[target].toInt() or (0x80 shr (index % 8))).toByte()
      }
    }
    return data
  }
}
