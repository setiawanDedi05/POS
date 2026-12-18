package com.posoffline.device

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.modules.core.DeviceEventManagerModule
import androidx.core.content.FileProvider
import java.io.File
import org.json.JSONObject
import java.security.KeyStore
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64
import java.util.UUID
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicLong
import javax.crypto.KeyGenerator
import javax.crypto.Mac
import javax.crypto.SecretKey
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

class PosDeviceModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  private var scanPromise: Promise? = null
  private var filePromise: Promise? = null
  private var voicePromise: Promise? = null
  private var speechRecognizer: SpeechRecognizer? = null
  private val mainHandler = Handler(Looper.getMainLooper())
  private var captureFile: File? = null
  private var fileText: String? = null
  private var fileLimit = 2000000

  private val activityListener = object : BaseActivityEventListener() {
    override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
      if (requestCode == 3106) {
        val pending = scanPromise ?: return
        scanPromise = null
        val error = data?.getStringExtra("error")
        if (error != null) {
          pending.reject("CAMERA", error)
        } else if (resultCode == Activity.RESULT_OK) {
          pending.resolve(Arguments.fromList(data?.getStringArrayListExtra("readings") ?: emptyList<String>()))
        } else {
          pending.resolve(null)
        }
        return
      }
      if (requestCode == 3105) {
        val pending = filePromise ?: return
        val photo = captureFile
        filePromise = null; captureFile = null
        if (resultCode != Activity.RESULT_OK || photo == null) { photo?.delete(); pending.resolve(null); return }
        async(pending) {
          try { ProductPhotos.read(context, android.net.Uri.fromFile(photo)) }
          finally { photo.delete() }
        }
        return
      }
      if (requestCode == 3104) {
        val pending = filePromise ?: return
        filePromise = null
        val uri = data?.data
        if (resultCode != Activity.RESULT_OK || uri == null) { pending.resolve(null); return }
        async(pending) {
          ProductPhotos.read(context, uri)
        }
        return
      }
      if (requestCode == 3107) {
        val pending = filePromise ?: return
        filePromise = null
        val uri = data?.data
        if (resultCode != Activity.RESULT_OK || uri == null) pending.resolve(null)
        else recognizePackaging(uri, pending)
        return
      }
      if (requestCode == 3102 || requestCode == 3103) {
        val pending = filePromise ?: return
        val text = fileText
        val limit = fileLimit
        filePromise = null; fileText = null
        val uri = data?.data
        if (resultCode != Activity.RESULT_OK || uri == null) { pending.resolve(if (requestCode == 3102) null else false); return }
        async(pending) {
          if (requestCode == 3103) {
            context.contentResolver.openOutputStream(uri, "wt")?.use { it.write(requireNotNull(text).toByteArray(Charsets.UTF_8)); it.flush() } ?: error("File tidak dapat ditulis.")
            val expected = requireNotNull(text).toByteArray(Charsets.UTF_8)
            val digest = MessageDigest.getInstance("SHA-256")
            var size = 0L
            context.contentResolver.openInputStream(uri)?.use { input ->
              val buffer = ByteArray(8192)
              while (true) { val count = input.read(buffer); if (count < 0) break; size += count; require(size <= expected.size) { "Verifikasi file gagal." }; digest.update(buffer, 0, count) }
            } ?: error("File tersimpan belum dapat diverifikasi. Jangan lanjutkan restore.")
            require(size == expected.size.toLong() && MessageDigest.isEqual(digest.digest(), MessageDigest.getInstance("SHA-256").digest(expected))) { "Verifikasi file gagal. Periksa penyimpanan lalu coba lagi." }
            true
          } else {
            val bytes = context.contentResolver.openInputStream(uri)?.use { input ->
              val output = java.io.ByteArrayOutputStream(); val buffer = ByteArray(8192)
              while (true) { val size = input.read(buffer); if (size < 0) break; require(output.size() + size <= limit) { "File terlalu besar." }; output.write(buffer, 0, size) }
              output.toByteArray()
            } ?: error("File tidak dapat dibaca.")
            Charsets.UTF_8.newDecoder().decode(java.nio.ByteBuffer.wrap(bytes)).toString()
          }
        }
        return
      }
      if (requestCode != 3101) return
      val pending = scanPromise ?: return
      scanPromise = null
      val error = data?.getStringExtra("error")
      if (error != null) pending.reject("CAMERA", error)
      else pending.resolve(if (resultCode == Activity.RESULT_OK) data?.getStringExtra("barcode") else null)
    }
  }
  init { context.addActivityEventListener(activityListener) }
  private val worker = Executors.newSingleThreadExecutor()
  private val prefs get() = context.getSharedPreferences("pos-access", Context.MODE_PRIVATE)
  override fun getName() = "PosDevice"
  private fun async(promise: Promise, task: () -> Any?) {
    worker.execute {
      try { promise.resolve(task()) }
      catch (e: Exception) { promise.reject("POS_DEVICE", DeviceErrors.message(e)) }
    }
  }
  override fun invalidate() {
    context.removeActivityEventListener(activityListener)
    scanPromise?.reject("CAMERA", "Pemindaian dihentikan."); scanPromise = null
    filePromise?.reject("FILE", "Pemilihan file dihentikan."); filePromise = null; fileText = null
    mainHandler.post { try { speechRecognizer?.cancel() } catch (_: Exception) {}; finishVoice(error = "Pengenalan suara dihentikan.") }
    worker.shutdownNow(); super.invalidate()
  }
  private fun finishVoice(error: String? = null, results: List<String>? = null) {
    val pending = voicePromise ?: return
    voicePromise = null
    try { speechRecognizer?.destroy() } catch (_: Exception) {}
    speechRecognizer = null
    if (error != null) pending.reject("VOICE", error)
    else pending.resolve(Arguments.createArray().apply { results.orEmpty().forEach { pushString(it) } })
  }
  @ReactMethod
  fun addListener(@Suppress("UNUSED_PARAMETER") eventName: String) {}
  @ReactMethod
  fun removeListeners(@Suppress("UNUSED_PARAMETER") count: Int) {}
  @ReactMethod
  fun listenSpeech(promise: Promise) {
    val activity = context.currentActivity
    if (activity == null) { promise.reject("VOICE", "Aplikasi belum aktif."); return }
    activity.runOnUiThread {
      if (scanPromise != null || filePromise != null || voicePromise != null) { promise.reject("VOICE", "Operasi perangkat masih berjalan."); return@runOnUiThread }
      if (context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
        promise.reject("VOICE", "Izin mikrofon belum diberikan."); return@runOnUiThread
      }
      if (!SpeechRecognizer.isRecognitionAvailable(context)) {
        promise.reject("VOICE", "Pengenalan suara belum tersedia di perangkat ini."); return@runOnUiThread
      }
      voicePromise = promise
      startSpeechStep("id-ID", true, 0)
    }
  }
  private fun speechIntent(language: String, preferOffline: Boolean) = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
    putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
    putExtra(RecognizerIntent.EXTRA_LANGUAGE, language)
    putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, language)
    putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, preferOffline)
    putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
    putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5)
    putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 2000L)
    putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2500L)
    putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, context.packageName)
  }
  private fun startSpeechStep(language: String, preferOffline: Boolean, step: Int) {
    if (voicePromise == null) return
    try { speechRecognizer?.destroy() } catch (_: Exception) {}
    val recognizer = SpeechRecognizer.createSpeechRecognizer(context)
    speechRecognizer = recognizer
    recognizer.setRecognitionListener(object : RecognitionListener {
      override fun onReadyForSpeech(params: Bundle?) {}
      override fun onBeginningOfSpeech() {}
      override fun onRmsChanged(rmsdB: Float) {}
      override fun onBufferReceived(buffer: ByteArray?) {}
      override fun onEndOfSpeech() {}
      override fun onError(error: Int) {
        if (voicePromise == null) return
        if (VoiceErrors.isLanguageError(error)) {
          when (step) {
            0 -> { startSpeechStep("id-ID", false, 1); return }
            1 -> { startSpeechStep("in-ID", false, 2); return }
          }
        }
        finishVoice(error = VoiceErrors.message(error))
      }
      override fun onResults(results: Bundle?) {
        finishVoice(results = VoiceErrors.candidates(results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)))
      }
      override fun onPartialResults(partialResults: Bundle?) {
        val text = VoiceErrors.candidates(partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)).firstOrNull() ?: return
        if (context.hasActiveReactInstance()) {
          context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit("posVoicePartial", text)
        }
      }
      override fun onEvent(eventType: Int, params: Bundle?) {}
    })
    try { recognizer.startListening(speechIntent(language, preferOffline)) }
    catch (_: Exception) { finishVoice(error = "Pengenalan suara tidak dapat dimulai.") }
  }
  @ReactMethod
  fun openVoiceSettings(promise: Promise) {
    val activity = context.currentActivity
    if (activity == null) { promise.reject("VOICE", "Aplikasi belum aktif."); return }
    activity.runOnUiThread {
      try {
        activity.startActivity(Intent("android.settings.VOICE_INPUT_SETTINGS"))
        promise.resolve(null)
      } catch (_: Exception) {
        try {
          activity.startActivity(Intent(Settings.ACTION_SETTINGS))
          promise.resolve(null)
        } catch (_: Exception) {
          promise.reject("VOICE", "Pengaturan suara tidak dapat dibuka.")
        }
      }
    }
  }
  @ReactMethod
  fun stopSpeech(promise: Promise) {
    mainHandler.post { try { speechRecognizer?.stopListening() } catch (_: Exception) {}; promise.resolve(null) }
  }
  @ReactMethod
  fun cancelSpeech(promise: Promise) {
    mainHandler.post { try { speechRecognizer?.cancel() } catch (_: Exception) {}; finishVoice(results = emptyList()); promise.resolve(null) }
  }
  @ReactMethod
  fun scanBarcode(promise: Promise) {
    val activity = context.currentActivity
    if (activity == null) { promise.reject("CAMERA", "Aplikasi belum aktif."); return }
    activity.runOnUiThread {
      if (scanPromise != null || filePromise != null || voicePromise != null) { promise.reject("CAMERA", "Pemindaian masih berjalan."); return@runOnUiThread }
      if (context.checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
        promise.reject("CAMERA", "Izin kamera belum diberikan."); return@runOnUiThread
      }
      scanPromise = promise
      try { activity.startActivityForResult(Intent(activity, BarcodeActivity::class.java), 3101) }
      catch (_: Exception) { scanPromise = null; promise.reject("CAMERA", "Kamera tidak dapat dibuka.") }
    }
  }
  private fun openDocument(intent: Intent, request: Int, text: String?, limit: Int, promise: Promise) {
    val activity = context.currentActivity
    if (activity == null) { promise.reject("FILE", "Aplikasi belum aktif."); return }
    activity.runOnUiThread {
      if (scanPromise != null || filePromise != null || voicePromise != null) { promise.reject("FILE", "Operasi perangkat masih berjalan."); return@runOnUiThread }
      filePromise = promise; fileText = text; fileLimit = limit
      try { activity.startActivityForResult(intent, request) }
      catch (_: Exception) { filePromise = null; fileText = null; promise.reject("FILE", "Pemilih file tidak dapat dibuka.") }
    }
  }
  @ReactMethod
  fun scanPackaging(primary: String, promise: Promise) {
    val activity = context.currentActivity
    if (activity == null) {
      promise.reject("CAMERA", "Aplikasi belum aktif.")
      return
    }
    activity.runOnUiThread {
      if (scanPromise != null || filePromise != null || voicePromise != null) {
        promise.reject("CAMERA", "Operasi perangkat masih berjalan.")
        return@runOnUiThread
      }
      if (context.checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
        promise.reject("CAMERA", "Izin kamera belum diberikan.")
        return@runOnUiThread
      }
      scanPromise = promise
      try {
        activity.startActivityForResult(Intent(activity, PackagingScanActivity::class.java).putExtra("primary", primary), 3106)
      } catch (_: Exception) {
        scanPromise = null
        promise.reject("CAMERA", "Pemindai kemasan tidak dapat dibuka.")
      }
    }
  }
  @ReactMethod
  fun captureProductPhoto(promise: Promise) {
    val activity = context.currentActivity
    if (activity == null) { promise.reject("CAMERA", "Aplikasi belum aktif."); return }
    activity.runOnUiThread {
      if (scanPromise != null || filePromise != null || voicePromise != null) { promise.reject("CAMERA", "Operasi perangkat masih berjalan."); return@runOnUiThread }
      if (context.checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) { promise.reject("CAMERA", "Izin kamera belum diberikan."); return@runOnUiThread }
      try {
        val directory = File(context.cacheDir, "product-photos").apply { mkdirs() }
        val file = File.createTempFile("capture-", ".jpg", directory)
        captureFile = file
        val uri = FileProvider.getUriForFile(context, context.packageName + ".receipts", file)
        val intent = Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE).putExtra(android.provider.MediaStore.EXTRA_OUTPUT, uri).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
        intent.clipData = android.content.ClipData.newRawUri("Foto produk", uri)
        filePromise = promise
        activity.startActivityForResult(intent, 3105)
      } catch (_: Exception) { filePromise = null; captureFile?.delete(); captureFile = null; promise.reject("CAMERA", "Kamera tidak dapat dibuka. Gunakan galeri atau periksa aplikasi kamera perangkat.") }
    }
  }
  private fun recognizePackaging(uri: android.net.Uri, promise: Promise) {
    val recognizer = com.google.mlkit.vision.text.TextRecognition.getClient(
      com.google.mlkit.vision.text.latin.TextRecognizerOptions.DEFAULT_OPTIONS,
    )
    try {
      val image = com.google.mlkit.vision.common.InputImage.fromFilePath(context, uri)
      recognizer.process(image)
        .addOnSuccessListener { promise.resolve(PackagingPrimaryText.read(it)) }
        .addOnFailureListener { promise.reject("OCR", "Foto belum dapat dibaca. Coba foto lain.") }
        .addOnCompleteListener { recognizer.close() }
    } catch (_: Exception) {
      recognizer.close()
      promise.reject("OCR", "Foto tidak dapat dibaca.")
    }
  }
  @ReactMethod
  fun pickPackagingText(promise: Promise) {
    openDocument(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), 3107, null, 0, promise)
  }
  @ReactMethod
  fun pickProductPhoto(promise: Promise) {
    openDocument(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), 3104, null, 0, promise)
  }
  @ReactMethod
  fun pickTextFile(maxBytes: Double, promise: Promise) {
    if (!maxBytes.isFinite() || maxBytes < 1 || maxBytes > 32 * 1024 * 1024) { promise.reject("FILE", "Batas file tidak valid."); return }
    openDocument(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), 3102, null, maxBytes.toInt(), promise)
  }
  @ReactMethod
  fun saveTextFile(name: String, mime: String, text: String, promise: Promise) {
    if (text.toByteArray(Charsets.UTF_8).size > 32 * 1024 * 1024) { promise.reject("FILE", "File terlalu besar."); return }
    openDocument(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name), 3103, text, 0, promise)
  }
  private fun encode(bytes: ByteArray) = Base64.getEncoder().encodeToString(bytes)
  private fun decode(text: String) = Base64.getDecoder().decode(text)
  private fun pinDigest(pin: String, salt: ByteArray): ByteArray {
    val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    val alias = "pos-pin-pepper"
    val secret = if (store.containsAlias(alias)) store.getKey(alias, null) as SecretKey else {
      KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_HMAC_SHA256, "AndroidKeyStore").apply {
        init(KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY).setDigests(KeyProperties.DIGEST_SHA256).build())
      }.generateKey()
    }
    val spec = PBEKeySpec(pin.toCharArray(), salt, 210000, 256)
    val stretched = try { SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded } finally { spec.clearPassword() }
    return try { Mac.getInstance("HmacSHA256").apply { init(secret) }.doFinal(stretched) } finally { stretched.fill(0) }
  }
  private fun adapter() = (context.getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager).adapter.also {
    if (Build.VERSION.SDK_INT >= 31) require(context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED) { "Izin Bluetooth belum diberikan." }
    require(it != null && it.isEnabled) { "Aktifkan Bluetooth terlebih dahulu." }
  }!!
  @ReactMethod(isBlockingSynchronousMethod = true)
  fun newId(): String = UUID.randomUUID().toString()

  @ReactMethod
  fun hasPin(promise: Promise) = async(promise) { prefs.contains("digest") }

  @ReactMethod
  fun setPin(pin: String, promise: Promise) = async(promise) {
    require(!prefs.contains("digest")) { "PIN sudah diatur." }
    require(pin.matches(Regex("[0-9]{6}"))) { "PIN harus 6 angka." }
    val salt = ByteArray(16).also { SecureRandom().nextBytes(it) }
    check(prefs.edit().putString("salt", encode(salt)).putString("digest", encode(pinDigest(pin, salt))).commit()) { "PIN tidak dapat disimpan." }
    null
  }

  @ReactMethod
  fun verifyPin(pin: String, promise: Promise) = async(promise) {
    require(System.currentTimeMillis() >= prefs.getLong("blockedUntil", 0)) { "Terlalu banyak percobaan. Tunggu sebelum mencoba lagi." }
    require(pin.matches(Regex("[0-9]{6}"))) { "PIN harus 6 angka." }
    val expected = prefs.getString("digest", null) ?: error("PIN belum diatur.")
    val ok = MessageDigest.isEqual(decode(expected), pinDigest(pin, decode(requireNotNull(prefs.getString("salt", null)))))
    if (ok) prefs.edit().putInt("attempts", 0).putLong("blockedUntil", 0).commit()
    else {
      val attempts = minOf(100, prefs.getInt("attempts", 0) + 1)
      prefs.edit().putInt("attempts", attempts).putLong("blockedUntil", if (attempts >= 5) System.currentTimeMillis() + minOf(300000L, 30000L * (attempts - 4)) else 0).commit()
    }
    ok
  }

  @ReactMethod
  fun encryptBackup(text: String, password: String, promise: Promise) = async(promise) {
    val data = BackupCrypto.encrypt(text, password)
    JSONObject().put("format", "POS-BACKUP").put("version", 1).put("iterations", BackupCrypto.ITERATIONS)
      .put("salt", encode(data.salt)).put("nonce", encode(data.nonce)).put("cipher", encode(data.cipher)).toString()
  }

  @ReactMethod
  fun decryptBackup(text: String, password: String, promise: Promise) = async(promise) {
    require(text.length <= 24 * 1024 * 1024) { "File backup terlalu besar." }
    try {
      val json = JSONObject(text)
      require(json.getString("format") == "POS-BACKUP" && json.getInt("version") == 1 && json.getInt("iterations") == BackupCrypto.ITERATIONS)
      BackupCrypto.decrypt(BackupCrypto.Encrypted(decode(json.getString("salt")), decode(json.getString("nonce")), decode(json.getString("cipher"))), password)
    } catch (_: Exception) { error("Kata sandi salah atau backup rusak/tidak didukung.") }
  }

  private fun receiptLines(input: ReadableArray): List<String> {
    require(input.size() in 1..6000) { "Struk terlalu panjang." }
    return (0 until input.size()).map { index -> requireNotNull(input.getString(index)).also { require(it.length <= 80 && it.none { ch -> ch < ' ' }) { "Baris struk tidak valid." } } }
  }
  @ReactMethod
  fun shareReceipt(input: ReadableArray, format: String, promise: Promise) {
    val activity = context.currentActivity
    if (activity == null) { promise.reject("SHARE", "Aplikasi belum aktif."); return }
    worker.execute {
      try {
        require(format == "pdf" || format == "png") { "Format struk tidak valid." }
        val lines = receiptLines(input)
        val root = File(context.cacheDir, "receipts").apply { mkdirs() }
        root.listFiles()?.filter { System.currentTimeMillis() - it.lastModified() > 24 * 60 * 60 * 1000 }?.forEach { it.deleteRecursively() }
        val files = ReceiptRenderer.files(File(root, UUID.randomUUID().toString()), lines, format)
        val uris = ArrayList(files.map { FileProvider.getUriForFile(context, context.packageName + ".receipts", it) })
        val intent = Intent(if (uris.size == 1) Intent.ACTION_SEND else Intent.ACTION_SEND_MULTIPLE).apply {
          type = if (format == "pdf") "application/pdf" else "image/png"
          if (uris.size == 1) putExtra(Intent.EXTRA_STREAM, uris[0]) else putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
          clipData = android.content.ClipData.newUri(context.contentResolver, "Struk", uris[0]).also { clip -> uris.drop(1).forEach { clip.addItem(android.content.ClipData.Item(it)) } }
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        activity.runOnUiThread { try { activity.startActivity(Intent.createChooser(intent, "Bagikan struk")); promise.resolve(null) } catch (_: Exception) { promise.reject("SHARE", "Tidak ada aplikasi untuk membagikan struk.") } }
      } catch (e: Exception) { promise.reject("SHARE", e.message ?: "Struk gagal dibuat.") }
    }
  }

  @ReactMethod
  fun pairedPrinters(promise: Promise) = async(promise) {
    Arguments.createArray().apply {
      adapter().bondedDevices.forEach { device -> pushMap(Arguments.createMap().apply { putString("name", device.name ?: "Printer Bluetooth"); putString("address", device.address) }) }
    }
  }

  @ReactMethod
  fun printReceipt(address: String, input: ReadableArray, promise: Promise) = async(promise) {
    val lines = receiptLines(input)
    sendToPrinter(address) { output -> ReceiptRenderer.print(output, lines) }
    null
  }

  @ReactMethod
  fun printProductBarcode(address: String, input: ReadableArray, bits: String, value: String, copies: Int, promise: Promise) = async(promise) {
    val lines = receiptLines(input)
    require(lines.size <= 16 && value.matches(Regex("[ -~]{1,100}")) && copies in 1..20) { "Data label tidak valid." }
    BarcodeLayout.moduleDots(bits)
    sendToPrinter(address, BarcodeLayout.timeoutSeconds(copies)) { output -> ProductBarcodeRenderer.print(output, lines, bits, value, copies) }
    null
  }

  private fun sendToPrinter(address: String, timeoutSeconds: Long = 20, write: (java.io.OutputStream) -> Unit) {
    val device = adapter().bondedDevices.firstOrNull { it.address == address } ?: error("Pasangkan printer di pengaturan Bluetooth Android terlebih dahulu.")
    val socket = device.createRfcommSocketToServiceRecord(UUID.fromString("00001101-0000-1000-8000-00805F9B34FB"))
    val timer = Executors.newSingleThreadScheduledExecutor()
    val lastProgress = AtomicLong(System.nanoTime())
    val timeout = timer.scheduleAtFixedRate({
      if (System.nanoTime() - lastProgress.get() >= TimeUnit.SECONDS.toNanos(timeoutSeconds)) {
        try { socket.close() } catch (_: Exception) {}
      }
    }, timeoutSeconds, 1, TimeUnit.SECONDS)
    try {
      socket.connect()
      lastProgress.set(System.nanoTime())
      val output = PrinterOutput(socket.outputStream, progress = { lastProgress.set(System.nanoTime()) })
      write(output)
      output.finish()
    } catch (_: Exception) { error("Gagal mengirim ke printer. Data tetap tersimpan. Periksa hasil cetak sebelum mengulang.") }
    finally { timeout.cancel(true); timer.shutdownNow(); try { socket.close() } catch (_: Exception) {} }
  }
}
