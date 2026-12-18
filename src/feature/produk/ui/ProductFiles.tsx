import { useRef, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import Device from '../../../shared/adapters/PosDevice';
import type { Store } from '../../../shared/data/store';
import { localDay, rupiah } from '../../../shared/domain/money';
import { AppAlert as Alert } from '../../../shared/ui/AppAlert';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { Sheet } from '../../../shared/ui/Sheet';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import {
  importProducts,
  MAX_PRODUCT_CSV_BYTES,
  previewProducts,
  productCsv,
  templateCsv,
  type ProductPreview,
} from '../data/productCsv';
type ProductFilesProps = { store: Store; onChanged: () => void };

export function ProductFiles({ store, onChanged }: ProductFilesProps) {
  const { ui } = useTheme();

  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ text: string; result: ProductPreview }>();
  const [message, setMessage] = useState('');
  const pending = useRef(false);
  async function save(template: boolean) {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      const saved = await Device.saveTextFile(
        template ? 'template-produk.csv' : `produk-${localDay()}.csv`,
        'text/csv',
        template ? templateCsv() : productCsv(store.products('', true)),
      );
      setMessage(saved ? 'CSV berhasil disimpan.' : 'Penyimpanan dibatalkan.');
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  }
  async function pick() {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      const text = await Device.pickTextFile(MAX_PRODUCT_CSV_BYTES);
      if (text !== null) {
        setPreview({ text, result: previewProducts(text, store.products('', true)) });
      }
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  }
  function commit() {
    if (!preview || pending.current) {
      return;
    }
    pending.current = true;
    try {
      importProducts(store, preview.text);
      onChanged();
      setPreview(undefined);
      setMessage('Import produk berhasil.');
    } catch (e) {
      showError(e);
    } finally {
      pending.current = false;
    }
  }
  return (
    <View style={{ gap: 8 }}>
      <Button
        icon="upload"
        title="Import produk CSV"
        variant="secondary"
        disabled={busy}
        onPress={pick}
      />
      <View style={{ gap: 8 }}>
        <Button
          icon="download"
          title="Export produk"
          variant="secondary"
          disabled={busy}
          onPress={() => save(false)}
        />
        <Button
          icon="file"
          title="Template CSV"
          variant="secondary"
          disabled={busy}
          onPress={() => save(true)}
        />
      </View>
      <Text style={ui.muted}>
        CSV produk hanya berisi kode, nama, kategori, barcode, satuan, dan harga. Kolom foto pada
        CSV lama diabaikan dan tidak disimpan. File import maksimal 32 MB.
      </Text>
      {!!message && <Text style={ui.muted}>{message}</Text>}
      {preview && (
        <Sheet title="Pratinjau import produk" onClose={() => setPreview(undefined)}>
          <FlatList
            data={preview.result.products}
            keyExtractor={(_, i) => String(i)}
            contentContainerStyle={ui.page}
            ListHeaderComponent={
              <View style={{ gap: 12 }}>
                <Text style={ui.heading}>
                  {preview.result.added} baru · {preview.result.updated} diperbarui
                </Text>
                <Text style={ui.muted}>
                  Kode produk menjadi identitas pembaruan. Barcode kosong mengikuti kode. Harga
                  harus angka Rupiah bulat tanpa pemisah. Produk nonaktif yang diperbarui tetap
                  nonaktif. Kolom foto pada CSV lama diabaikan. Tidak ada perubahan sampai import
                  dikonfirmasi.
                </Text>
                {preview.result.errors.map((error, i) => (
                  <Text key={i} style={ui.muted}>
                    {error}
                  </Text>
                ))}
                <Button
                  icon="check"
                  title="Simpan import"
                  disabled={!!preview.result.errors.length || !preview.result.products.length}
                  onPress={() =>
                    Alert.alert(
                      'Import produk?',
                      `${preview.result.added} produk ditambah dan ${preview.result.updated} produk diperbarui. Seluruh file divalidasi ulang sebelum disimpan.`,
                      [
                        { text: 'Batal', style: 'cancel' },
                        { text: 'Import', onPress: commit },
                      ],
                    )
                  }
                />
              </View>
            }
            renderItem={({ item }) => (
              <Card>
                <Text style={ui.heading}>{item.name}</Text>
                <Text style={ui.muted}>
                  {item.code} · {item.category} · {item.unit}
                </Text>
                <Text style={ui.price}>{rupiah(item.price)}</Text>
              </Card>
            )}
          />
        </Sheet>
      )}
    </View>
  );
}
