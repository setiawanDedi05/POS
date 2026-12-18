import { DeferredSheet } from '../../../shared/ui/DeferredSheet';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { rupiah } from '../../../shared/domain/money';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { Empty } from '../../../shared/ui/Empty';
import { Icon } from '../../../shared/ui/Icon';
import { MoneyLine } from '../../../shared/ui/MoneyLine';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { paymentStatus } from '../../keuangan/domain/paymentStatus';
import { DebtPaymentForm } from '../../keuangan/ui/DebtPaymentForm';
import { PaymentDetails } from '../../keuangan/ui/PaymentDetails';

type CustomerDetailsProps = {
  store: Store;
  id: string;
  onClose: () => void;
  onChanged: () => void;
  onSale: (id: string) => void;
};

export function CustomerDetails(props: CustomerDetailsProps) {
  return (
    <DeferredSheet title="Detail pelanggan" onClose={props.onClose}>
      <CustomerDetailsContent {...props} />
    </DeferredSheet>
  );
}

function CustomerDetailsContent({ store, id, onClose, onChanged, onSale }: CustomerDetailsProps) {
  const { ui } = useTheme();

  const customer = store.customers().find((c) => c.id === id);
  const [pay, setPay] = useState(false);
  const [payment, setPayment] = useState<string>();
  const sales = store.sales(id);
  const payments = store.payments(id);
  return (
    <Sheet title={customer?.name ?? 'Pelanggan'} onClose={onClose}>
      <Page>
        <Text style={ui.muted}>Pelanggan #{id.slice(-6).toUpperCase()}</Text>
        <Card>
          <MoneyLine label="Sisa kasbon" value={customer?.balance ?? 0} strong />
          <Button
            icon="wallet"
            title="Catat pembayaran"
            disabled={!customer?.balance}
            onPress={() => setPay(true)}
          />
        </Card>
        <Text style={ui.heading}>Transaksi pelanggan</Text>
        {sales.length === 0 ? (
          <Empty
            icon="receipt"
            title="Belum ada transaksi"
            body="Transaksi pelanggan akan tampil setelah disimpan dari kasir."
          />
        ) : (
          sales.map((s) => (
            <Pressable
              key={s.id}
              accessibilityRole="button"
              accessibilityLabel={`Lihat transaksi ${s.number}`}
              onPress={() => {
                onClose();
                onSale(s.id);
              }}
            >
              <Card style={ui.compactCard}>
                <Text style={ui.muted}>{new Date(s.created_at).toLocaleString('id-ID')}</Text>
                <Text style={s.cancelled_at ? ui.error : ui.price}>
                  {s.cancelled_at ? 'Dibatalkan' : s.balance > 0 ? 'Kasbon' : 'Lunas'}
                </Text>
                <MoneyLine label="Total belanja" value={s.total} />
                <MoneyLine label="Sisa kasbon" value={s.balance} />
                <Icon name="arrow" size={16} />
              </Card>
            </Pressable>
          ))
        )}
        <Text style={ui.heading}>Riwayat pembayaran</Text>
        {payments.length === 0 ? (
          <Text style={ui.muted}>Belum ada pembayaran yang dicatat.</Text>
        ) : (
          payments.map((p) => (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityLabel={`Detail pembayaran ${rupiah(p.amount)}`}
              onPress={() => setPayment(p.id)}
            >
              <Card style={ui.compactCard}>
                <Text style={ui.text}>
                  {p.sale_id ? 'Pembayaran saat penjualan' : 'Pembayaran kasbon'}
                </Text>
                <Text style={ui.muted}>
                  {new Date(p.created_at).toLocaleString('id-ID')} · {p.method} · {paymentStatus(p)}
                </Text>
                <MoneyLine label="Nominal pembayaran" value={p.amount} />
                <MoneyLine label="Masih berlaku" value={p.remaining} />
                <Icon name="arrow" size={16} />
              </Card>
            </Pressable>
          ))
        )}
      </Page>
      {pay && (
        <DebtPaymentForm
          store={store}
          customerId={id}
          onChanged={onChanged}
          onClose={() => setPay(false)}
        />
      )}
      {payment && (
        <PaymentDetails
          store={store}
          id={payment}
          onChanged={onChanged}
          onClose={() => setPayment(undefined)}
        />
      )}
    </Sheet>
  );
}
