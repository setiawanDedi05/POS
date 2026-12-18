package com.posoffline.device

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Matrix
import android.os.Bundle
import android.os.SystemClock
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import java.util.concurrent.Executors

class PackagingScanActivity : ComponentActivity() {
  companion object {
    private const val FRAME_INTERVAL_MS = 400L
    private const val STABLE_FRAMES_REQUIRED = 3
    private const val MAX_SIMILARITY_DISTANCE = 0.4
    // Keep photo payload out of Intent extras and release it after the scan result.
    @Volatile var photos: List<String>? = null
  }

  private val executor = Executors.newSingleThreadExecutor()
  private var provider: ProcessCameraProvider? = null
  private var candidates = emptyList<ProductPhotos.Candidate>()
  private var lastFrame = 0L
  private var bestIndex = -1
  private var stableFrames = 0
  private lateinit var status: TextView
  private lateinit var choose: Button
  private var matches = intArrayOf()

  private fun fail(message: String) {
    if (isFinishing || isDestroyed) return
    setResult(Activity.RESULT_CANCELED, Intent().putExtra("error", message))
    finish()
  }

  private fun complete(indices: IntArray) {
    if (isFinishing || isDestroyed || indices.isEmpty()) return
    setResult(Activity.RESULT_OK, Intent().putExtra("indices", indices))
    finish()
  }

  override fun onCreate(state: Bundle?) {
    super.onCreate(state)
    if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
      fail("Izin kamera belum diberikan.")
      return
    }
    val source = photos
    if (source.isNullOrEmpty()) {
      fail("Belum ada foto katalog. Tambahkan foto produk terlebih dahulu.")
      return
    }
    val primary = runCatching {
      Color.parseColor(intent.getStringExtra("primary") ?: "#7028FF")
    }.getOrDefault(Color.parseColor("#7028FF"))
    val density = resources.displayMetrics.density
    val root = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }
    val preview = PreviewView(this).apply { scaleType = PreviewView.ScaleType.FIT_CENTER }
    root.addView(preview, FrameLayout.LayoutParams(-1, -1))
    val controls = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      setPadding((20 * density).toInt(), (16 * density).toInt(), (20 * density).toInt(), (16 * density).toInt())
      setBackgroundColor(0xED201C2B.toInt())
    }
    status = TextView(this).apply {
      text = "Menyiapkan pemindai kemasan…"
      textSize = 16f
      gravity = Gravity.CENTER
      setTextColor(Color.WHITE)
    }
    controls.addView(status, LinearLayout.LayoutParams(-1, -2))
    controls.addView(TextView(this).apply {
      text = "Penuhi bagian tengah dengan satu kemasan. Hasil tetap perlu dipilih."
      textSize = 13f
      gravity = Gravity.CENTER
      setTextColor(0xFFE0DDE7.toInt())
      setPadding(0, (8 * density).toInt(), 0, (8 * density).toInt())
    }, LinearLayout.LayoutParams(-1, -2))
    choose = Button(this).apply {
      text = "Lihat kandidat"
      isAllCaps = false
      isEnabled = false
      minHeight = (48 * density).toInt()
      setTextColor(Color.WHITE)
      backgroundTintList = android.content.res.ColorStateList.valueOf(primary)
      setOnClickListener { complete(matches) }
    }
    controls.addView(choose, LinearLayout.LayoutParams(-1, -2))
    controls.addView(Button(this).apply {
      text = "Batal"
      isAllCaps = false
      minHeight = (48 * density).toInt()
      setOnClickListener { finish() }
    }, LinearLayout.LayoutParams(-1, -2))
    root.addView(controls, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM))
    ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
      val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
      view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
      insets
    }
    setContentView(root)
    executor.execute {
      candidates = ProductPhotos.prepare(source)
      runOnUiThread {
        if (!isFinishing && !isDestroyed) {
          if (candidates.isEmpty()) fail("Foto katalog tidak dapat dibaca. Pilih ulang foto produk.")
          else status.text = "Arahkan kemasan ke tengah kamera"
        }
      }
    }
    val future = ProcessCameraProvider.getInstance(this)
    future.addListener({
      if (isFinishing || isDestroyed) return@addListener
      try {
        val cameraProvider = future.get()
        provider = cameraProvider
        val cameraPreview = Preview.Builder().build().also { it.surfaceProvider = preview.surfaceProvider }
        val analysis = ImageAnalysis.Builder()
          .setOutputImageFormat(ImageAnalysis.OUTPUT_IMAGE_FORMAT_RGBA_8888)
          .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
          .build()
        analysis.setAnalyzer(executor, ::analyze)
        cameraProvider.unbindAll()
        cameraProvider.bindToLifecycle(this, CameraSelector.DEFAULT_BACK_CAMERA, cameraPreview, analysis)
      } catch (_: Exception) {
        fail("Kamera tidak tersedia. Anda tetap dapat mencari produk secara manual.")
      }
    }, ContextCompat.getMainExecutor(this))
  }

  private fun analyze(proxy: ImageProxy) {
    try {
      val now = SystemClock.elapsedRealtime()
      if (isFinishing || isDestroyed || candidates.isEmpty() || now - lastFrame < FRAME_INTERVAL_MS) return
      lastFrame = now
      val bitmap = proxy.toBitmap()
      try {
        val matrix = Matrix().apply { postRotate(proxy.imageInfo.rotationDegrees.toFloat()) }
        val rotated = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
        try {
          val side = (minOf(rotated.width, rotated.height) * 0.7).toInt().coerceAtLeast(1)
          val crop = Bitmap.createBitmap(rotated, (rotated.width - side) / 2, (rotated.height - side) / 2, side, side)
          try {
            val ranking = ProductPhotos.rankFeatures(ProductPhotos.features(crop), candidates)
            val best = ranking.firstOrNull() ?: return
            // This is a similarity gate, not a calibrated identity/confidence score.
            if (best.distance <= MAX_SIMILARITY_DISTANCE) {
              stableFrames = if (bestIndex == best.index) stableFrames + 1 else 1
              bestIndex = best.index
            } else {
              stableFrames = 0
              bestIndex = -1
            }
            val indices = ranking.map { it.index }.toIntArray()
            val stable = stableFrames >= STABLE_FRAMES_REQUIRED
            runOnUiThread {
              if (!isFinishing && !isDestroyed) {
                matches = indices
                choose.isEnabled = true
                status.text = if (stableFrames > 0) "Tahan kemasan sebentar…" else "Dekatkan kemasan dan sesuaikan cahaya"
                if (stable) complete(indices)
              }
            }
          } finally {
            if (crop !== rotated) crop.recycle()
          }
        } finally {
          if (rotated !== bitmap) rotated.recycle()
        }
      } finally {
        bitmap.recycle()
      }
    } catch (_: Exception) {
      runOnUiThread { fail("Kemasan belum dapat dipindai. Coba lagi atau gunakan pencarian manual.") }
    } finally {
      proxy.close()
    }
  }

  override fun onDestroy() {
    provider?.unbindAll()
    executor.shutdownNow()
    super.onDestroy()
  }
}
