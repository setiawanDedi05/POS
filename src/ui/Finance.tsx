import {useRef, useState} from 'react';
import {Alert, Switch, Text, View} from 'react-native';
import type {Store} from '../data/store';
import {nominal, rupiah} from '../domain/money';
import type {Method, Payment} from '../domain/types';
import {Button, Card, colors, Chip, CurrencyField, Field, MoneyLine, Page, Sheet, showError, ui} from './shared';

function Methods({value,onChange}:{value:Method;onChange:(method:Method)=>void}) {
  return <View style={ui.wrap}>{(['Tunai','Transfer','QRIS'] as const).map(method=><Chip key={method} title={method} icon={method==='Tunai'?'wallet':method==='Transfer'?'card':'qr'} active={value===method} onPress={()=>onChange(method)} />)}</View>;
}
export function paymentStatus(payment:Payment) {
  if(payment.cancelled_at) return 'Dibatalkan';
  if(!payment.remaining) return 'Dikembalikan penuh';
  if(payment.remaining<payment.amount) return 'Dikembalikan sebagian';
  return 'Tercatat';
}
export function DebtPaymentForm({store,customerId,onChanged,onClose}:{store:Store;customerId:string;onChanged:()=>void;onClose:()=>void}) {
  const customer=store.customers().find(c=>c.id===customerId);
  const [amount,setAmount]=useState(()=>String(customer?.balance ?? 0));
  const [method,setMethod]=useState<Method>('Tunai'),[note,setNote]=useState(''),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false);
  const submitted=useRef(false),operationKey=useRef<string|null>(null);
  let value=0,error='';
  try {value=nominal(amount);if(value>(customer?.balance ?? 0))error='Pembayaran melebihi sisa kasbon.';}catch(e){error=(e as Error).message;}
  const canSave=!!customer && !error && (method==='Tunai' || confirmed) && !busy;
  function save() {
    if(submitted.current || !canSave) return;
    submitted.current=true;setBusy(true);
    try {
      if(!operationKey.current)operationKey.current=store.id();
      store.payDebt(operationKey.current,customerId,value,method,note);
    } catch(e) {submitted.current=false;setBusy(false);setConfirmed(false);showError(e);return;}
    onChanged();onClose();
  }
  return <Sheet title="Pembayaran kasbon" onClose={onClose} busy={busy}><Page>
    <Card tone="peach"><Text style={ui.heading}>{customer?.name ?? 'Pelanggan tidak ditemukan'}</Text><Text style={ui.muted}>Pelanggan #{customerId.slice(-6).toUpperCase()}</Text><MoneyLine label="Sisa kasbon" value={customer?.balance ?? 0} strong /></Card>
    <Text style={ui.muted}>Pembayaran otomatis melunasi utang paling lama terlebih dahulu. Nominal tidak boleh melebihi sisa kasbon.</Text>
    <CurrencyField label="Nominal pembayaran kasbon (Rp)" value={amount} editable={!busy} onChangeText={v=>{setAmount(v);setConfirmed(false);}} />
    <Button icon="wallet" title="Lunasi seluruh kasbon" variant="secondary" disabled={busy} onPress={()=>{setAmount(String(customer?.balance ?? 0));setConfirmed(false);}} />
    <Text style={ui.label}>Metode pembayaran</Text><Methods value={method} onChange={m=>{if(!busy){setMethod(m);setConfirmed(false);}}} />
    <Field icon="file" label="Catatan pembayaran (opsional)" value={note} onChangeText={setNote} editable={!busy} maxLength={500} multiline />
    {error ? <Text style={ui.error}>{error}</Text> : <Card tone="mint"><MoneyLine label="Dibayar sekarang" value={value} /><MoneyLine label="Sisa kasbon setelah pembayaran" value={(customer?.balance ?? 0)-value} strong /></Card>}
    {method!=='Tunai' && <Card><Text style={ui.muted}>Periksa {method} secara manual sebelum mencatat pembayaran.</Text><View style={ui.between}><Text style={[ui.text,ui.fill]}>Pembayaran sudah diterima</Text><Switch trackColor={{false:colors.border,true:colors.primary}} thumbColor={colors.white} accessibilityLabel="Pembayaran sudah diterima" disabled={busy} value={confirmed} onValueChange={setConfirmed} /></View></Card>}
    <Button icon="check" title={busy ? 'Menyimpan…' : 'Simpan pembayaran'} disabled={!canSave} onPress={()=>Alert.alert('Catat pembayaran kasbon?',`${rupiah(value)} dari ${customer?.name} melalui ${method}.`,[{text:'Periksa lagi',style:'cancel'},{text:'Simpan pembayaran',onPress:save}])} />
  </Page></Sheet>;
}

export function CancellationForm({store,id,kind,onChanged,onClose}:{store:Store;id:string;kind:'sale'|'payment';onChanged:()=>void;onClose:()=>void}) {
  const sale=kind==='sale' ? store.sale(id) : null;
  const payment=kind==='payment' ? store.payment(id) : null;
  const preview=sale ? store.saleCancellationPreview(id) : {refund:payment?.remaining ?? 0,debt:payment?.remaining ?? 0};
  const [reason,setReason]=useState(''),[method,setMethod]=useState<Method>(sale?.method ?? payment?.method ?? 'Tunai'),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false);
  const submitted=useRef(false);
  const already=!!(sale?.cancelled_at || payment?.cancelled_at);
  const canSave=!!reason.trim() && !already && !busy && (preview.refund===0 || confirmed);
  function save() {
    if(submitted.current || !canSave)return;
    submitted.current=true;setBusy(true);
    try {
      if(kind==='sale')store.cancelSale(id,reason,method,preview);
      else store.cancelPayment(id,reason,method,preview.refund);
    }catch(e){submitted.current=false;setBusy(false);setConfirmed(false);showError(e);return;}
    onChanged();onClose();
  }
  return <Sheet title={sale ? 'Batalkan transaksi' : 'Batalkan pembayaran'} onClose={onClose} busy={busy}><Page>
    <Card tone="peach"><Text style={ui.heading}>{sale?.customer_name ?? (payment ? 'Pembayaran kasbon' : 'Pelanggan umum')}</Text><Text selectable style={ui.muted}>{sale?.number ?? id}</Text>{payment && <><MoneyLine label="Pembayaran awal" value={payment.amount} /><MoneyLine label="Sudah dikembalikan" value={payment.amount-payment.remaining} /></>}<MoneyLine label="Uang yang perlu dikembalikan" value={preview.refund} strong /><MoneyLine label={sale ? 'Sisa kasbon yang dihapus' : 'Kasbon dibuka kembali'} value={preview.debt} /></Card>
    <Text style={ui.muted}>{sale ? 'Seluruh transaksi akan dibatalkan. Riwayat awal tetap disimpan.' : 'Hanya bagian pembayaran yang masih berlaku yang dibalik. Bagian yang sudah dikembalikan tidak dihitung lagi.'}</Text>
    <Field icon="edit" label="Alasan pembatalan" value={reason} onChangeText={setReason} editable={!busy} maxLength={500} multiline />
    {preview.refund>0 && <><Text style={ui.label}>Metode pengembalian uang</Text><Methods value={method} onChange={m=>{if(!busy){setMethod(m);setConfirmed(false);}}} /><Card><Text style={ui.muted}>Lakukan pengembalian uang secara manual. Aplikasi mencatat pengembalian dan tidak mengirim dana melalui penyedia pembayaran.</Text><View style={ui.between}><Text style={[ui.text,ui.fill]}>Uang sudah dikembalikan</Text><Switch trackColor={{false:colors.border,true:colors.primary}} thumbColor={colors.white} accessibilityLabel="Uang sudah dikembalikan" value={confirmed} onValueChange={setConfirmed} disabled={busy} /></View></Card></>}
    {already && <Text style={ui.error}>Catatan ini sudah dibatalkan.</Text>}
    <Button icon="check" title={busy ? 'Menyimpan…' : 'Konfirmasi pembatalan'} variant="danger" disabled={!canSave} onPress={()=>Alert.alert('Konfirmasi pembatalan',`Pengembalian ${rupiah(preview.refund)} dan ${sale ? 'penghapusan' : 'pembukaan kembali'} kasbon ${rupiah(preview.debt)} akan dicatat.`,[{text:'Periksa lagi',style:'cancel'},{text:'Batalkan sekarang',style:'destructive',onPress:save}])} />
  </Page></Sheet>;
}

export function PaymentDetails({store,id,onChanged,onClose}:{store:Store;id:string;onChanged:()=>void;onClose:()=>void}) {
  const payment=store.payment(id),allocations=store.allocationsForPayment(id);
  const [cancel,setCancel]=useState(false);
  return <Sheet title="Detail pembayaran" onClose={onClose}><Page>
    <Card><Text style={ui.heading}>{payment.sale_id ? 'Pembayaran saat penjualan' : 'Pembayaran kasbon'}</Text><Text style={ui.muted}>{new Date(payment.created_at).toLocaleString('id-ID')} · {payment.method}</Text><Text style={payment.cancelled_at ? ui.error : ui.price}>{paymentStatus(payment)}</Text><MoneyLine label="Nominal awal" value={payment.amount} /><MoneyLine label="Sudah dikembalikan" value={payment.amount-payment.remaining} /><MoneyLine label="Pembayaran masih berlaku" value={payment.remaining} strong />{!!payment.note && <Text style={ui.muted}>Catatan: {payment.note}</Text>}</Card>
    <Text style={ui.heading}>Alokasi pembayaran</Text>
    {allocations.map(a=><Card key={a.id}><Text selectable style={ui.muted}>{a.sale_number}</Text><Text style={ui.text}>{a.customer_name ?? 'Pelanggan umum'}</Text><MoneyLine label="Dialokasikan" value={a.amount} /><Text style={a.reversed ? ui.error : ui.price}>{a.reversed ? 'Dikembalikan' : 'Berlaku'}</Text>{!!a.refund_amount && <><MoneyLine label="Pengembalian" value={a.refund_amount} /><Text style={ui.muted}>{a.refund_method} · {a.refund_at ? new Date(a.refund_at).toLocaleString('id-ID') : ''}</Text><Text style={ui.muted}>Alasan: {a.refund_reason}</Text></>}</Card>)}
    {payment.cancelled_at && <Card><Text style={ui.error}>Alasan pembatalan: {payment.cancel_reason}</Text><Text style={ui.muted}>{new Date(payment.cancelled_at).toLocaleString('id-ID')}</Text></Card>}
    {payment.sale_id ? <Text style={ui.muted}>Pembayaran awal dikoreksi melalui pembatalan transaksi di Riwayat.</Text> : !payment.cancelled_at && payment.remaining>0 && <Button icon="close" title="Batalkan pembayaran" variant="danger" onPress={()=>setCancel(true)} />}
  </Page>{cancel && <CancellationForm store={store} id={id} kind="payment" onChanged={onChanged} onClose={()=>setCancel(false)} />}</Sheet>;
}
