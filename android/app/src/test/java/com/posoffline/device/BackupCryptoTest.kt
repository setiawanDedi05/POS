package com.posoffline.device

import org.junit.Assert.*
import org.junit.Test

class BackupCryptoTest {
  @Test fun roundTripUsesFreshSaltAndNonce() {
    val source = "{\"toko\":\"Kedai ☕\",\"piutang\":60000}"
    val first = BackupCrypto.encrypt(source, "backup-rahasia")
    val second = BackupCrypto.encrypt(source, "backup-rahasia")
    assertEquals(source, BackupCrypto.decrypt(first, "backup-rahasia"))
    assertFalse(first.salt.contentEquals(second.salt))
    assertFalse(first.nonce.contentEquals(second.nonce))
    assertFalse(first.cipher.contentEquals(second.cipher))
  }
  @Test fun wrongPasswordFailsAuthentication() {
    val data = BackupCrypto.encrypt("data", "backup-rahasia")
    assertThrows(Exception::class.java) { BackupCrypto.decrypt(data, "kata-sandi-salah") }
  }
  @Test fun modifiedCiphertextFailsAuthentication() {
    val data = BackupCrypto.encrypt("data", "backup-rahasia")
    data.cipher[0] = (data.cipher[0].toInt() xor 1).toByte()
    assertThrows(Exception::class.java) { BackupCrypto.decrypt(data, "backup-rahasia") }
  }
  @Test fun rejectsWeakPasswordsAndMalformedEnvelope() {
    assertThrows(IllegalArgumentException::class.java) { BackupCrypto.encrypt("data", "pendek") }
    assertThrows(IllegalArgumentException::class.java) {
      BackupCrypto.decrypt(BackupCrypto.Encrypted(ByteArray(1), ByteArray(12), ByteArray(16)), "backup-rahasia")
    }
  }
}
