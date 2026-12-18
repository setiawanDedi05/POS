import { DeferredSheet } from '../../../shared/ui/DeferredSheet';
import { useMemo, useRef, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import Device, { type PairedPrinter } from '../../../shared/adapters/PosDevice';
import { pairedPrinters, printerPermission } from '../../../shared/adapters/printer';
import type { Store } from '../../../shared/data/store';
import { rupiah } from '../../../shared/domain/money';
import type { Product } from '../../../shared/domain/types';
import { AppAlert as Alert } from '../../../shared/ui/AppAlert';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { Field } from '../../../shared/ui/Field';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { PrinterPicker } from '../../pengaturan/ui/PrinterPicker';
import { findBarcodeProduct } from '../domain/barcode';
import { productLabelBatch } from '../domain/productLabel';
import { Barcode } from './Barcode';
type ProductBarcodePrintProps = {
  store: Store;
  product?: Product;
  products?: Product[];
  onClose: () => void;
};

export function ProductBarcodePrint(props: ProductBarcodePrintProps) {
  return (
    <DeferredSheet title="Cetak barcode produk" onClose={props.onClose}>
      <ProductBarcodePrintContent {...props} />
    </DeferredSheet>
  );
}

function ProductBarcodePrintContent({
  store,
  product,
  products,
  onClose,
}: ProductBarcodePrintProps) {
  const { ui, colors } = useTheme();

  const catalog = useMemo(
    () => products ?? (product ? [] : store.products('', true)),
    [products, product, store],
  );
  const [copies, setCopies] = useState('1');
  const [address, setAddress] = useState(store.setting('printerAddress'));
  const [printerName, setPrinterName] = useState(store.setting('printerName'));
  const [printers, setPrinters] = useState<PairedPrinter[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const pending = useRef(false);
  let labels: ReturnType<typeof productLabelBatch> = [];
  let error = '';
  try {
    const entries = product
      ? [{ product, copies }]
      : catalog
          .filter((p) => selected[p.id] !== undefined)
          .map((p) => ({ product: p, copies: selected[p.id]! }));
    labels = productLabelBatch(entries);
    for (const label of labels) {
      const owner = findBarcodeProduct(store.productsForBarcode(label.value), label.value);
      if (owner?.id !== label.product.id) {
        throw new Error('Barcode produk berubah. Tutup lalu pilih ulang produk.');
      }
    }
  } catch (e) {
    error = (e as Error).message;
  }
  const total = labels.reduce((sum, label) => sum + label.copies, 0);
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
      setMessage(
        'Periksa label yang sudah keluar sebelum mencoba cetak ulang. Data produk dan transaksi tidak berubah.',
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function choose() {
    await run(async () => setPrinters(await pairedPrinters()));
  }
  function select(printer: PairedPrinter) {
    try {
      store.db.withTransactionSync(() => {
        store.setSetting('printerAddress', printer.address);
        store.setSetting('printerName', printer.name);
      });
      setAddress(printer.address);
      setPrinterName(printer.name);
      setPrinters(null);
    } catch (e) {
      showError(e);
    }
  }
  async function print() {
    if (error || !labels.length || !address) {
      return;
    }
    await run(async () => {
      await printerPermission();
      let sent = 0;
      for (const label of labels) {
        try {
          await Device.printProductBarcode(
            address,
            label.lines,
            label.bits,
            label.value,
            label.copies,
          );
          sent += label.copies;
        } catch {
          throw new Error(
            `${sent} label dari produk sebelumnya sudah dikirim. Pengiriman berhenti pada ${label.product.name}. Produk ini mungkin tercetak sebagian. Periksa kertas sebelum mengulang.`,
          );
        }
      }
      setMessage(
        `${sent} label berhasil dikirim ke printer. Periksa hasil cetak dan uji scan barcode.`,
      );
    });
  }
  function confirm() {
    if (error || !labels.length) {
      return;
    }
    Alert.alert(
      'Cetak barcode produk?',
      `${labels.length} produk, ${total} label\nPrinter: ${printerName || address}`,
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Cetak', onPress: print },
      ],
    );
  }
  return (
    <Sheet title="Cetak barcode produk" busy={busy} onClose={onClose}>
      <Page>
        {product ? (
          <>
            <Card>
              <Text style={ui.heading}>{product.name}</Text>
              <Text style={ui.price}>
                {rupiah(product.price)} / {product.unit}
              </Text>
              <Barcode value={product.barcode || product.code} />
            </Card>
            <Field
              label="Jumlah label"
              icon="printer"
              value={copies}
              onChangeText={(value) => {
                setCopies(value);
                setMessage('');
              }}
              keyboardType="number-pad"
              maxLength={3}
              editable={!busy}
            />
          </>
        ) : (
          <>
            <Field
              label="Cari produk untuk cetak"
              value={search}
              onChangeText={setSearch}
              editable={!busy}
            />
            {catalog
              .filter((p) => `${p.name} ${p.code}`.toLowerCase().includes(search.toLowerCase()))
              .map((p) => (
                <Card key={p.id}>
                  <View style={ui.between}>
                    <Text style={[ui.heading, ui.fill]}>{p.name}</Text>
                    <Switch
                      trackColor={{ false: colors.border, true: colors.primary }}
                      thumbColor={colors.white}
                      accessibilityLabel={`Pilih barcode ${p.name}`}
                      value={selected[p.id] !== undefined}
                      disabled={busy}
                      onValueChange={(enabled) => {
                        setMessage('');
                        setSelected((previous) => {
                          const next = { ...previous };
                          if (enabled) {
                            next[p.id] = '1';
                          } else {
                            delete next[p.id];
                          }
                          return next;
                        });
                      }}
                    />
                  </View>
                  <Text style={ui.muted}>
                    {p.code} · {rupiah(p.price)} / {p.unit}
                    {p.active ? '' : ' · Nonaktif'}
                  </Text>
                  {selected[p.id] !== undefined && (
                    <>
                      <Barcode value={p.barcode || p.code} />
                      <Field
                        label={`Jumlah label ${p.name}`}
                        icon="printer"
                        value={selected[p.id]}
                        onChangeText={(value) => {
                          setSelected((previous) => ({ ...previous, [p.id]: value }));
                          setMessage('');
                        }}
                        keyboardType="number-pad"
                        maxLength={3}
                        editable={!busy}
                      />
                    </>
                  )}
                </Card>
              ))}
            <Text style={ui.notice}>
              {labels.length} produk dipilih · {total} label. Maksimal 100 label per pengiriman.
            </Text>
          </>
        )}
        <Text style={ui.muted}>
          1–20 label per produk. Gunakan kertas thermal 58 mm (384 dot), Bluetooth Classic ESC/POS.
        </Text>
        {!!error && <Text style={ui.error}>{error}</Text>}
        <Text style={ui.muted}>Printer: {printerName || 'Belum dipilih'}</Text>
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
          title={busy ? 'Mengirim label…' : address ? 'Cetak barcode' : 'Pilih printer untuk cetak'}
          disabled={busy || !!error}
          onPress={address ? confirm : choose}
        />
        {!!message && (
          <Text accessibilityLiveRegion="polite" style={ui.notice}>
            {message}
          </Text>
        )}
      </Page>
      {printers !== null && (
        <PrinterPicker
          printers={printers}
          address={address}
          busy={busy}
          onChoose={select}
          onRefresh={choose}
          onClose={() => setPrinters(null)}
        />
      )}
    </Sheet>
  );
}
