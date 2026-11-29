package com.posoffline.device

object DeviceErrors {
  fun message(error: Exception): String = when (error) {
    is java.nio.charset.CharacterCodingException -> "File harus menggunakan format UTF-8."
    is java.io.IOException -> "Penyimpanan gagal. Periksa ruang perangkat atau pilih lokasi lain."
    is SecurityException -> "Izin akses perangkat atau file belum diberikan."
    else -> error.message ?: "Operasi perangkat gagal."
  }
}
