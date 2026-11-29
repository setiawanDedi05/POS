package com.posoffline.device

import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

object BackupCrypto {
  const val ITERATIONS = 600000
  const val MAX_BYTES = 16 * 1024 * 1024
  private val aad = "POS-BACKUP:1:PBKDF2-SHA256:AES-256-GCM".toByteArray(Charsets.UTF_8)
  data class Encrypted(val salt: ByteArray, val nonce: ByteArray, val cipher: ByteArray)
  private fun key(password: String, salt: ByteArray): ByteArray {
    require(password.length in 8..128) { "Kata sandi backup harus 8–128 karakter." }
    val spec = PBEKeySpec(password.toCharArray(), salt, ITERATIONS, 256)
    return try { SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded } finally { spec.clearPassword() }
  }
  fun encrypt(text: String, password: String): Encrypted {
    val bytes = text.toByteArray(Charsets.UTF_8)
    require(bytes.size <= MAX_BYTES) { "Backup maksimal 16 MB." }
    val salt = ByteArray(16).also { SecureRandom().nextBytes(it) }
    val nonce = ByteArray(12).also { SecureRandom().nextBytes(it) }
    val derived = key(password, salt)
    return try {
      val cipher = Cipher.getInstance("AES/GCM/NoPadding")
      cipher.init(Cipher.ENCRYPT_MODE, SecretKeySpec(derived, "AES"), GCMParameterSpec(128, nonce)); cipher.updateAAD(aad)
      Encrypted(salt, nonce, cipher.doFinal(bytes))
    } finally { derived.fill(0); bytes.fill(0) }
  }
  fun decrypt(data: Encrypted, password: String): String {
    require(data.salt.size == 16 && data.nonce.size == 12 && data.cipher.size in 16..MAX_BYTES + 16) { "Format backup tidak valid." }
    val derived = key(password, data.salt)
    return try {
      val cipher = Cipher.getInstance("AES/GCM/NoPadding")
      cipher.init(Cipher.DECRYPT_MODE, SecretKeySpec(derived, "AES"), GCMParameterSpec(128, data.nonce)); cipher.updateAAD(aad)
      val bytes = cipher.doFinal(data.cipher)
      try { bytes.toString(Charsets.UTF_8) } finally { bytes.fill(0) }
    } finally { derived.fill(0) }
  }
}
