package com.posoffline.device

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import java.io.OutputStream

object ProductBarcodeRenderer {
  fun bitmap(lines: List<String>, bits: String, value: String): Bitmap {
    val pixels = BarcodeLayout.pixels(bits)
    val header = ReceiptRenderer.bitmap(lines)
    try {
      val image = Bitmap.createBitmap(384, header.height + BarcodeLayout.HEIGHT + 64, Bitmap.Config.ARGB_8888)
      val canvas = Canvas(image); canvas.drawColor(Color.WHITE); canvas.drawBitmap(header, 0f, 0f, null)
      image.setPixels(pixels, 0, 384, 0, header.height, 384, BarcodeLayout.HEIGHT)
      val ink = Paint()
      ink.isAntiAlias = true; ink.typeface = Typeface.MONOSPACE; ink.textSize = 18f; ink.textAlign = Paint.Align.CENTER
      val width = ink.measureText(value)
      if (width > 360) ink.textSize *= 360 / width
      canvas.drawText(value, 192f, (header.height + BarcodeLayout.HEIGHT + 28).toFloat(), ink)
      return image
    } finally { header.recycle() }
  }
  fun print(output: OutputStream, lines: List<String>, bits: String, value: String, copies: Int) {
    require(copies in 1..20)
    val image = bitmap(lines, bits, value)
    try {
      output.write(byteArrayOf(0x1b, 0x40))
      repeat(copies) { ReceiptRenderer.writeBitmap(output, image); output.write(byteArrayOf(10, 10)) }
      output.flush()
    } finally { image.recycle() }
  }
}
