import { useRef, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { nominal, rupiah } from '../../../shared/domain/money';
import type { Method } from '../../../shared/domain/types';
import { AppAlert as Alert } from '../../../shared/ui/AppAlert';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { CurrencyField } from '../../../shared/ui/CurrencyField';
import { Field } from '../../../shared/ui/Field';
import { MoneyLine } from '../../../shared/ui/MoneyLine';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { PaymentMethods } from './PaymentMethods';

type DebtPaymentFormProps = {
  store: Store;
  customerId: string;
  onChanged: () => void;
  onClose: () => void;
};

export function DebtPaymentForm({ store, customerId, onChanged, onClose }: DebtPaymentFormProps) {
  const { ui, colors } = useTheme();

  const customer = store.customers().find((c) => c.id === customerId);
  const [amount, setAmount] = useState(() => String(customer?.balance ?? 0));
  const [method, setMethod] = useState<Method>('Tunai');
  const [note, setNote] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitted = useRef(false);
  const operationKey = useRef<string | null>(null);
  let value = 0;
  let error = '';
  try {
    value = nominal(amount);
    if (value > (customer?.balance ?? 0)) {
      error = 'Pembayaran melebihi sisa kasbon.';
    }
  } catch (e) {
    error = (e as Error).message;
  }
  const canSave = !!customer && !error && (method === 'Tunai' || confirmed) && !busy;
  function save() {
    if (submitted.current || !canSave) {
      return;
    }
    submitted.current = true;
    setBusy(true);
    try {
      if (!operationKey.current) {
        operationKey.current = store.id();
      }
      store.payDebt(operationKey.current, customerId, value, method, note);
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
    <Sheet title="Pembayaran kasbon" onClose={onClose} busy={busy}>
      <Page>
        <Card tone="peach">
          <Text style={ui.heading}>{customer?.name ?? 'Pelanggan tidak ditemukan'}</Text>
          <Text style={ui.muted}>Pelanggan #{customerId.slice(-6).toUpperCase()}</Text>
          <MoneyLine label="Sisa kasbon" value={customer?.balance ?? 0} strong />
        </Card>
        <Text style={ui.muted}>
          Pembayaran otomatis melunasi utang paling lama terlebih dahulu. Nominal tidak boleh
          melebihi sisa kasbon.
        </Text>
        <CurrencyField
          label="Nominal pembayaran kasbon (Rp)"
          value={amount}
          editable={!busy}
          onChangeText={(v) => {
            setAmount(v);
            setConfirmed(false);
          }}
        />
        <Button
          icon="wallet"
          title="Lunasi seluruh kasbon"
          variant="secondary"
          disabled={busy}
          onPress={() => {
            setAmount(String(customer?.balance ?? 0));
            setConfirmed(false);
          }}
        />
        <Text style={ui.label}>Metode pembayaran</Text>
        <PaymentMethods
          value={method}
          onChange={(m) => {
            if (!busy) {
              setMethod(m);
              setConfirmed(false);
            }
          }}
        />
        <Field
          icon="file"
          label="Catatan pembayaran (opsional)"
          value={note}
          onChangeText={setNote}
          editable={!busy}
          maxLength={500}
          multiline
        />
        {error ? (
          <Text style={ui.error}>{error}</Text>
        ) : (
          <Card tone="mint">
            <MoneyLine label="Dibayar sekarang" value={value} />
            <MoneyLine
              label="Sisa kasbon setelah pembayaran"
              value={(customer?.balance ?? 0) - value}
              strong
            />
          </Card>
        )}
        {method !== 'Tunai' && (
          <Card>
            <Text style={ui.muted}>
              Periksa {method} secara manual sebelum mencatat pembayaran.
            </Text>
            <View style={ui.between}>
              <Text style={[ui.text, ui.fill]}>Pembayaran sudah diterima</Text>
              <Switch
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.white}
                accessibilityLabel="Pembayaran sudah diterima"
                disabled={busy}
                value={confirmed}
                onValueChange={setConfirmed}
              />
            </View>
          </Card>
        )}
        <Button
          icon="check"
          loading={busy}
          title={busy ? 'Menyimpan…' : 'Simpan pembayaran'}
          disabled={!canSave}
          onPress={() =>
            Alert.alert(
              'Catat pembayaran kasbon?',
              `${rupiah(value)} dari ${customer?.name} melalui ${method}.`,
              [
                { text: 'Periksa lagi', style: 'cancel' },
                { text: 'Simpan pembayaran', onPress: save },
              ],
            )
          }
        />
      </Page>
    </Sheet>
  );
}
