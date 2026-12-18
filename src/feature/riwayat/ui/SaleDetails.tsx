import { DeferredSheet } from '../../../shared/ui/DeferredSheet';
import { useState } from 'react';
import { Text, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { MoneyLine } from '../../../shared/ui/MoneyLine';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { CancellationForm } from '../../keuangan/ui/CancellationForm';
import { PaymentDetails } from '../../keuangan/ui/PaymentDetails';
import { Receipt } from './Receipt';

type SaleDetailsProps = {
  store: Store;
  id: string;
  onClose: () => void;
  onChanged: () => void;
  original?: boolean;
};

export function SaleDetails(props: SaleDetailsProps) {
  return (
    <DeferredSheet title="Detail transaksi" onClose={props.onClose}>
      <SaleDetailsContent {...props} />
    </DeferredSheet>
  );
}

function SaleDetailsContent({ store, id, onClose, onChanged, original = false }: SaleDetailsProps) {
  const { ui } = useTheme();

  const sale = store.sale(id);
  const allocations = store.allocationsForSale(id);
  const [cancel, setCancel] = useState(false);
  const [payment, setPayment] = useState<string>();
  return (
    <Sheet title="Detail transaksi" onClose={onClose}>
      <Page>
        <Card>
          <Text style={ui.heading}>{store.setting('storeName') || 'Toko saya'}</Text>
          <Text selectable style={ui.muted}>
            {sale.number}
          </Text>
          <Text style={ui.muted}>{new Date(sale.created_at).toLocaleString('id-ID')}</Text>
          <Text style={ui.text}>
            {sale.customer_name ?? 'Pelanggan umum'} · {sale.method}
          </Text>
          {sale.customer_id && (
            <Text style={ui.muted}>Pelanggan #{sale.customer_id.slice(-6).toUpperCase()}</Text>
          )}
          <Text style={sale.cancelled_at ? ui.error : ui.price}>
            {sale.cancelled_at ? 'Dibatalkan' : sale.balance > 0 ? 'Kasbon' : 'Lunas'}
          </Text>
        </Card>
        <Card>
          {store.items(id).map((item) => (
            <View key={item.id} style={{ gap: 4 }}>
              <Text style={ui.text}>{item.name}</Text>
              <MoneyLine
                label={`${item.qty} ${item.unit} × ${item.price.toLocaleString('id-ID')}`}
                value={item.subtotal}
              />
            </View>
          ))}
          <View style={ui.separator} />
          <MoneyLine label="Total belanja" value={sale.total} strong />
          <MoneyLine label="Dibayar saat transaksi" value={sale.initial_paid} />
          {sale.method === 'Tunai' && (
            <>
              <MoneyLine label="Uang diserahkan" value={sale.tendered} />
              <MoneyLine label="Kembalian" value={sale.tendered - sale.initial_paid} />
            </>
          )}
          <MoneyLine label="Kasbon saat transaksi" value={sale.total - sale.initial_paid} />
        </Card>
        {!!sale.customer_id && (
          <Card>
            <MoneyLine label="Sisa kasbon sekarang" value={sale.balance} strong />
            <Text style={ui.muted}>
              Pembayaran berikutnya mengurangi saldo; rincian penjualan awal tetap tersimpan.
            </Text>
          </Card>
        )}
        <Text style={ui.heading}>Riwayat pembayaran</Text>
        {allocations.length === 0 ? (
          <Text style={ui.muted}>Belum ada pembayaran.</Text>
        ) : (
          allocations.map((a) => (
            <Card key={a.id}>
              <Text style={ui.muted}>
                {new Date(a.created_at).toLocaleString('id-ID')} · {a.method}
              </Text>
              <MoneyLine label="Pembayaran untuk transaksi ini" value={a.amount} />
              <Text style={a.reversed ? ui.error : ui.price}>
                {a.reversed ? 'Dikembalikan' : 'Berlaku'}
              </Text>
              <Button
                icon="receipt"
                title="Detail pembayaran"
                variant="secondary"
                onPress={() => setPayment(a.payment_id)}
              />
            </Card>
          ))
        )}
        {sale.cancelled_at && (
          <Card>
            <Text style={ui.error}>Alasan pembatalan: {sale.cancel_reason}</Text>
            <Text style={ui.muted}>{new Date(sale.cancelled_at).toLocaleString('id-ID')}</Text>
            <MoneyLine
              label="Total uang dikembalikan"
              value={allocations.reduce((sum, a) => sum + a.refund_amount, 0)}
            />
          </Card>
        )}
        {!sale.cancelled_at && (
          <Button
            icon="close"
            title="Batalkan transaksi"
            variant="danger"
            onPress={() => setCancel(true)}
          />
        )}
        <Receipt store={store} id={id} original={original} />
        <Button icon="check" title="Selesai" onPress={onClose} />
      </Page>
      {cancel && (
        <CancellationForm
          store={store}
          id={id}
          kind="sale"
          onChanged={onChanged}
          onClose={() => setCancel(false)}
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
