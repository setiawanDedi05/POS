package com.posoffline.device

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Bundle
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.camera.core.CameraSelector
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.common.InputImage
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

class BarcodeActivity : ComponentActivity() {
  private val executor = Executors.newSingleThreadExecutor()
  private val scanner = BarcodeScanning.getClient()
  private val processing = AtomicBoolean(false)
  private var provider: ProcessCameraProvider? = null
  private fun fail(message: String) {
    setResult(Activity.RESULT_CANCELED, Intent().putExtra("error", message)); finish()
  }
  @androidx.annotation.OptIn(ExperimentalGetImage::class)
  override fun onCreate(state: Bundle?) {
    super.onCreate(state)
    if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
      fail("Izin kamera belum diberikan."); return
    }
    val root = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }
    val preview = PreviewView(this)
    root.addView(preview, FrameLayout.LayoutParams(-1, -1))
    val controls = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL; setPadding(24, 24, 24, 24); setBackgroundColor(0xE6352C46.toInt())
      addView(TextView(this@BarcodeActivity).apply {
        text = "Arahkan kamera ke barcode produk"; textSize = 18f; setTextColor(Color.WHITE); gravity = Gravity.CENTER
      }, LinearLayout.LayoutParams(-1, -2))
      addView(Button(this@BarcodeActivity).apply {
        val density = resources.displayMetrics.density
        text = "Batal"; isAllCaps = false; minHeight = (48 * density).toInt()
        setTextColor(Color.parseColor("#54377F"))
        background = android.graphics.drawable.GradientDrawable().apply { setColor(Color.parseColor("#E9DDF7")); cornerRadius = 18 * density; setStroke((2 * density).toInt(), Color.WHITE) }
        setOnClickListener { finish() }
      }, LinearLayout.LayoutParams(-1, -2))
    }
    root.addView(controls, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM))
    ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
      val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars()); view.setPadding(bars.left, bars.top, bars.right, bars.bottom); insets
    }
    setContentView(root)
    val future = ProcessCameraProvider.getInstance(this)
    future.addListener({
      if (isFinishing || isDestroyed) return@addListener
      try {
        val cameraProvider = future.get(); provider = cameraProvider
        val cameraPreview = Preview.Builder().build().also { it.surfaceProvider = preview.surfaceProvider }
        val analysis = ImageAnalysis.Builder().setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST).build()
        analysis.setAnalyzer(executor) { proxy ->
          val image = proxy.image
          if (image == null || isFinishing || !processing.compareAndSet(false, true)) { proxy.close(); return@setAnalyzer }
          scanner.process(InputImage.fromMediaImage(image, proxy.imageInfo.rotationDegrees))
            .addOnSuccessListener { codes ->
              val value = codes.firstOrNull { !it.rawValue.isNullOrBlank() }?.rawValue
              if (value != null && !isFinishing && !isDestroyed) {
                setResult(Activity.RESULT_OK, Intent().putExtra("barcode", value)); finish()
              }
            }
            .addOnFailureListener { if (!isFinishing && !isDestroyed) fail("Barcode tidak dapat dipindai. Coba lagi atau ketik barcode secara manual.") }
            .addOnCompleteListener { proxy.close(); processing.set(false) }
        }
        cameraProvider.unbindAll()
        cameraProvider.bindToLifecycle(this, CameraSelector.DEFAULT_BACK_CAMERA, cameraPreview, analysis)
      } catch (_: Exception) { fail("Kamera tidak tersedia. Anda tetap dapat mencari produk secara manual.") }
    }, ContextCompat.getMainExecutor(this))
  }
  override fun onDestroy() {
    provider?.unbindAll(); scanner.close(); executor.shutdownNow(); super.onDestroy()
  }
}
