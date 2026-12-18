import { PermissionsAndroid, Platform } from 'react-native';
import Device from './PosDevice';
export async function printerPermission() {
  if (Platform.OS === 'android' && Number(Platform.Version) >= 31) {
    const permission = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      {
        title: 'Printer Bluetooth',
        message:
          'Izinkan akses printer yang sudah dipasangkan melalui pengaturan Bluetooth Android.',
        buttonPositive: 'Lanjutkan',
        buttonNegative: 'Batal',
      },
    );
    if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
      throw new Error('Izin Bluetooth belum diberikan. Transaksi tetap tersimpan.');
    }
  }
}
export async function pairedPrinters() {
  await printerPermission();
  return Device.pairedPrinters();
}
