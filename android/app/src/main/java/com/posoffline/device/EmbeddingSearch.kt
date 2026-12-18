package com.posoffline.device

import kotlin.math.sqrt

object EmbeddingSearch {
  data class Candidate(val index: Int, val embedding: FloatArray)
  data class Match(val index: Int, val similarity: Double)

  // shortcut: initial heuristic, calibrate with actual store packaging before tuning.
  private const val MIN_SIMILARITY = 0.75

  fun recognized(matches: List<Match>): Boolean =
    matches.firstOrNull()?.similarity?.let { it >= MIN_SIMILARITY } ?: false

  fun rank(target: FloatArray, candidates: List<Candidate>): List<Match> {
    require(target.isNotEmpty() && target.all { it.isFinite() }) { "Embedding foto tidak valid." }
    val targetNorm = sqrt(target.sumOf { it.toDouble() * it })
    require(targetNorm > 0.0) { "Embedding foto kosong." }
    return candidates.mapNotNull { candidate ->
      val vector = candidate.embedding
      if (vector.size != target.size || vector.any { !it.isFinite() }) return@mapNotNull null
      val norm = sqrt(vector.sumOf { it.toDouble() * it })
      if (norm == 0.0) return@mapNotNull null
      val dot = target.indices.sumOf { target[it].toDouble() * vector[it] }
      Match(candidate.index, (dot / (targetNorm * norm)).coerceIn(-1.0, 1.0))
    }.filter { it.similarity >= MIN_SIMILARITY }
      .sortedWith(compareByDescending<Match> { it.similarity }.thenBy { it.index })
      .take(5)
  }
}
