import {useRef, useState} from 'react';
import {FlatList, Pressable, Text, View} from 'react-native';
import {Icon} from './Icon';
import type {Store} from '../data/store';
import {required, rupiah} from '../domain/money';
import type {Customer} from '../domain/types';
import {Button, Card, Empty, colors, Field, MoneyLine, Page, Sheet, showError, ui} from './shared';
import {DebtPaymentForm, PaymentDetails, paymentStatus} from './Finance';

function CustomerRow({customer,onPress}:{customer:Customer;onPress:()=>void}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${customer.name}, pelanggan ${customer.id.slice(-6)}, kasbon ${rupiah(customer.balance)}`} onPress={onPress}><Card style={ui.compactCard}><View style={ui.between}><View style={[ui.row,ui.fill]}><View style={{width:44,height:44,borderRadius:16,backgroundColor:customer.balance?colors.peach:colors.mint,alignItems:'center',justifyContent:'center',borderWidth:0}}><Text style={{fontSize:21,fontWeight:'800',color:customer.balance?colors.peachInk:colors.mintInk}}>{Array.from(customer.name.trim())[0]?.toLocaleUpperCase('id-ID')}</Text></View><Text style={[ui.productName,ui.fill]}>{customer.name}</Text></View><Text style={[ui.productPrice,{flexShrink:1,textAlign:'right'}]}>{rupiah(customer.balance)}</Text><Icon name="arrow" size={16} color={colors.muted}/></View><Text style={ui.muted}>Pelanggan #{customer.id.slice(-6).toUpperCase()}</Text></Card></Pressable>;
}
export function NewCustomer({store,onSaved,onClose}:{store:Store;onSaved:(id:string)=>void;onClose:()=>void}) {
  const [name,setName]=useState(''),[error,setError]=useState(''),[separate,setSeparate]=useState(false);
  const same=store.customers().filter(c=>c.name.trim().toLocaleLowerCase('id-ID')===name.trim().toLocaleLowerCase('id-ID'));
  const saving=useRef(false);
  function save() {
    if(saving.current)return;
    try {
      required(name,'Nama pelanggan');
      if(same.length && !separate) {setError('Nama ini sudah ada. Pilih pelanggan lama atau konfirmasi membuat pelanggan berbeda.');return;}
      saving.current=true;
      const id=store.addCustomer(name);onSaved(id);onClose();
    } catch(e) {saving.current=false;showError(e);}
  }
  return <Sheet title="Tambah pelanggan" onClose={onClose}><Page>
    <Field icon="users" label="Nama pelanggan" value={name} onChangeText={value=>{setName(value);setSeparate(false);setError('');}} placeholder="Nama pelanggan" />
    {error ? <Text style={ui.error}>{error}</Text> : null}
    {same.length>0 && <><Text style={ui.heading}>Pelanggan bernama sama</Text><Text style={ui.muted}>Saldo masing-masing pelanggan tetap terpisah.</Text>{same.map(c=><CustomerRow key={c.id} customer={c} onPress={()=>{onSaved(c.id);onClose();}} />)}<Button title={separate ? 'Pelanggan berbeda dikonfirmasi' : 'Buat pelanggan berbeda'} variant="secondary" onPress={()=>setSeparate(true)} /></>}
    <Button icon="check" title="Simpan pelanggan" onPress={save} />
  </Page></Sheet>;
}
export function CustomerPicker({store,onSelect,onClose,onChanged}:{store:Store;onSelect:(id:string)=>void;onClose:()=>void;onChanged:()=>void}) {
  const [search,setSearch]=useState(''),[add,setAdd]=useState(false);
  const customers=store.customers().filter(c=>c.active && c.name.toLocaleLowerCase('id-ID').includes(search.toLocaleLowerCase('id-ID')));
  return <Sheet title="Pilih pelanggan" onClose={onClose}>
    <FlatList data={customers} keyExtractor={c=>c.id} contentContainerStyle={[ui.page,ui.compactList]} keyboardShouldPersistTaps="handled"
      ListHeaderComponent={<View style={{gap:14}}><Field label="Cari pelanggan" value={search} onChangeText={setSearch} placeholder="Nama pelanggan" /><Button icon="plus" title="Tambah pelanggan" onPress={()=>setAdd(true)} /></View>}
      ListEmptyComponent={<Empty icon="users" title="Pelanggan tidak ditemukan" body="Tambahkan pelanggan untuk mencatat kasbon." />}
      renderItem={({item})=><CustomerRow customer={item} onPress={()=>onSelect(item.id)} />} />
    {add && <NewCustomer store={store} onClose={()=>setAdd(false)} onSaved={id=>{onChanged();onSelect(id);}} />}
  </Sheet>;
}
function CustomerDetails({store,id,onClose,onChanged,onSale}:{store:Store;id:string;onClose:()=>void;onChanged:()=>void;onSale:(id:string)=>void}) {
  const customer=store.customers().find(c=>c.id===id);
  const [pay,setPay]=useState(false),[payment,setPayment]=useState<string>();
  const sales=store.sales(id),payments=store.payments(id);
  return <Sheet title={customer?.name ?? 'Pelanggan'} onClose={onClose}><Page>
    <Text style={ui.muted}>Pelanggan #{id.slice(-6).toUpperCase()}</Text><Card><MoneyLine label="Sisa kasbon" value={customer?.balance ?? 0} strong /><Button icon="wallet" title="Catat pembayaran" disabled={!customer?.balance} onPress={()=>setPay(true)} /></Card>
    <Text style={ui.heading}>Transaksi pelanggan</Text>
    {sales.length===0 ? <Empty icon="receipt" title="Belum ada transaksi" body="Transaksi pelanggan akan tampil setelah disimpan dari kasir." /> : sales.map(s=><Pressable key={s.id} accessibilityRole="button" accessibilityLabel={`Lihat transaksi ${s.number}`} onPress={()=>{onClose();onSale(s.id);}}><Card style={ui.compactCard}><Text style={ui.muted}>{new Date(s.created_at).toLocaleString('id-ID')}</Text><Text style={s.cancelled_at ? ui.error : ui.price}>{s.cancelled_at ? 'Dibatalkan' : s.balance>0 ? 'Kasbon' : 'Lunas'}</Text><MoneyLine label="Total belanja" value={s.total} /><MoneyLine label="Sisa kasbon" value={s.balance} /><Icon name="arrow" size={16}/></Card></Pressable>)}
    <Text style={ui.heading}>Riwayat pembayaran</Text>
    {payments.length===0 ? <Text style={ui.muted}>Belum ada pembayaran yang dicatat.</Text> : payments.map(p=><Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`Detail pembayaran ${rupiah(p.amount)}`} onPress={()=>setPayment(p.id)}><Card style={ui.compactCard}><Text style={ui.text}>{p.sale_id ? 'Pembayaran saat penjualan' : 'Pembayaran kasbon'}</Text><Text style={ui.muted}>{new Date(p.created_at).toLocaleString('id-ID')} · {p.method} · {paymentStatus(p)}</Text><MoneyLine label="Nominal pembayaran" value={p.amount} /><MoneyLine label="Masih berlaku" value={p.remaining} /><Icon name="arrow" size={16}/></Card></Pressable>)}
  </Page>{pay && <DebtPaymentForm store={store} customerId={id} onChanged={onChanged} onClose={()=>setPay(false)} />}{payment && <PaymentDetails store={store} id={payment} onChanged={onChanged} onClose={()=>setPayment(undefined)} />}</Sheet>;
}
export function Customers({store,onChanged,onSale}:{store:Store;onChanged:()=>void;onSale:(id:string)=>void}) {
  const [search,setSearch]=useState(''),[add,setAdd]=useState(false),[selected,setSelected]=useState<string>();
  const customers=store.customers().filter(c=>c.name.toLocaleLowerCase('id-ID').includes(search.toLocaleLowerCase('id-ID')));
  const customer=store.customers().find(c=>c.id===selected);
  return <View style={ui.fill}><FlatList data={customers} keyExtractor={c=>c.id} contentContainerStyle={[ui.page,ui.compactList]} keyboardShouldPersistTaps="handled"
    ListHeaderComponent={<View style={{gap:14}}><View style={ui.between}><Text style={ui.title}>Pelanggan</Text><Button icon="plus" title="Tambah pelanggan" onPress={()=>setAdd(true)} /></View><Field label="Cari pelanggan" value={search} onChangeText={setSearch} placeholder="Nama pelanggan" /></View>}
    ListEmptyComponent={<Empty icon="users" title="Belum ada pelanggan" body="Penjualan lunas tidak memerlukan pelanggan. Kasbon wajib memilih pelanggan." />}
    renderItem={({item})=><CustomerRow customer={item} onPress={()=>setSelected(item.id)} />} />
    {add && <NewCustomer store={store} onClose={()=>setAdd(false)} onSaved={()=>onChanged()} />}
    {customer && <CustomerDetails store={store} id={customer.id} onClose={()=>setSelected(undefined)} onChanged={onChanged} onSale={onSale} />}
  </View>;
}
