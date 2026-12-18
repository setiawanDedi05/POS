import { AppAlert as Alert } from './AppAlert';

export function showError(error: unknown) {
  const message = error instanceof Error ? error.message : 'Terjadi kesalahan. Coba lagi.';
  if (/UNIQUE constraint failed: products.code/.test(message)) {
    Alert.alert('Kode sudah digunakan', 'Gunakan kode produk yang berbeda.');
  } else if (/UNIQUE constraint failed: products.barcode/.test(message)) {
    Alert.alert('Barcode sudah digunakan', 'Barcode harus menunjuk satu produk saja.');
  } else if (/SQLITE|constraint|database|disk|readonly/i.test(message)) {
    Alert.alert(
      'Data belum tersimpan',
      'Penyimpanan gagal. Periksa ruang perangkat lalu coba lagi; data lama tetap dipertahankan.',
    );
  } else {
    Alert.alert('Belum berhasil', message);
  }
}
