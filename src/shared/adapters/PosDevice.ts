import { NativeModules } from 'react-native';
export type PairedPrinter = { name: string; address: string };
export interface DeviceAPI {
  hasPin(): Promise<boolean>;
  setPin(pin: string): Promise<void>;
  verifyPin(pin: string): Promise<boolean>;
  encryptBackup(text: string, password: string): Promise<string>;
  decryptBackup(text: string, password: string): Promise<string>;
  pairedPrinters(): Promise<PairedPrinter[]>;
  printProductBarcode(
    address: string,
    lines: string[],
    bits: string,
    value: string,
    copies: number,
  ): Promise<void>;
  printReceipt(address: string, lines: string[]): Promise<void>;
  shareReceipt(lines: string[], format: 'pdf' | 'png'): Promise<void>;
  newId(): string;
  captureProductPhoto(): Promise<string | null>;
  matchProductPhotos(photo: string, candidates: string[]): Promise<number[]>;
  pickProductPhoto(): Promise<string | null>;
  pickTextFile(maxBytes: number): Promise<string | null>;
  saveTextFile(name: string, mime: string, text: string): Promise<boolean>;
  scanBarcode(): Promise<string | null>;
  scanPackaging(photos: string[], primary: string): Promise<number[] | null>;
  listenSpeech(): Promise<string[]>;
  stopSpeech(): Promise<void>;
  cancelSpeech(): Promise<void>;
  openVoiceSettings(): Promise<void>;
}
const Device = NativeModules.PosDevice as DeviceAPI;
export default Device;
