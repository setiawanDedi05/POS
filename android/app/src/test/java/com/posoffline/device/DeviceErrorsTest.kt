package com.posoffline.device

import org.junit.Assert.*
import org.junit.Test

class DeviceErrorsTest {
  @Test fun storagePermissionAndEncodingErrorsAreReadable() {
    assertEquals("Penyimpanan gagal. Periksa ruang perangkat atau pilih lokasi lain.", DeviceErrors.message(java.io.IOException("ENOSPC")))
    assertEquals("Izin akses perangkat atau file belum diberikan.", DeviceErrors.message(SecurityException("denied")))
    assertEquals("File harus menggunakan format UTF-8.", DeviceErrors.message(java.nio.charset.MalformedInputException(1)))
  }
  @Test fun businessValidationMessagesArePreserved() {
    assertEquals("Backup tidak valid.", DeviceErrors.message(IllegalArgumentException("Backup tidak valid.")))
    assertEquals("Operasi perangkat gagal.", DeviceErrors.message(Exception()))
  }
}
