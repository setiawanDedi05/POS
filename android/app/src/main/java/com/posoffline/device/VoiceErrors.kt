package com.posoffline.device

object VoiceErrors {
  fun isLanguageError(code: Int): Boolean = code == 12 || code == 13

  fun message(code: Int): String = when (code) {
    3 -> "Mikrofon gagal merekam. Coba lagi."
    5 -> "Pengenalan suara dibatalkan."
    9 -> "Izin mikrofon belum diberikan."
    1, 2, 4 -> "Paket suara offline Indonesia belum tersedia atau perangkat sedang offline."
    6, 7 -> "Suara tidak terdengar atau tidak dikenali. Coba ucapkan lagi."
    8 -> "Pengenalan suara sedang dipakai. Tunggu sebentar lalu coba lagi."
    12, 13 -> "Bahasa Indonesia belum terpasang di pengenalan suara perangkat. Buka pengaturan suara untuk mengunduh, atau ketik langsung di kolom hasil."
    else -> "Pengenalan suara belum berhasil. Coba lagi."
  }

  fun candidates(raw: List<String>?): List<String> =
    raw.orEmpty().map { it.trim() }.filter { it.isNotEmpty() }.distinct().take(5)
}
