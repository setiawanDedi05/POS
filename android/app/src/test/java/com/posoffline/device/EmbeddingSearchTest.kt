package com.posoffline.device

import org.junit.Assert.*
import org.junit.Test
import java.io.File
import java.security.MessageDigest

class EmbeddingSearchTest {
  @Test fun bundledModelMatchesPinnedOfficialArtifact() {
    val bytes = File("src/main/assets/mobilenet_v3_small.tflite").readBytes()
    assertEquals("TFL3", String(bytes, 4, 4, Charsets.US_ASCII))
    val digest = MessageDigest.getInstance("SHA-256").digest(bytes)
      .joinToString("") { "%02x".format(it) }
    assertEquals("bbbb4c51a55a53905af1daec995ca1aae355046f8839bb8c9f5ce9271394bc40", digest)
  }

  @Test fun ranksByCosineSimilarityAndKeepsOriginalCatalogIndices() {
    val matches = EmbeddingSearch.rank(floatArrayOf(1f, 0f), listOf(
      EmbeddingSearch.Candidate(7, floatArrayOf(0f, 1f)),
      EmbeddingSearch.Candidate(2, floatArrayOf(4f, 0f)),
      EmbeddingSearch.Candidate(9, floatArrayOf(-1f, 0f)),
    ))
    assertEquals(listOf(2), matches.map { it.index })
    assertEquals(1.0, matches.first().similarity, 0.000001)
    assertTrue(EmbeddingSearch.recognized(matches))
  }

  @Test fun returnsFiveCandidatesWithDeterministicTies() {
    val candidates = (8 downTo 0).map {
      EmbeddingSearch.Candidate(it, floatArrayOf(1f, 1f))
    }
    assertEquals(listOf(0, 1, 2, 3, 4),
      EmbeddingSearch.rank(floatArrayOf(1f, 1f), candidates).map { it.index })
  }

  @Test fun doesNotReturnAllProductsJustBecauseOnlyTwoHavePhotos() {
    val matches = EmbeddingSearch.rank(floatArrayOf(1f, 0f), listOf(
      EmbeddingSearch.Candidate(4, floatArrayOf(1f, 0f)),
      EmbeddingSearch.Candidate(8, floatArrayOf(0.6f, 0.8f)),
    ))
    assertEquals(listOf(4), matches.map { it.index })
  }

  @Test fun unrelatedPhotoReturnsNoCandidates() {
    val matches = EmbeddingSearch.rank(floatArrayOf(1f, 0f), listOf(
      EmbeddingSearch.Candidate(4, floatArrayOf(0f, 1f)),
      EmbeddingSearch.Candidate(8, floatArrayOf(-1f, 0f)),
    ))
    assertTrue(matches.isEmpty())
    assertFalse(EmbeddingSearch.recognized(matches))
  }

  @Test fun weakOrEmptyMatchesDoNotCloseCamera() {
    assertFalse(EmbeddingSearch.recognized(emptyList()))
    assertFalse(EmbeddingSearch.recognized(listOf(EmbeddingSearch.Match(0, 0.749))))
    assertTrue(EmbeddingSearch.recognized(listOf(EmbeddingSearch.Match(0, 0.75))))
  }

  @Test fun ignoresInvalidCatalogVectors() {
    val candidates = listOf(
      EmbeddingSearch.Candidate(0, floatArrayOf(0f, 0f)),
      EmbeddingSearch.Candidate(1, floatArrayOf(Float.NaN, 1f)),
      EmbeddingSearch.Candidate(2, floatArrayOf(1f)),
      EmbeddingSearch.Candidate(3, floatArrayOf(1f, 0f)),
    )
    assertEquals(listOf(3), EmbeddingSearch.rank(floatArrayOf(1f, 0f), candidates).map { it.index })
  }

  @Test(expected = IllegalArgumentException::class)
  fun rejectsEmptyQueryEmbedding() {
    EmbeddingSearch.rank(floatArrayOf(0f, 0f), emptyList())
  }

  @Test(expected = IllegalArgumentException::class)
  fun rejectsNonFiniteQueryEmbedding() {
    EmbeddingSearch.rank(floatArrayOf(Float.NaN), emptyList())
  }
}
