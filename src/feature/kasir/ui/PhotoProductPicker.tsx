import { useRef, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import Device from '../../../shared/adapters/PosDevice';
import { captureProductPhoto } from '../../../shared/adapters/camera';
import type { Store } from '../../../shared/data/store';
import { rupiah } from '../../../shared/domain/money';
import type { Product } from '../../../shared/domain/types';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { useTheme } from '../../../shared/ui/ThemeProvider';
import { showError } from '../../../shared/ui/showError';

type PhotoProductPickerProps = {
  store: Store;
  onChoose: (product: Product) => boolean;
  onManual: () => void;
  onClose: () => void;
};

export function PhotoProductPicker({
  store,
  onChoose,
  onManual,
  onClose,
}: PhotoProductPickerProps) {
  const { ui, colors } = useTheme();

  const [photo, setPhoto] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const lock = useRef(false);
  const catalog = store
    .products()
    .map((product) => ({ product, photo: store.setting(`productPhoto:${product.id}`) }))
    .filter((item) => item.photo);
  async function search(source: 'camera' | 'gallery') {
    if (lock.current) {
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      if (
        typeof Device.matchProductPhotos !== 'function' ||
        (source === 'gallery' && typeof Device.pickProductPhoto !== 'function')
      ) {
        throw new Error(
          'Pencocokan foto belum tersedia. Build dan pasang APK terbaru tanpa menghapus data.',
        );
      }
      const value = await (source === 'camera' ? captureProductPhoto() : Device.pickProductPhoto());
      if (!value) {
        return;
      }
      setPhoto(value);
      setResults([]);
      setSearched(false);
      const indices = await Device.matchProductPhotos(
        value,
        catalog.map((item) => item.photo),
      );
      setResults(
        indices
          .filter((index) => Number.isInteger(index) && index >= 0 && index < catalog.length)
          .map((index) => catalog[index].product),
      );
      setSearched(true);
    } catch (e) {
      showError(e);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <Sheet title="Cari dari foto kemasan" onClose={onClose} busy={busy}>
      <Page>
        <Card tone="lavender">
          <Text style={ui.heading}>Foto satu produk dari depan</Text>
          <Text style={ui.muted}>
            Dekatkan kemasan hingga memenuhi gambar. Gunakan sudut dan cahaya serupa foto katalog.
          </Text>
        </Card>
        {photo && (
          <Image
            accessibilityLabel="Foto kemasan yang dicari"
            source={{ uri: photo }}
            resizeMode="contain"
            style={{ height: 180, borderRadius: 16, backgroundColor: colors.paper }}
          />
        )}
        {catalog.length > 0 ? (
          <>
            <Button
              icon="camera"
              title={busy ? 'Memproses foto…' : photo ? 'Foto ulang' : 'Ambil foto kemasan'}
              disabled={busy}
              onPress={() => {
                void search('camera');
              }}
            />
            <Button
              title="Pilih foto dari galeri"
              variant="secondary"
              disabled={busy}
              onPress={() => {
                void search('gallery');
              }}
            />
          </>
        ) : (
          <Card>
            <Text style={ui.heading}>Belum ada foto produk</Text>
            <Text style={ui.muted}>
              Tambahkan foto pada menu tambah atau edit produk sebelum mencari melalui kemasan.
            </Text>
          </Card>
        )}
        {searched && (
          <>
            <Text style={ui.heading}>
              {results.length ? 'Kandidat paling mirip' : 'Belum ada kandidat'}
            </Text>
            <Text style={ui.muted}>
              Ini urutan kemiripan warna dan susunan gambar, bukan kepastian identitas produk.
              Periksa nama, varian, ukuran, dan harga sebelum memilih.
            </Text>
          </>
        )}
        {results.map((product) => (
          <Pressable
            key={product.id}
            accessibilityRole="button"
            accessibilityLabel={`Tambahkan ${product.name}, ${rupiah(product.price)} per ${product.unit}`}
            disabled={busy}
            onPress={() => {
              if (onChoose(product)) {
                onClose();
              }
            }}
            style={({ pressed }) => [ui.card, ui.row, pressed && ui.pressed]}
          >
            <Image
              accessibilityLabel={`Foto ${product.name}`}
              source={{ uri: store.setting(`productPhoto:${product.id}`) }}
              resizeMode="contain"
              style={{ width: 64, height: 70, borderRadius: 10 }}
            />
            <View style={[ui.fill, { gap: 4 }]}>
              <Text style={ui.productName}>{product.name}</Text>
              <Text style={ui.muted}>
                {product.category} · {product.unit}
              </Text>
              <Text style={ui.productPrice}>{rupiah(product.price)}</Text>
            </View>
          </Pressable>
        ))}
        <Button
          title="Cari produk secara manual"
          variant="secondary"
          disabled={busy}
          onPress={onManual}
        />
      </Page>
    </Sheet>
  );
}
