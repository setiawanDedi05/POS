package com.posoffline.device

import android.content.Context
import android.net.Uri
import android.graphics.Bitmap
import android.graphics.BitmapFactory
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

  fun decode(photo: String): Bitmap {
    require(photo.startsWith("data:image/jpeg;base64,") && photo.length <= 133359) {
      "Foto produk tidak valid."
    }
    val bytes = Base64.getDecoder().decode(photo.substringAfter(','))
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
    require(bounds.outWidth in 1..640 && bounds.outHeight in 1..640) {
      "Ukuran foto tidak valid."
    }
    val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
      ?: error("Foto tidak dapat dibaca.")
    return bitmap
  }
}
