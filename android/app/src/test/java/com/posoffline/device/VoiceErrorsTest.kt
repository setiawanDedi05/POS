package com.posoffline.device

import org.junit.Assert.*
import org.junit.Test

class VoiceErrorsTest {
  @Test fun mapsSpeechErrorCodesToIndonesian() {
    assertEquals("Izin mikrofon belum diberikan.", VoiceErrors.message(9))
    assertEquals("Suara tidak terdengar atau tidak dikenali. Coba ucapkan lagi.", VoiceErrors.message(7))
    assertEquals("Paket suara offline Indonesia belum tersedia atau perangkat sedang offline.", VoiceErrors.message(2))
    assertTrue(VoiceErrors.isLanguageError(12))
    assertTrue(VoiceErrors.isLanguageError(13))
    assertFalse(VoiceErrors.isLanguageError(7))
    assertTrue(VoiceErrors.message(13).startsWith("Bahasa Indonesia belum terpasang di pengenalan suara perangkat."))
    assertEquals("Pengenalan suara belum berhasil. Coba lagi.", VoiceErrors.message(99))
  }

  @Test fun filtersBlankAndDuplicateCandidatesUpToFive() {
    val cleaned = VoiceErrors.candidates(listOf(" ", "sampurna mild 2 bungkus", "sampurna mild 2 bungkus", "sampoerna mild 2 bungkus", "a", "b", "c", "d"))
    assertEquals(listOf("sampurna mild 2 bungkus", "sampoerna mild 2 bungkus", "a", "b", "c"), cleaned)
  }
}
