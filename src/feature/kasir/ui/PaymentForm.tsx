import { DeferredSheet } from '../../../shared/ui/DeferredSheet';
import { useRef, useState, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';
import { ActivityIndicator, Pressable, Switch, Text, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { rupiah } from '../../../shared/domain/money';
import type { CartItem, Method } from '../../../shared/domain/types';
import { AppAlert as Alert } from '../../../shared/ui/AppAlert';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { CurrencyField } from '../../../shared/ui/CurrencyField';
import { Icon } from '../../../shared/ui/Icon';
import { MoneyLine } from '../../../shared/ui/MoneyLine';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { ShopIllustration } from '../../../shared/ui/ShopIllustration';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { CustomerPicker } from '../../pelanggan/ui/CustomerPicker';
import { cartTotal, paymentSummary } from '../domain/cart';
import { usePaymentStyles } from './PaymentForm.styles';

type PaymentFormProps = {
  store: Store;
  cart: CartItem[];
  checkoutKey: () => string;
  onComplete: (id: string) => void;
  onClose: () => void;
  onChanged: () => void;
};

export function PaymentForm(props: PaymentFormProps) {
  return (
    <DeferredSheet title="Pembayaran" onClose={props.onClose} payment>
      <PaymentFormContent {...props} />
    </DeferredSheet>
  );
}

function PaymentFormContent({
  store,
  cart,
  checkoutKey,
  onComplete,
  onClose,
  onChanged,
}: PaymentFormProps) {
  const { ui, colors } = useTheme();

  const paymentStyles = usePaymentStyles();

  const total = cartTotal(cart);
  const [amount, setAmount] = useState(String(total));
  const [method, setMethod] = useState<Method>('Tunai');
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [pickCustomer, setPickCustomer] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitted = useRef(false);
  const amountInput = useRef<ComponentRef<typeof TextInput>>(null);
  const suggestedAmounts = [
    ...new Set(method === 'Tunai' ? [total, 100000, 200000] : [total]),
  ].filter((value) => value >= total);
  function receive(value: string) {
    setAmount(value);
    setConfirmed(false);
  }
  let summary: ReturnType<typeof paymentSummary> | undefined;
  let error = '';
  try {
    summary = paymentSummary(total, amount, method);
  } catch (e) {
    error = (e as Error).message;
  }
  const customer = store.customers().find((c) => c.id === customerId);
  const canSave =
    !!summary &&
    (summary.debt === 0 || !!customer) &&
    (method === 'Tunai' || summary.paid === 0 || confirmed);
  function save() {
    if (submitted.current || !summary || !canSave) {
      return;
    }
    submitted.current = true;
    setBusy(true);
    try {
      const id = store.checkout(checkoutKey(), cart, customerId, summary.tendered, method);
      onComplete(id);
    } catch (e) {
      showError(e);
      submitted.current = false;
      setBusy(false);
    }
  }
  function confirmPayment() {
    if (!summary || !canSave || submitted.current) {
      return;
    }
    Alert.alert(
      'Simpan transaksi?',
      `${rupiah(total)} melalui ${method}.${summary.debt > 0 ? `\nKasbon ${rupiah(summary.debt)} untuk ${customer?.name}.` : ''}${summary.change > 0 ? `\nKembalian ${rupiah(summary.change)}.` : ''}`,
      [
        { text: 'Periksa lagi', style: 'cancel' },
        { text: 'Simpan transaksi', onPress: save },
      ],
    );
  }
  return (
    <Sheet title="Pembayaran" onClose={onClose} busy={busy} payment>
      <Page>
        <View style={paymentStyles.totalCard}>
          <View style={[ui.fill, { gap: 10 }]}>
            <Text style={paymentStyles.caption}>Total belanja</Text>
            <Text adjustsFontSizeToFit numberOfLines={1} style={paymentStyles.total}>
              {rupiah(total)}
            </Text>
            <View style={[ui.row, { gap: 6 }]}>
              <Icon name="package" size={17} color={colors.muted} />
              <Text style={ui.muted}>
                {cart.length} produk · {cart.reduce((sum, item) => sum + item.qty, 0)} item
              </Text>
            </View>
          </View>
          <View pointerEvents="none">
            <ShopIllustration size={100} />
          </View>
        </View>
        <Text style={paymentStyles.section}>Metode pembayaran</Text>
        <View style={paymentStyles.methods}>
          {(['Tunai', 'Transfer', 'QRIS'] as const).map((m) => (
            <Pressable
              key={m}
              accessibilityRole="button"
              accessibilityLabel={m}
              accessibilityState={{ selected: method === m, disabled: busy }}
              disabled={busy}
              onPress={() => {
                setMethod(m);
                setConfirmed(false);
              }}
              style={({ pressed }) => [
                paymentStyles.method,
                method === m && paymentStyles.selected,
                pressed && ui.pressed,
                busy && ui.disabled,
              ]}
            >
              <Icon
                name={m === 'Tunai' ? 'wallet' : m === 'Transfer' ? 'card' : 'qr'}
                size={23}
                color={method === m ? colors.primary : colors.muted}
              />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={[
                  paymentStyles.methodLabel,
                  method === m && { color: colors.primary, fontWeight: '700' },
                ]}
              >
                {m}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={paymentStyles.section}>
          {method === 'Tunai' ? 'Uang diterima' : 'Nominal diterima'}
        </Text>
        <CurrencyField
          label={method === 'Tunai' ? 'Uang diterima (Rp)' : 'Nominal diterima (Rp)'}
          value={amount}
          onChangeText={receive}
          editable={!busy}
          allowZero
          payment
          inputRef={amountInput}
        />
        <View style={paymentStyles.presets}>
          {suggestedAmounts.map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: summary?.tendered === value, disabled: busy }}
              disabled={busy}
              onPress={() => receive(String(value))}
              style={({ pressed }) => [
                paymentStyles.preset,
                summary?.tendered === value && paymentStyles.selected,
                pressed && ui.pressed,
                busy && ui.disabled,
              ]}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  paymentStyles.presetText,
                  summary?.tendered === value && { color: colors.primary },
                ]}
              >
                {rupiah(value)}
              </Text>
            </Pressable>
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Masukkan nominal lainnya"
            disabled={busy}
            onPress={() => amountInput.current?.focus()}
            style={({ pressed }) => [
              paymentStyles.preset,
              pressed && ui.pressed,
              busy && ui.disabled,
            ]}
          >
            <Text style={paymentStyles.presetText}>Lainnya</Text>
          </Pressable>
        </View>
        <View style={paymentStyles.methods}>
          {(['Uang pas', 'Kasbon penuh'] as const).map((title) => (
            <Pressable
              key={title}
              accessibilityRole="button"
              disabled={busy}
              accessibilityState={{ disabled: busy }}
              onPress={() => receive(title === 'Uang pas' ? String(total) : '0')}
              style={({ pressed }) => [
                paymentStyles.quick,
                pressed && ui.pressed,
                busy && ui.disabled,
              ]}
            >
              <Text style={paymentStyles.quickText}>{title}</Text>
            </Pressable>
          ))}
        </View>
        {error ? (
          <Text style={ui.error}>{error}</Text>
        ) : (
          summary && (
            <View style={paymentStyles.summary}>
              <View style={paymentStyles.summaryRow}>
                <MoneyLine label="Total belanja" value={total} />
              </View>
              <View style={paymentStyles.summaryRow}>
                <MoneyLine label="Dibayar" value={summary.paid} />
              </View>
              <View style={paymentStyles.summaryRow}>
                <MoneyLine label="Kembalian" value={summary.change} />
              </View>
              <View style={paymentStyles.debt}>
                <Text style={[ui.text, { fontWeight: '700', flex: 1 }]}>
                  Sisa kasbon transaksi ini
                </Text>
                <Text
                  style={[
                    ui.price,
                    {
                      fontSize: 20,
                      flexShrink: 1,
                      color: summary.debt > 0 ? colors.primary : colors.mintInk,
                    },
                  ]}
                >
                  {rupiah(summary.debt)}
                </Text>
              </View>
            </View>
          )
        )}
        <View style={paymentStyles.customer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={customer ? `Ganti pelanggan ${customer.name}` : 'Pilih pelanggan'}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={() => setPickCustomer(true)}
            style={({ pressed }) => [ui.row, { minHeight: 56 }, pressed && ui.pressed]}
          >
            <Icon name="users" size={26} color={colors.muted} />
            <View style={[ui.fill, { gap: 6 }]}>
              <Text style={ui.muted}>
                Pelanggan ({summary?.debt ? 'wajib untuk kasbon' : 'opsional'})
              </Text>
              <Text style={ui.heading}>{customer?.name ?? 'Pilih pelanggan'}</Text>
            </View>
            <Icon name="forward" color={colors.muted} />
          </Pressable>
          {customer && (
            <>
              <Text style={ui.muted}>Pelanggan #{customer.id.slice(-6).toUpperCase()}</Text>
              <MoneyLine label="Kasbon sebelumnya" value={customer.balance} />
              <Button
                title="Tanpa pelanggan"
                variant="secondary"
                disabled={busy}
                onPress={() => setCustomerId(null)}
              />
            </>
          )}
        </View>
        {!!summary?.debt && !customer && (
          <Text style={ui.error}>Pilih pelanggan sebelum menyimpan kasbon.</Text>
        )}
        {method !== 'Tunai' && (summary?.paid ?? 0) > 0 && (
          <Card>
            <Text style={ui.muted}>
              Periksa pembayaran {method} secara manual. Aplikasi tidak memverifikasi pembayaran
              melalui penyedia.
            </Text>
            <View style={ui.between}>
              <Text style={[ui.text, ui.fill]}>Pembayaran sudah diterima</Text>
              <Switch
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.white}
                accessibilityLabel="Pembayaran sudah diterima"
                value={confirmed}
                disabled={busy}
                onValueChange={setConfirmed}
              />
            </View>
          </Card>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Selesaikan transaksi"
          accessibilityState={{ disabled: !canSave || busy, busy }}
          disabled={!canSave || busy}
          onPress={confirmPayment}
          style={({ pressed }) => [
            paymentStyles.submit,
            pressed && ui.pressed,
            (!canSave || busy) && ui.disabled,
          ]}
        >
          {busy && <ActivityIndicator color="#FFFFFF" />}
          <Text style={paymentStyles.submitText}>
            {busy ? 'Menyimpan…' : 'Selesaikan transaksi'}
          </Text>
        </Pressable>
      </Page>
      {pickCustomer && (
        <CustomerPicker
          store={store}
          onClose={() => setPickCustomer(false)}
          onChanged={onChanged}
          onSelect={(id) => {
            setCustomerId(id);
            setPickCustomer(false);
          }}
        />
      )}
    </Sheet>
  );
}
