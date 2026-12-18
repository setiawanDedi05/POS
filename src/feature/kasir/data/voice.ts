import { NativeEventEmitter, NativeModules, PermissionsAndroid } from 'react-native';
import Device from '../../../shared/adapters/PosDevice';
import { runVoiceSession } from './voiceSession';

export async function listenVoiceOrder(onPartial?: (text: string) => void): Promise<string[]> {
  const permission = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
    title: 'Mikrofon untuk suara',
    message: 'Izinkan mikrofon untuk mencatat produk dengan suara di kasir.',
    buttonPositive: 'Lanjutkan',
    buttonNegative: 'Batal',
  });
  if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
    throw new Error(
      'Izin mikrofon belum diberikan. Aktifkan izin di pengaturan atau ketik produk secara manual.',
    );
  }
  if (typeof Device.listenSpeech !== 'function') {
    throw new Error('Dukungan suara belum dimuat. Tutup aplikasi lalu jalankan versi APK terbaru.');
  }
  const emitter =
    onPartial && NativeModules.PosDevice ? new NativeEventEmitter(NativeModules.PosDevice) : null;
  const sub = emitter
    ? emitter.addListener('posVoicePartial', (text: unknown) => {
        if (typeof text === 'string') {
          onPartial?.(text);
        }
      })
    : null;
  try {
    return await runVoiceSession(() => Device.listenSpeech(), cancelVoiceOrder);
  } finally {
    sub?.remove();
  }
}

export async function stopVoiceOrder() {
  if (typeof Device.stopSpeech === 'function') {
    await Device.stopSpeech();
  }
}

export async function cancelVoiceOrder() {
  if (typeof Device.cancelSpeech === 'function') {
    await Device.cancelSpeech();
  }
}

export async function openVoiceSettings() {
  if (typeof Device.openVoiceSettings !== 'function') {
    throw new Error(
      'Pengaturan suara belum dimuat. Tutup aplikasi lalu jalankan versi APK terbaru.',
    );
  }
  await Device.openVoiceSettings();
}
