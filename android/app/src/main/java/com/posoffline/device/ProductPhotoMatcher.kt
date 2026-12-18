package com.posoffline.device

import android.content.Context
import android.graphics.Bitmap
import android.util.LruCache
import com.google.mediapipe.framework.image.BitmapImageBuilder
import com.google.mediapipe.tasks.core.BaseOptions
import com.google.mediapipe.tasks.vision.core.RunningMode
import com.google.mediapipe.tasks.vision.imageembedder.ImageEmbedder
import java.security.MessageDigest

// Own and use each matcher on one worker thread, including close().
class ProductPhotoMatcher(context: Context) : AutoCloseable {
  private class InvalidPhoto(cause: Exception) : IllegalArgumentException("Foto produk tidak valid.", cause)

  companion object {
    private val cache = LruCache<String, FloatArray>(1024)
  }

  private val embedder = ImageEmbedder.createFromOptions(
    context.applicationContext,
    ImageEmbedder.ImageEmbedderOptions.builder()
      .setBaseOptions(BaseOptions.builder().setModelAssetPath("mobilenet_v3_small.tflite").build())
      .setRunningMode(RunningMode.IMAGE)
      .setL2Normalize(true)
      .build(),
  )

  fun features(bitmap: Bitmap): FloatArray {
    val image = BitmapImageBuilder(bitmap).build()
    try {
      return embedder.embed(image).embeddingResult().embeddings().first().floatEmbedding().copyOf()
    } finally {
      image.close()
    }
  }

  private fun photoFeatures(photo: String): FloatArray {
    val digest = MessageDigest.getInstance("SHA-256").digest(photo.toByteArray())
    val key = digest.joinToString("") { "%02x".format(it) }
    cache.get(key)?.let { return it }
    val bitmap = try {
      ProductPhotos.decode(photo)
    } catch (error: Exception) {
      throw InvalidPhoto(error)
    }
    try {
      return features(bitmap).also { cache.put(key, it) }
    } finally {
      bitmap.recycle()
    }
  }

  fun prepare(
    photos: List<String>,
    cancelled: () -> Boolean = { false },
  ): List<EmbeddingSearch.Candidate> {
    val candidates = mutableListOf<EmbeddingSearch.Candidate>()
    for ((index, photo) in photos.withIndex()) {
      if (Thread.currentThread().isInterrupted || cancelled()) break
      // Bad catalog photos may be skipped; model/inference failures must reach the caller.
      val embedding = try {
        photoFeatures(photo)
      } catch (_: InvalidPhoto) {
        continue
      }
      candidates.add(EmbeddingSearch.Candidate(index, embedding))
    }
    return candidates
  }

  fun rank(photo: String, photos: List<String>): List<Int> =
    EmbeddingSearch.rank(photoFeatures(photo), prepare(photos)).map { it.index }

  override fun close() {
    embedder.close()
  }
}
