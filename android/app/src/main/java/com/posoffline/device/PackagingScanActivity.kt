package com.posoffline.device

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Color
import android.os.Handler
import android.os.Looper
import android.os.Bundle
import android.os.SystemClock
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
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
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import java.util.concurrent.Executors

class PackagingScanActivity : ComponentActivity() {
  private val executor = Executors.newSingleThreadExecutor()
  private var provider: ProcessCameraProvider? = null
  private val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
  private val processing = java.util.concurrent.atomic.AtomicBoolean(false)
  @Volatile private var stopped = false
  private var lastFrame = 0L
  private lateinit var status: TextView
  private lateinit var rawText: TextView
  private val readings = PackagingScanReadings()
  private val handler = Handler(Looper.getMainLooper())
  private val timeout = Runnable {
    if (!stopped && !isFinishing && !isDestroyed) {
      complete()
    }
  }

  private fun startTimeout() {
    handler.removeCallbacks(timeout)
    handler.postDelayed(timeout, 3000L)
  }

  private fun fail(message: String) {
    if (isFinishing || isDestroyed) return
    setResult(Activity.RESULT_CANCELED, Intent().putExtra("error", message))
    finish()
  }

  private fun complete() {
    if (isFinishing || isDestroyed) return
    stopped = true
    handler.removeCallbacks(timeout)
    provider?.unbindAll()
    setResult(Activity.RESULT_OK, Intent().putStringArrayListExtra("readings", readings.snapshot()))
    finish()
  }

  override fun onCreate(state: Bundle?) {
    super.onCreate(state)
    if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
      fail("Izin kamera belum diberikan.")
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
      text = "Menyiapkan kamera…"
      textSize = 16f
      maxLines = 2
      gravity = Gravity.CENTER
      setTextColor(Color.WHITE)
    }
    controls.addView(status, LinearLayout.LayoutParams(-1, -2))
    controls.addView(TextView(this).apply {
      text = "Tahan satu kemasan tetap di tengah kamera. Hasil akan muncul otomatis."
      textSize = 13f
      gravity = Gravity.CENTER
      setTextColor(0xFFE0DDE7.toInt())
      setPadding(0, (8 * density).toInt(), 0, (8 * density).toInt())
    }, LinearLayout.LayoutParams(-1, -2))
    controls.addView(TextView(this).apply {
      text = "OCR mentah"
      textSize = 12f
      setTextColor(0xFFE0DDE7.toInt())
    }, LinearLayout.LayoutParams(-1, -2))
    rawText = TextView(this).apply {
      text = "Belum ada tulisan terbaca."
      textSize = 13f
      setTextColor(Color.WHITE)
      setPadding(0, (6 * density).toInt(), 0, (6 * density).toInt())
    }
    val rawScroll = ScrollView(this).apply { addView(rawText) }
    val rawHeight = minOf((120 * density).toInt(), (resources.displayMetrics.heightPixels * 0.18).toInt())
    controls.addView(rawScroll, LinearLayout.LayoutParams(-1, rawHeight))
    controls.addView(Button(this).apply {
      text = "Batal"
      setTextColor(Color.WHITE)
      backgroundTintList = android.content.res.ColorStateList.valueOf(primary)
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
    status.text = "Arahkan satu kemasan ke tengah kamera"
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
        startTimeout()
      } catch (_: Exception) {
        fail("Kamera tidak tersedia. Anda tetap dapat mencari produk secara manual.")
      }
    }, ContextCompat.getMainExecutor(this))
  }

  private fun analyze(proxy: ImageProxy) {
    val now = SystemClock.elapsedRealtime()
    if (stopped || now - lastFrame < 500L || !processing.compareAndSet(false, true)) {
      proxy.close()
      return
    }
    lastFrame = now
    var bitmap: Bitmap? = null
    try {
      val frame = proxy.toBitmap()
      bitmap = frame
      recognizer.process(InputImage.fromBitmap(frame, proxy.imageInfo.rotationDegrees))
        .addOnSuccessListener { result ->
          if (!stopped && !isFinishing && !isDestroyed) {
            rawText.text = result.text.take(10000).ifBlank { "Belum ada tulisan terbaca." }
            val text = if (intent.getBooleanExtra("allText", false)) result.text else PackagingPrimaryText.read(result)
            status.text = "Memindai produk… Tahan kemasan tetap diam."
            readings.add(text)
          }
        }
        .addOnFailureListener {
          if (!stopped) fail("Tulisan belum dapat dibaca. Coba lagi atau cari produk manual.")
        }
        .addOnCompleteListener {
          frame.recycle()
          proxy.close()
          processing.set(false)
          if (stopped) recognizer.close()
        }
    } catch (_: Exception) {
      bitmap?.recycle()
      proxy.close()
      processing.set(false)
      runOnUiThread { fail("Kemasan belum dapat dipindai. Coba lagi atau cari produk manual.") }
    }
  }

  override fun onStart() {
    super.onStart()
    if (provider != null && !stopped) {
      readings.clear()
      rawText.text = "Belum ada tulisan terbaca."
      startTimeout()
    }
  }

  override fun onStop() {
    handler.removeCallbacks(timeout)
    super.onStop()
  }

  override fun onDestroy() {
    stopped = true
    handler.removeCallbacks(timeout)
    provider?.unbindAll()
    if (!processing.get()) recognizer.close()
    executor.shutdown()
    super.onDestroy()
  }
}
