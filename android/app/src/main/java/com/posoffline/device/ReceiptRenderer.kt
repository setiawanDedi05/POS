package com.posoffline.device

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import java.io.File
import java.io.OutputStream

object ReceiptRenderer {
  private fun paint() = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.BLACK; textSize = 18f; typeface = Typeface.MONOSPACE }
  fun bitmap(lines: List<String>): Bitmap {
    require(lines.size in 1..120) { "Ukuran halaman struk tidak valid." }
    val image = Bitmap.createBitmap(384, lines.size * 26 + 24, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(image); canvas.drawColor(Color.WHITE)
    lines.forEachIndexed { index, line -> canvas.drawText(line, 12f, 32f + index * 26f, paint()) }
    return image
  }
  fun files(directory: File, lines: List<String>, format: String): List<File> {
    directory.mkdirs()
    return if (format == "pdf") {
      val file = File(directory, "struk.pdf")
      val document = PdfDocument()
      try {
        lines.chunked(60).forEachIndexed { index, pageLines ->
          val page = document.startPage(PdfDocument.PageInfo.Builder(164, ((pageLines.size * 26 + 40) * 164f / 384f).toInt(), index + 1).create())
          page.canvas.scale(164f / 384f, 164f / 384f); page.canvas.drawColor(Color.WHITE)
          pageLines.forEachIndexed { row, line -> page.canvas.drawText(line, 12f, 32f + row * 26f, paint()) }
          document.finishPage(page)
        }
        file.outputStream().use { document.writeTo(it) }
      } finally { document.close() }
      listOf(file)
    } else {
      lines.chunked(120).mapIndexed { index, page ->
        val file = File(directory, "struk-${index + 1}.png")
        val image = bitmap(page)
        try { file.outputStream().use { check(image.compress(Bitmap.CompressFormat.PNG, 100, it)) { "Gambar struk gagal disimpan." } } }
        finally { image.recycle() }
        file
      }
    }
  }
  fun writeBitmap(output: OutputStream, image: Bitmap) {
    require(image.width == 384) { "Lebar gambar cetak tidak valid." }
    for (start in 0 until image.height step 128) {
      val height = minOf(128, image.height - start)
      val pixels = IntArray(384 * height)
      image.getPixels(pixels, 0, 384, 0, start, 384, height)
      output.write(EscPosRaster.encode(384, height, pixels))
    }
  }
  fun print(output: OutputStream, lines: List<String>) {
    output.write(byteArrayOf(0x1b, 0x40))
    for (page in lines.chunked(120)) {
      val image = bitmap(page)
      try {
        writeBitmap(output, image)
      } finally { image.recycle() }
    }
    output.write(byteArrayOf(10, 10, 10)); output.flush()
  }
}
