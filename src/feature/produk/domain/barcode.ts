import JsBarcode from 'jsbarcode';
import type { Product } from '../../../shared/domain/types';
export function barcodeBits(value: string) {
  if (!/^[\x20-\x7e]{1,100}$/.test(value)) {
    throw new Error('Barcode visual memerlukan 1–100 karakter Latin/angka yang dapat dicetak.');
  }
  const output: { encodings?: { data: string }[] } = {};
  JsBarcode(output, value, { format: 'CODE128', displayValue: false, margin: 0 });
  const bits = output.encodings?.map((part) => part.data).join('');
  if (!bits || !/^[01]+$/.test(bits)) {
    throw new Error('Barcode tidak dapat dibuat.');
  }
  return bits;
}

export function barcodeModuleDots(bits: string) {
  if (!/^[01]+$/.test(bits)) {
    throw new Error('Data barcode tidak valid.');
  }
  const dots = Math.min(4, Math.floor(384 / (bits.length + 20)));
  if (dots < 2) {
    throw new Error(
      'Barcode terlalu panjang untuk dicetak jelas pada thermal 58 mm. Gunakan barcode yang lebih pendek.',
    );
  }
  return dots;
}

export function findBarcodeProduct(products: Product[], value: string): Product | undefined {
  const matches = products.filter((product) => (product.barcode || product.code) === value);
  if (matches.length > 1) {
    throw new Error(
      'Barcode mengarah ke lebih dari satu produk. Perbaiki barcode di katalog sebelum scan atau cetak.',
    );
  }
  return matches[0];
}
