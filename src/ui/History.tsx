import {useState} from 'react';
import {Pressable, SectionList, Text, View} from 'react-native';
import type {Store} from '../data/store';
import {Button, Card, Chip, Empty, Field, MoneyLine, Page, Sheet, StatusBadge, ui} from './shared';
import {Icon} from './Icon';
import {Receipt} from './Receipt';
import {groupSales, type HistoryPeriod} from '../domain/history';
import {rupiah} from '../domain/money';
import {CancellationForm, PaymentDetails} from './Finance';

export function SaleDetails({store,id,onClose,onChanged,original=false}:{store:Store;id:string;onClose:()=>void;onChanged:()=>void;original?:boolean}) {
  const sale=store.sale(id);
  const allocations=store.allocationsForSale(id);
  const [cancel,setCancel]=useState(false),[payment,setPayment]=useState<string>();
  return <Sheet title="Detail transaksi" onClose={onClose}><Page>
    <Card><Text style={ui.heading}>{store.setting('storeName') || 'Toko saya'}</Text><Text selectable style={ui.muted}>{sale.number}</Text><Text style={ui.muted}>{new Date(sale.created_at).toLocaleString('id-ID')}</Text><Text style={ui.text}>{sale.customer_name ?? 'Pelanggan umum'} · {sale.method}</Text>{sale.customer_id && <Text style={ui.muted}>Pelanggan #{sale.customer_id.slice(-6).toUpperCase()}</Text>}<Text style={sale.cancelled_at ? ui.error : ui.price}>{sale.cancelled_at ? 'Dibatalkan' : sale.balance>0 ? 'Kasbon' : 'Lunas'}</Text></Card>
    <Card>{store.items(id).map(item=><View key={item.id} style={{gap:4}}><Text style={ui.text}>{item.name}</Text><MoneyLine label={`${item.qty} ${item.unit} × ${item.price.toLocaleString('id-ID')}`} value={item.subtotal} /></View>)}<View style={ui.separator} /><MoneyLine label="Total belanja" value={sale.total} strong /><MoneyLine label="Dibayar saat transaksi" value={sale.initial_paid} />{sale.method==='Tunai' && <><MoneyLine label="Uang diserahkan" value={sale.tendered} /><MoneyLine label="Kembalian" value={sale.tendered-sale.initial_paid} /></>}<MoneyLine label="Kasbon saat transaksi" value={sale.total-sale.initial_paid} /></Card>
    {!!sale.customer_id && <Card><MoneyLine label="Sisa kasbon sekarang" value={sale.balance} strong /><Text style={ui.muted}>Pembayaran berikutnya mengurangi saldo; rincian penjualan awal tetap tersimpan.</Text></Card>}
    <Text style={ui.heading}>Riwayat pembayaran</Text>{allocations.length===0 ? <Text style={ui.muted}>Belum ada pembayaran.</Text> : allocations.map(a=><Card key={a.id}><Text style={ui.muted}>{new Date(a.created_at).toLocaleString('id-ID')} · {a.method}</Text><MoneyLine label="Pembayaran untuk transaksi ini" value={a.amount} /><Text style={a.reversed ? ui.error : ui.price}>{a.reversed ? 'Dikembalikan' : 'Berlaku'}</Text><Button icon="receipt" title="Detail pembayaran" variant="secondary" onPress={()=>setPayment(a.payment_id)} /></Card>)}
    {sale.cancelled_at && <Card><Text style={ui.error}>Alasan pembatalan: {sale.cancel_reason}</Text><Text style={ui.muted}>{new Date(sale.cancelled_at).toLocaleString('id-ID')}</Text><MoneyLine label="Total uang dikembalikan" value={allocations.reduce((sum,a)=>sum+a.refund_amount,0)} /></Card>}
    {!sale.cancelled_at && <Button icon="close" title="Batalkan transaksi" variant="danger" onPress={()=>setCancel(true)} />}
    <Receipt store={store} id={id} original={original} />
    <Button icon="check" title="Selesai" onPress={onClose} />
  </Page>{cancel && <CancellationForm store={store} id={id} kind="sale" onChanged={onChanged} onClose={()=>setCancel(false)} />}{payment && <PaymentDetails store={store} id={payment} onChanged={onChanged} onClose={()=>setPayment(undefined)} />}</Sheet>;
}
export function History({store,onOpen}:{store:Store;onOpen:(id:string)=>void}) {
  const [search,setSearch]=useState('');
  const [period,setPeriod]=useState<HistoryPeriod>('day');
  const term=search.toLocaleLowerCase('id-ID');
  const sales=store.sales().filter(s=>`${s.number} ${s.customer_name ?? ''}`.toLocaleLowerCase('id-ID').includes(term));
  return <SectionList sections={groupSales(sales,period)} keyExtractor={s=>s.id} contentContainerStyle={[ui.page,ui.compactList]} keyboardShouldPersistTaps="handled" stickySectionHeadersEnabled={false}
    ListHeaderComponent={<View style={{gap:12}}><Text style={ui.title}>Riwayat</Text><Field label="Cari transaksi" value={search} onChangeText={setSearch} placeholder="Nomor transaksi atau pelanggan" /><View style={ui.wrap}>{([['day','Per hari'],['week','Per minggu'],['month','Per bulan']] as const).map(([value,title])=><Chip key={value} title={title} active={period===value} onPress={()=>setPeriod(value)}/>)}</View></View>}
    ListEmptyComponent={<Empty icon="receipt" title={search?'Transaksi tidak ditemukan':'Belum ada transaksi'} body={search?'Coba nomor transaksi atau nama pelanggan lain.':'Transaksi yang berhasil disimpan dari kasir akan muncul di sini.'} />}
    renderSectionHeader={({section})=><View style={[ui.between,{paddingTop:12,paddingBottom:4}]}><Text accessibilityRole="header" style={[ui.label,ui.fill]}>{section.title}</Text><Text style={ui.muted}>{section.data.length} transaksi</Text></View>}
    renderItem={({item:s})=><Pressable accessibilityRole="button" accessibilityLabel={`Detail transaksi ${s.number}, ${s.customer_name ?? 'Pelanggan umum'}, ${rupiah(s.total)}, ${s.cancelled_at?'Dibatalkan':s.balance>0?'Kasbon':'Lunas'}`} onPress={()=>onOpen(s.id)} style={({pressed})=>pressed&&ui.pressed}><Card style={ui.compactCard}><View style={ui.between}><Text style={[ui.productName,ui.fill]}>{s.customer_name ?? 'Pelanggan umum'}</Text><View style={ui.row}><Text style={ui.productPrice}>{rupiah(s.total)}</Text><Icon name="arrow" size={16}/></View></View><Text selectable style={ui.muted}>{s.number}</Text><View style={ui.between}><Text style={[ui.muted,ui.fill]}>{new Date(s.created_at).toLocaleString('id-ID',{timeZone:s.timezone,day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})} · {s.method}</Text><StatusBadge tone={s.cancelled_at?'pink':s.balance>0?'peach':'mint'} label={s.cancelled_at?'Dibatalkan':s.balance>0?'Kasbon':'Lunas'}/></View>{s.balance>0&&<Text style={ui.muted}>Sisa kasbon {rupiah(s.balance)}</Text>}</Card></Pressable>} />;
}
