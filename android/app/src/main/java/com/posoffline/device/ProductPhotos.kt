package com.posoffline.device

import android.content.Context
import android.net.Uri
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import java.util.Base64

object ProductPhotos {
  fun read(context: Context, uri: Uri): String {
    val bytes = context.contentResolver.openInputStream(uri)?.use { input ->
      val output = java.io.ByteArrayOutputStream()
      val buffer = ByteArray(8192)
      while (true) { val count = input.read(buffer); if (count < 0) break; require(output.size() + count <= 12 * 1024 * 1024) { "Foto maksimal 12 MB." }; output.write(buffer, 0, count) }
      output.toByteArray()
    } ?: error("Foto tidak dapat dibaca.")
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
    require(bounds.outWidth > 0 && bounds.outHeight > 0) { "Format foto tidak didukung." }
    var sample = 1
    while (maxOf(bounds.outWidth, bounds.outHeight) / sample > 640) sample *= 2
    val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = sample }) ?: error("Foto tidak dapat dibaca.")
    try {
      val orientation = runCatching { android.media.ExifInterface(java.io.ByteArrayInputStream(bytes)).getAttributeInt(android.media.ExifInterface.TAG_ORIENTATION, 1) }.getOrDefault(1)
      val matrix = android.graphics.Matrix()
      when (orientation) {
        2 -> matrix.setScale(-1f, 1f)
        3 -> matrix.setRotate(180f)
        4 -> matrix.setScale(1f, -1f)
        5 -> { matrix.setRotate(90f); matrix.postScale(-1f, 1f) }
        6 -> matrix.setRotate(90f)
        7 -> { matrix.setRotate(-90f); matrix.postScale(-1f, 1f) }
        8 -> matrix.setRotate(-90f)
      }
      val scale = minOf(1f, 320f / maxOf(bitmap.width, bitmap.height))
      matrix.postScale(scale, scale)
      val resized = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
      try {
        val output = java.io.ByteArrayOutputStream()
        check(resized.compress(Bitmap.CompressFormat.JPEG, 75, output)) { "Foto gagal diproses." }
        require(output.size() <= 100000) { "Foto terlalu detail. Pilih foto lain." }
        return "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(output.toByteArray())
      } finally { if (resized !== bitmap) resized.recycle() }
    } finally { bitmap.recycle() }
  }

  // Candidate ranking only: colors and layout cannot establish product identity.
  private fun features(photo: String): DoubleArray {
    require(photo.startsWith("data:image/jpeg;base64,") && photo.length <= 133359) { "Foto produk tidak valid." }
    val bytes = Base64.getDecoder().decode(photo.substringAfter(','))
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
    require(bounds.outWidth in 1..640 && bounds.outHeight in 1..640) { "Ukuran foto tidak valid." }
    val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: error("Foto tidak dapat dibaca.")
    try {
      val small = Bitmap.createScaledBitmap(bitmap, 32, 32, true)
      try {
        val result = DoubleArray(64 + 48)
        for (y in 0 until 32) for (x in 0 until 32) {
          val pixel = small.getPixel(x, y)
          val r = Color.red(pixel); val g = Color.green(pixel); val b = Color.blue(pixel)
          result[(r / 64) * 16 + (g / 64) * 4 + b / 64] += 1.0 / 1024
          val cell = (y / 8) * 4 + x / 8
          result[64 + cell * 3] += r / (255.0 * 64)
          result[65 + cell * 3] += g / (255.0 * 64)
          result[66 + cell * 3] += b / (255.0 * 64)
        }
        return result
      } finally { if (small !== bitmap) small.recycle() }
    } finally { bitmap.recycle() }
  }

  fun rank(query: String, photos: List<String>): List<Int> {
    val target = features(query)
    return photos.mapIndexedNotNull { index, photo ->
      runCatching {
        val candidate = features(photo)
        var distance = 0.0
        for (i in 0 until 64) distance += kotlin.math.abs(target[i] - candidate[i]) * 0.7
        for (i in 64 until 112) distance += kotlin.math.abs(target[i] - candidate[i]) * (0.3 / 24)
        index to distance
      }.getOrNull()
    }.sortedBy { it.second }.take(5).map { it.first }
  }
}
