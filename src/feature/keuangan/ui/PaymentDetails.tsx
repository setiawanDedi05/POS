import { DeferredSheet } from '../../../shared/ui/DeferredSheet';
import { useState } from 'react';
import { Text } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { MoneyLine } from '../../../shared/ui/MoneyLine';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { paymentStatus } from '../domain/paymentStatus';
import { CancellationForm } from './CancellationForm';

type PaymentDetailsProps = { store: Store; id: string; onChanged: () => void; onClose: () => void };

export function PaymentDetails(props: PaymentDetailsProps) {
  return (
    <DeferredSheet title="Detail pembayaran" onClose={props.onClose}>
      <PaymentDetailsContent {...props} />
    </DeferredSheet>
  );
}

function PaymentDetailsContent({ store, id, onChanged, onClose }: PaymentDetailsProps) {
  const { ui } = useTheme();

  const payment = store.payment(id);
  const allocations = store.allocationsForPayment(id);
  const [cancel, setCancel] = useState(false);
  return (
    <Sheet title="Detail pembayaran" onClose={onClose}>
      <Page>
        <Card>
          <Text style={ui.heading}>
            {payment.sale_id ? 'Pembayaran saat penjualan' : 'Pembayaran kasbon'}
          </Text>
          <Text style={ui.muted}>
            {new Date(payment.created_at).toLocaleString('id-ID')} · {payment.method}
          </Text>
          <Text style={payment.cancelled_at ? ui.error : ui.price}>{paymentStatus(payment)}</Text>
          <MoneyLine label="Nominal awal" value={payment.amount} />
          <MoneyLine label="Sudah dikembalikan" value={payment.amount - payment.remaining} />
          <MoneyLine label="Pembayaran masih berlaku" value={payment.remaining} strong />
          {!!payment.note && <Text style={ui.muted}>Catatan: {payment.note}</Text>}
        </Card>
        <Text style={ui.heading}>Alokasi pembayaran</Text>
        {allocations.map((a) => (
          <Card key={a.id}>
            <Text selectable style={ui.muted}>
              {a.sale_number}
            </Text>
            <Text style={ui.text}>{a.customer_name ?? 'Pelanggan umum'}</Text>
            <MoneyLine label="Dialokasikan" value={a.amount} />
            <Text style={a.reversed ? ui.error : ui.price}>
              {a.reversed ? 'Dikembalikan' : 'Berlaku'}
            </Text>
            {!!a.refund_amount && (
              <>
                <MoneyLine label="Pengembalian" value={a.refund_amount} />
                <Text style={ui.muted}>
                  {a.refund_method} ·{' '}
                  {a.refund_at ? new Date(a.refund_at).toLocaleString('id-ID') : ''}
                </Text>
                <Text style={ui.muted}>Alasan: {a.refund_reason}</Text>
              </>
            )}
          </Card>
        ))}
        {payment.cancelled_at && (
          <Card>
            <Text style={ui.error}>Alasan pembatalan: {payment.cancel_reason}</Text>
            <Text style={ui.muted}>{new Date(payment.cancelled_at).toLocaleString('id-ID')}</Text>
          </Card>
        )}
        {payment.sale_id ? (
          <Text style={ui.muted}>
            Pembayaran awal dikoreksi melalui pembatalan transaksi di Riwayat.
          </Text>
        ) : (
          !payment.cancelled_at &&
          payment.remaining > 0 && (
            <Button
              icon="close"
              title="Batalkan pembayaran"
              variant="danger"
              onPress={() => setCancel(true)}
            />
          )
        )}
      </Page>
      {cancel && (
        <CancellationForm
          store={store}
          id={id}
          kind="payment"
          onChanged={onChanged}
          onClose={() => setCancel(false)}
        />
      )}
    </Sheet>
  );
}
