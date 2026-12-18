import { rupiah } from '../../../shared/domain/money';
import type { Product } from '../../../shared/domain/types';
import { wrapReceipt } from '../../riwayat/domain/receipt';
import { barcodeBits, barcodeModuleDots } from './barcode';
export function productLabel(product: Product, copiesText: string) {
  const copies = Number(copiesText);
  if (!/^\d+$/.test(copiesText) || !Number.isSafeInteger(copies) || copies < 1 || copies > 20) {
    throw new Error('Jumlah label harus bilangan bulat 1–20.');
  }
  const value = product.barcode || product.code;
  const bits = barcodeBits(value);
  const moduleDots = barcodeModuleDots(bits);
  const lines = [
    ...wrapReceipt(product.name),
    ...wrapReceipt(`${rupiah(product.price)} / ${product.unit}`),
  ];
  if (lines.length > 16) {
    throw new Error('Nama atau satuan terlalu panjang untuk label.');
  }
  return { value, bits, moduleDots, copies, lines };
}

export function productLabelBatch(entries: { product: Product; copies: string }[]) {
  if (!entries.length) {
    throw new Error('Pilih minimal satu produk.');
  }
  const ids = new Set<string>();
  const labels = entries.map(({ product, copies }) => {
    if (ids.has(product.id)) {
      throw new Error('Produk dipilih lebih dari sekali.');
    }
    ids.add(product.id);
    return { ...productLabel(product, copies), product };
  });
  if (labels.reduce((sum, label) => sum + label.copies, 0) > 100) {
    throw new Error('Maksimal 100 label per pengiriman.');
  }
  return labels;
}
