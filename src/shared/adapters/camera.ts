import { PermissionsAndroid } from 'react-native';
import Device from './PosDevice';
export async function scanProductBarcode() {
  const permission = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
    title: 'Kamera untuk barcode',
    message: 'Izinkan kamera untuk memilih produk melalui barcode.',
    buttonPositive: 'Lanjutkan',
    buttonNegative: 'Batal',
  });
  if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
    throw new Error(
      'Izin kamera belum diberikan. Cari produk secara manual atau aktifkan izin di pengaturan aplikasi.',
    );
  }
  if (typeof Device.scanBarcode !== 'function') {
    throw new Error(
      'Dukungan kamera belum dimuat. Tutup aplikasi lalu jalankan versi APK terbaru.',
    );
  }
  const value = await Device.scanBarcode();
  if (value && value.length > 100) {
    throw new Error('Barcode terlalu panjang. Maksimal 100 karakter.');
  }
  return value;
}

export async function captureProductPhoto() {
  if (typeof Device.captureProductPhoto !== 'function') {
    throw new Error(
      'Kamera foto belum tersedia. Build dan pasang APK terbaru tanpa menghapus data.',
    );
  }
  const permission = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
    title: 'Kamera foto produk',
    message: 'Izinkan kamera untuk memotret kemasan produk.',
    buttonPositive: 'Lanjutkan',
    buttonNegative: 'Batal',
  });
  if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
    throw new Error('Izin kamera belum diberikan. Aktifkan izin kamera di pengaturan aplikasi.');
  }
  return Device.captureProductPhoto();
}

export async function scanProductPackaging(photos: string[], primary: string) {
  if (typeof Device.scanPackaging !== 'function') {
    throw new Error(
      'Pemindai kemasan otomatis belum tersedia. Build dan pasang APK terbaru tanpa menghapus data.',
    );
  }
  if (!photos.length) {
    throw new Error('Tambahkan foto produk ke katalog sebelum memindai kemasan.');
  }
  const permission = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
    title: 'Kamera untuk scan kemasan',
    message: 'Izinkan kamera untuk mencari produk dari kemasan secara otomatis.',
    buttonPositive: 'Lanjutkan',
    buttonNegative: 'Batal',
  });
  if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
    throw new Error(
      'Izin kamera belum diberikan. Cari produk secara manual atau aktifkan izin kamera.',
    );
  }
  return Device.scanPackaging(photos, primary);
}
