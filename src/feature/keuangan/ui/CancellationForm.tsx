import { useRef, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { rupiah } from '../../../shared/domain/money';
import type { Method } from '../../../shared/domain/types';
import { AppAlert as Alert } from '../../../shared/ui/AppAlert';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { Field } from '../../../shared/ui/Field';
import { MoneyLine } from '../../../shared/ui/MoneyLine';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { PaymentMethods } from './PaymentMethods';

type CancellationFormProps = {
  store: Store;
  id: string;
  kind: 'sale' | 'payment';
  onChanged: () => void;
  onClose: () => void;
};

export function CancellationForm({ store, id, kind, onChanged, onClose }: CancellationFormProps) {
  const { ui, colors } = useTheme();

  const sale = kind === 'sale' ? store.sale(id) : null;
  const payment = kind === 'payment' ? store.payment(id) : null;
  const preview = sale
    ? store.saleCancellationPreview(id)
    : { refund: payment?.remaining ?? 0, debt: payment?.remaining ?? 0 };
  const [reason, setReason] = useState('');
  const [method, setMethod] = useState<Method>(sale?.method ?? payment?.method ?? 'Tunai');
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitted = useRef(false);
  const already = !!(sale?.cancelled_at || payment?.cancelled_at);
  const canSave = !!reason.trim() && !already && !busy && (preview.refund === 0 || confirmed);
  function save() {
    if (submitted.current || !canSave) {
      return;
    }
    submitted.current = true;
    setBusy(true);
    try {
      if (kind === 'sale') {
        store.cancelSale(id, reason, method, preview);
      } else {
        store.cancelPayment(id, reason, method, preview.refund);
      }
    } catch (e) {
      submitted.current = false;
      setBusy(false);
      setConfirmed(false);
      showError(e);
      return;
    }
    onChanged();
    onClose();
  }
  return (
    <Sheet
      title={sale ? 'Batalkan transaksi' : 'Batalkan pembayaran'}
      onClose={onClose}
      busy={busy}
    >
      <Page>
        <Card tone="peach">
          <Text style={ui.heading}>
            {sale?.customer_name ?? (payment ? 'Pembayaran kasbon' : 'Pelanggan umum')}
          </Text>
          <Text selectable style={ui.muted}>
            {sale?.number ?? id}
          </Text>
          {payment && (
            <>
              <MoneyLine label="Pembayaran awal" value={payment.amount} />
              <MoneyLine label="Sudah dikembalikan" value={payment.amount - payment.remaining} />
            </>
          )}
          <MoneyLine label="Uang yang perlu dikembalikan" value={preview.refund} strong />
          <MoneyLine
            label={sale ? 'Sisa kasbon yang dihapus' : 'Kasbon dibuka kembali'}
            value={preview.debt}
          />
        </Card>
        <Text style={ui.muted}>
          {sale
            ? 'Seluruh transaksi akan dibatalkan. Riwayat awal tetap disimpan.'
            : 'Hanya bagian pembayaran yang masih berlaku yang dibalik. Bagian yang sudah dikembalikan tidak dihitung lagi.'}
        </Text>
        <Field
          icon="edit"
          label="Alasan pembatalan"
          value={reason}
          onChangeText={setReason}
          editable={!busy}
          maxLength={500}
          multiline
        />
        {preview.refund > 0 && (
          <>
            <Text style={ui.label}>Metode pengembalian uang</Text>
            <PaymentMethods
              value={method}
              onChange={(m) => {
                if (!busy) {
                  setMethod(m);
                  setConfirmed(false);
                }
              }}
            />
            <Card>
              <Text style={ui.muted}>
                Lakukan pengembalian uang secara manual. Aplikasi mencatat pengembalian dan tidak
                mengirim dana melalui penyedia pembayaran.
              </Text>
              <View style={ui.between}>
                <Text style={[ui.text, ui.fill]}>Uang sudah dikembalikan</Text>
                <Switch
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.white}
                  accessibilityLabel="Uang sudah dikembalikan"
                  value={confirmed}
                  onValueChange={setConfirmed}
                  disabled={busy}
                />
              </View>
            </Card>
          </>
        )}
        {already && <Text style={ui.error}>Catatan ini sudah dibatalkan.</Text>}
        <Button
          icon="check"
          loading={busy}
          title={busy ? 'Menyimpan…' : 'Konfirmasi pembatalan'}
          variant="danger"
          disabled={!canSave}
          onPress={() =>
            Alert.alert(
              'Konfirmasi pembatalan',
              `Pengembalian ${rupiah(preview.refund)} dan ${sale ? 'penghapusan' : 'pembukaan kembali'} kasbon ${rupiah(preview.debt)} akan dicatat.`,
              [
                { text: 'Periksa lagi', style: 'cancel' },
                { text: 'Batalkan sekarang', style: 'destructive', onPress: save },
              ],
            )
          }
        />
      </Page>
    </Sheet>
  );
}
