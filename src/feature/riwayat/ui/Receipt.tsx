import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Device, { type PairedPrinter } from '../../../shared/adapters/PosDevice';
import { pairedPrinters, printerPermission } from '../../../shared/adapters/printer';
import type { Store } from '../../../shared/data/store';
import { AppAlert as Alert } from '../../../shared/ui/AppAlert';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { PrinterPicker } from '../../pengaturan/ui/PrinterPicker';
import { receiptLines } from '../domain/receipt';
type ReceiptProps = { store: Store; id: string; original?: boolean };

export function Receipt({ store, id, original = false }: ReceiptProps) {
  const { ui } = useTheme();

  const [open, setOpen] = useState(false);
  const [printers, setPrinters] = useState<PairedPrinter[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState(false);
  const [message, setMessage] = useState('');
  const pending = useRef(false);
  const [address, setAddress] = useState(store.setting('printerAddress'));
  const [printerName, setPrinterName] = useState(store.setting('printerName'));
  const sale = store.sale(id);
  const copy = !original || issued;
  const lines = receiptLines(
    sale,
    store.items(id),
    {
      name: store.setting('storeName') || 'Toko',
      address: store.setting('storeAddress'),
      phone: store.setting('storePhone'),
      footer: store.setting('receiptFooter'),
    },
    copy,
  );
  async function run(task: () => Promise<void>) {
    if (pending.current) {
      return;
    }
    pending.current = true;
    setBusy(true);
    setMessage('');
    try {
      await task();
    } catch (e) {
      showError(e);
      setMessage('Transaksi tetap tersimpan. Periksa hasil fisik sebelum mencoba cetak ulang.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function choose() {
    await run(async () => setPrinters(await pairedPrinters()));
  }
  async function print() {
    if (!address) {
      await choose();
      return;
    }
    await run(async () => {
      await printerPermission();
      await Device.printReceipt(address, lines);
      setIssued(true);
      setMessage('Struk berhasil dikirim ke printer. Periksa hasil cetak fisik.');
    });
  }
  function confirmPrint() {
    Alert.alert(
      copy ? 'Cetak salinan struk?' : 'Cetak struk?',
      `${printerName || address}\nThermal 58 mm, Bluetooth Classic ESC/POS. Periksa kertas dan printer sebelum melanjutkan.`,
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Cetak', onPress: print },
      ],
    );
  }
  async function share(format: 'pdf' | 'png') {
    await run(async () => {
      await Device.shareReceipt(lines, format);
      setIssued(true);
      setMessage('Pemilih aplikasi berbagi telah dibuka.');
    });
  }
  return (
    <>
      <Button
        icon="printer"
        title="Struk / cetak ulang"
        variant="secondary"
        onPress={() => setOpen(true)}
      />
      {open && (
        <Sheet
          title={copy ? 'Salinan struk' : 'Struk transaksi'}
          busy={busy}
          onClose={() => setOpen(false)}
        >
          <Page>
            <Card>
              {lines.map((line, index) => (
                <Text key={index} style={{ fontFamily: 'monospace', fontSize: 14, color: '#000' }}>
                  {line || ' '}
                </Text>
              ))}
            </Card>
            <Text style={ui.muted}>
              Printer: {printerName || 'Belum dipilih'}. Target awal 58 mm Bluetooth Classic ESC/POS
              (384 dot); kecocokan model harus diuji pada printer fisik.
            </Text>
            <Button
              icon="printer"
              title="Pilih / ganti printer"
              variant="secondary"
              disabled={busy}
              onPress={choose}
            />
            <Button
              icon="printer"
              loading={busy}
              title={busy ? 'Memproses…' : address ? 'Cetak struk' : 'Pilih printer untuk cetak'}
              disabled={busy}
              onPress={address ? confirmPrint : choose}
            />
            <View style={{ gap: 8 }}>
              <Button
                icon="share"
                title="Bagikan PDF"
                variant="secondary"
                disabled={busy}
                onPress={() => share('pdf')}
              />
              <Button
                icon="share"
                title="Bagikan gambar"
                variant="secondary"
                disabled={busy}
                onPress={() => share('png')}
              />
            </View>
            {!!message && (
              <Text accessibilityLiveRegion="polite" style={ui.notice}>
                {message}
              </Text>
            )}
            <Text style={ui.muted}>
              Kegagalan cetak tidak mengubah transaksi. Cetak ulang tetap tersedia dari Riwayat.
              Transfer/QRIS dan pengembalian uang dilakukan secara manual.
            </Text>
          </Page>
          {printers !== null && (
            <PrinterPicker
              printers={printers}
              address={address}
              busy={busy}
              onClose={() => setPrinters(null)}
              onRefresh={choose}
              onChoose={(item) => {
                try {
                  store.db.withTransactionSync(() => {
                    store.setSetting('printerAddress', item.address);
                    store.setSetting('printerName', item.name);
                  });
                  setAddress(item.address);
                  setPrinterName(item.name);
                  setPrinters(null);
                } catch (e) {
                  showError(e);
                }
              }}
            />
          )}
        </Sheet>
      )}
    </>
  );
}
