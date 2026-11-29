import {PermissionsAndroid} from 'react-native';
import Device from './PosDevice';
export async function scanProductBarcode() {
  const permission=await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA,{
    title:'Kamera untuk barcode',message:'Izinkan kamera untuk memilih produk melalui barcode.',buttonPositive:'Lanjutkan',buttonNegative:'Batal',
  });
  if(permission!==PermissionsAndroid.RESULTS.GRANTED) throw new Error('Izin kamera belum diberikan. Cari produk secara manual atau aktifkan izin di pengaturan aplikasi.');
  if(typeof Device.scanBarcode!=='function') throw new Error('Dukungan kamera belum dimuat. Tutup aplikasi lalu jalankan versi APK terbaru.');
  const value=await Device.scanBarcode();
  if(value && value.length>100) throw new Error('Barcode terlalu panjang. Maksimal 100 karakter.');
  return value;
}
