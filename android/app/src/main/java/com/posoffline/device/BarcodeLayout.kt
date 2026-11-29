package com.posoffline.device

object BarcodeLayout {
  const val WIDTH = 384
  const val HEIGHT = 96
  const val QUIET_MODULES = 10
  fun timeoutSeconds(copies: Int): Long {
    require(copies in 1..20) { "Jumlah label harus 1–20." }
    return 20L + copies * 2
  }
  fun moduleDots(bits: String): Int {
    require(bits.length in 1..172 && bits.all { it == '0' || it == '1' }) { "Barcode terlalu panjang atau tidak valid untuk thermal 58 mm." }
    return minOf(4, WIDTH / (bits.length + QUIET_MODULES * 2)).also { require(it >= 2) { "Barcode terlalu rapat untuk dicetak jelas." } }
  }
  fun pixels(bits: String): IntArray {
    val dots = moduleDots(bits)
    val left = left(bits)
    return IntArray(WIDTH * HEIGHT) { index ->
      val x = index % WIDTH
      if (x >= left && x < left + bits.length * dots && bits[(x - left) / dots] == '1') 0xff000000.toInt() else -1
    }
  }
  fun left(bits: String): Int {
    val dots = moduleDots(bits)
    return (WIDTH - bits.length * dots) / 2
  }
}
