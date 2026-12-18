import { useRef, useState } from 'react';
import { Text } from 'react-native';
import Device from '../../../shared/adapters/PosDevice';
import { scanProductPackaging } from '../../../shared/adapters/camera';
import { rupiah } from '../../../shared/domain/money';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { useTheme } from '../../../shared/ui/ThemeProvider';
import { showError } from '../../../shared/ui/showError';
import { productOcrLines, productOcrPrice } from '../domain/productOcr';

type ProductOcrProps = {
  onName: (name: string) => void;
  onPrice: (price: string) => void;
  onClose: () => void;
};

export function ProductOcr({ onName, onPrice, onClose }: ProductOcrProps) {
  const { colors, ui } = useTheme();
  const [busy, setBusy] = useState(false);
  const [lines, setLines] = useState<string[] | null>(null);
  const [selectedName, setSelectedName] = useState('');
  const [selectedPrice, setSelectedPrice] = useState('');
  const lock = useRef(false);

  async function scan(source: 'camera' | 'gallery') {
    if (lock.current) {
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      const readings =
        source === 'camera'
          ? await scanProductPackaging(colors.primary, true)
          : await Device.pickPackagingText().then((text) => (text === null ? null : [text]));
      if (readings !== null) {
        setLines(productOcrLines(readings));
        setSelectedName('');
        setSelectedPrice('');
      }
    } catch (error) {
      showError(error);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <Sheet title="Tambah dari scan OCR" onClose={onClose} busy={busy}>
      <Page>
        <Text style={ui.muted}>
          Scan satu kemasan atau label harga. Pilih teks untuk nama dan harga jual. OCR dapat salah;
          periksa hasil di form sebelum menyimpan. Data dibaca offline.
        </Text>
        <Button
          title="Scan kamera"
          icon="camera"
          disabled={busy}
          loading={busy}
          onPress={() => {
            void scan('camera');
          }}
        />
        <Button
          title="Pilih foto dari galeri"
          variant="secondary"
          disabled={busy}
          onPress={() => {
            void scan('gallery');
          }}
        />
        {lines?.length === 0 && (
          <Text style={ui.muted}>Teks belum terbaca. Coba foto yang lebih jelas.</Text>
        )}
        {lines?.map((line) => {
          const price = productOcrPrice(line);
          return (
            <Card key={line}>
              <Text style={ui.text}>{line}</Text>
              <Button
                title="Pilih sebagai nama"
                variant="secondary"
                disabled={busy}
                onPress={() => setSelectedName(line)}
              />
              {price !== null && (
                <Button
                  title={`Pilih harga ${rupiah(Number(price))}`}
                  variant="secondary"
                  disabled={busy}
                  onPress={() => setSelectedPrice(price)}
                />
              )}
            </Card>
          );
        })}
        <Text style={ui.text}>Nama: {selectedName || 'Belum dipilih'}</Text>
        <Text style={ui.text}>
          Harga: {selectedPrice ? rupiah(Number(selectedPrice)) : 'Belum dipilih'}
        </Text>
        <Button
          title="Gunakan di form"
          disabled={busy || (!selectedName && !selectedPrice)}
          onPress={() => {
            if (selectedName) {
              onName(selectedName);
            }
            if (selectedPrice) {
              onPrice(selectedPrice);
            }
            onClose();
          }}
        />
      </Page>
    </Sheet>
  );
}
