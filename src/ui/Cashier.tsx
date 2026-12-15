import {useRef, useState} from 'react';
import {Alert, FlatList, SectionList, Switch, Text, View} from 'react-native';
import {scanProductBarcode} from '../adapters/camera';
import type {Store} from '../data/store';
import {addProduct, cartTotal, changeQuantity, customItem, paymentSummary} from '../domain/cart';
import {findBarcodeProduct} from '../domain/barcode';
import {nominal, quantity, rupiah} from '../domain/money';
import type {CartItem, Method, Product} from '../domain/types';
import {CustomerPicker} from './Customers';
import {OptionField} from './OptionField';
import {groupProducts, categoryTone} from '../domain/productGroups';
import {CategoryHeader} from './CategoryHeader';
import {searchCustomProducts} from '../domain/productSearch';
import {VoiceOrderSheet, type CustomPrefill, type VoiceSelection} from './VoiceOrderSheet';
import {Button, Card, Chip, IconButton, IconTile, colors, CurrencyField, Empty, Field, MoneyLine, Page, Sheet, showError, ui} from './shared';

function ProductPicker({store,onChoose,onClose}:{store:Store;onChoose:(p:Product)=>void;onClose:()=>void}) {
  const [search,setSearch]=useState('');
  return <Sheet title="Pilih produk" onClose={onClose}><SectionList sections={groupProducts(store.products(search))} stickySectionHeadersEnabled={false} keyExtractor={p=>p.id} keyboardShouldPersistTaps="handled" contentContainerStyle={[ui.page,ui.compactList]}
    ListHeaderComponent={<Field label="Cari produk" value={search} onChangeText={setSearch} placeholder="Nama, kode, atau barcode" />}
    ListEmptyComponent={<Empty title="Produk tidak ditemukan" body="Tambahkan dari menu Produk atau gunakan produk custom di kasir." />}
    renderSectionHeader={({section})=><CategoryHeader name={section.title} count={section.data.length}/>}
    renderItem={({item:p})=><Card style={[ui.compactCard,{borderLeftWidth:4,borderLeftColor:categoryTone(p.category).borderColor}]}><View style={ui.between}><View style={ui.fill}><Text style={ui.productName}>{p.name}</Text><Text style={ui.productPrice}>{rupiah(p.price)} / {p.unit}</Text></View><IconButton icon="plus" label={`Tambah ${p.name}`} onPress={()=>onChoose(p)}/></View><Text style={ui.muted}>{p.code} · {p.category}</Text></Card>} /></Sheet>;
}
function CustomForm({store,initial,onAdd,onUse,onClose}:{store:Store;initial?:CustomPrefill;onAdd:(item:CartItem)=>void;onUse:(p:Product,count:number)=>boolean;onClose:()=>void}) {
  const [name,setName]=useState(initial?.name??''),[price,setPrice]=useState(''),[qty,setQty]=useState(initial?.qty??'1');
  const [unit,setUnit]=useState(initial?.unit??'pcs'),[category,setCategory]=useState('Umum');
  const matches=searchCustomProducts(store.products('',true),name);
  const exactMatch=matches.some(p=>p.name.trim().toLocaleLowerCase('id-ID')===name.trim().toLocaleLowerCase('id-ID'));
  function addDifferent() {
    try {onAdd(customItem(store.id(),name,price,qty,unit,category));onClose();}catch(e){showError(e);}
  }
  function add() {
    try {
      customItem('validate',name,price,qty,unit,category);
      if(exactMatch) Alert.alert('Nama produk sudah ada','Gunakan produk katalog di hasil pencarian, atau buat produk berbeda tanpa mengubah produk lama.',[{text:'Kembali',style:'cancel'},{text:'Buat produk berbeda',onPress:addDifferent}]);
      else addDifferent();
    }catch(e){showError(e);}
  }
  return <Sheet title="Produk custom" onClose={onClose}><Page>
    <Text style={ui.muted}>Cari produk terlebih dahulu. Jika belum tersedia, isi harga untuk membuat produk baru saat transaksi berhasil.</Text>
    <Field icon="search" label="Cari atau ketik nama produk" value={name} onChangeText={setName} placeholder="Nama, kode, atau barcode" />
    <Field label="Jumlah produk custom" value={qty} onChangeText={setQty} keyboardType="number-pad" maxLength={7} />
    {!!name.trim()&&<View style={{gap:8}}><Text accessibilityRole="header" style={ui.heading}>Produk yang sudah tersedia</Text>
      <Text accessibilityLiveRegion="polite" style={ui.muted}>{matches.length?`${matches.length} produk cocok. Pilih untuk memakai harga katalog dan jumlah di atas.`:'Produk belum ditemukan. Isi detail produk baru di bawah.'}</Text>
      {matches.slice(0,5).map(p=><Card key={p.id} style={[ui.compactCard,{borderLeftWidth:4,borderLeftColor:categoryTone(p.category).borderColor}]}><Text style={ui.productName}>{p.name}</Text><Text style={ui.muted}>{p.code} · {p.category}{p.active?'':' · Nonaktif'}</Text><Text style={ui.productPrice}>{rupiah(p.price)} / {p.unit}</Text><Button title="Gunakan produk ini" disabled={!p.active} variant="secondary" onPress={()=>{
        try {if(onUse(p,quantity(nominal(qty))))onClose();}catch(e){showError(e);}
      }}/></Card>)}
      {matches.length>5&&<Text style={ui.muted}>Menampilkan 5 produk teratas. Ketik lebih lengkap untuk mempersempit pencarian.</Text>}
    </View>}
    <Text accessibilityRole="header" style={ui.heading}>Detail produk baru</Text>
    {exactMatch&&<Text style={ui.error}>Nama produk sudah ada. Pilih produk di atas jika barangnya sama.</Text>}
    <CurrencyField label="Harga produk custom (Rp)" value={price} onChangeText={setPrice} placeholder="10.000" />
    <OptionField label="Kategori" value={category} onChange={setCategory} options={store.categories()} />
    <OptionField label="Satuan" value={unit} onChange={setUnit} options={store.units()} />
    {name.trim() && category.trim() ? <Text style={ui.muted}>Kode/barcode awal: {store.nextProductCode(category,name)}. Ditentukan ulang saat transaksi disimpan jika ada bentrok.</Text> : null}
    <Button icon="plus" title={exactMatch?'Buat produk berbeda':'Tambah produk baru ke keranjang'} onPress={add} />
    </Page></Sheet>;
}
function QuantityForm({item,onSave,onClose}:{item:CartItem;onSave:(qty:number)=>void;onClose:()=>void}) {
  const [qty,setQty]=useState(String(item.qty));
  return <Sheet title="Ubah jumlah" onClose={onClose}><Page><Text style={ui.heading}>{item.name}</Text><Field label="Jumlah barang" value={qty} onChangeText={setQty} keyboardType="number-pad" maxLength={7} /><Button icon="check" title="Simpan jumlah" onPress={()=>{try{onSave(quantity(nominal(qty)));onClose();}catch(e){showError(e);}}} /></Page></Sheet>;
}
function PaymentForm({store,cart,checkoutKey,onComplete,onClose,onChanged}:{store:Store;cart:CartItem[];checkoutKey:()=>string;onComplete:(id:string)=>void;onClose:()=>void;onChanged:()=>void}) {
  const total=cartTotal(cart);
  const [amount,setAmount]=useState(String(total)),[method,setMethod]=useState<Method>('Tunai'),[customerId,setCustomerId]=useState<string|null>(null),[pickCustomer,setPickCustomer]=useState(false),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false);
  const submitted=useRef(false);
  let summary:ReturnType<typeof paymentSummary>|undefined,error='';
  try{summary=paymentSummary(total,amount,method);}catch(e){error=(e as Error).message;}
  const customer=store.customers().find(c=>c.id===customerId);
  const canSave=!!summary && (summary.debt===0 || !!customer) && (method==='Tunai' || summary.paid===0 || confirmed);
  function save() {
    if(submitted.current || !summary || !canSave) return;
    submitted.current=true;setBusy(true);
    try {
      const id=store.checkout(checkoutKey(),cart,customerId,summary.tendered,method);
      onComplete(id);
    } catch(e){showError(e);submitted.current=false;setBusy(false);}
  }
  function confirmPayment() {
    if(!summary || !canSave || submitted.current) return;
    Alert.alert('Simpan transaksi?',`${rupiah(total)} melalui ${method}.${summary.debt>0 ? `\nKasbon ${rupiah(summary.debt)} untuk ${customer?.name}.` : ''}${summary.change>0 ? `\nKembalian ${rupiah(summary.change)}.` : ''}`, [{text:'Periksa lagi',style:'cancel'},{text:'Simpan transaksi',onPress:save}]);
  }
  return <Sheet title="Pembayaran" onClose={onClose} busy={busy}><Page>
    <Card><MoneyLine label="Total belanja" value={total} strong /><Text style={ui.muted}>{cart.reduce((sum,item)=>sum+item.qty,0)} barang · {cart.length} baris</Text></Card>
    <Text style={ui.label}>Metode pembayaran</Text><View style={ui.wrap}>{(['Tunai','Transfer','QRIS'] as const).map(m=><Chip key={m} title={m} icon={m==='Tunai'?'wallet':m==='Transfer'?'card':'qr'} active={method===m} onPress={()=>{if(!busy){setMethod(m);setConfirmed(false);}}} />)}</View>
    <CurrencyField label={method==='Tunai' ? 'Uang diterima (Rp)' : 'Nominal diterima (Rp)'} value={amount} onChangeText={value=>{setAmount(value);setConfirmed(false);}} editable={!busy} allowZero />
    <Text style={ui.muted}>Isi 0 untuk kasbon penuh. Isi sebagian total untuk kasbon sebagian.</Text>
    <View style={ui.wrap}><Button icon="wallet" title="Uang pas" variant="secondary" disabled={busy} onPress={()=>{setAmount(String(total));setConfirmed(false);}} /><Button icon="wallet" title="Kasbon penuh" variant="secondary" disabled={busy} onPress={()=>{setAmount('0');setConfirmed(false);}} /></View>
    {error ? <Text style={ui.error}>{error}</Text> : summary && <Card><MoneyLine label="Dibayar" value={summary.paid} /><MoneyLine label="Kembalian" value={summary.change} /><MoneyLine label="Sisa kasbon transaksi ini" value={summary.debt} strong /></Card>}
    <Card><Text style={ui.label}>Pelanggan{summary?.debt ? ' · wajib untuk kasbon' : ' · opsional'}</Text><Text style={ui.heading}>{customer?.name ?? 'Pelanggan umum'}</Text>{customer && <><Text style={ui.muted}>Pelanggan #{customer.id.slice(-6).toUpperCase()}</Text><MoneyLine label="Kasbon sebelumnya" value={customer.balance} /></>}<Button title={customer ? 'Ganti pelanggan' : 'Pilih pelanggan'} variant="secondary" disabled={busy} onPress={()=>setPickCustomer(true)} />{customer && <Button title="Tanpa pelanggan" variant="secondary" disabled={busy} onPress={()=>setCustomerId(null)} />}</Card>
    {!!summary?.debt && !customer && <Text style={ui.error}>Pilih pelanggan sebelum menyimpan kasbon.</Text>}
    {method!=='Tunai' && (summary?.paid ?? 0)>0 && <Card><Text style={ui.muted}>Periksa pembayaran {method} secara manual. Aplikasi tidak memverifikasi pembayaran melalui penyedia.</Text><View style={ui.between}><Text style={[ui.text,ui.fill]}>Pembayaran sudah diterima</Text><Switch accessibilityLabel="Pembayaran sudah diterima" value={confirmed} disabled={busy} onValueChange={setConfirmed} /></View></Card>}
    <Button icon="check" title={busy ? 'Menyimpan…' : 'Simpan transaksi'} disabled={!canSave || busy} onPress={confirmPayment} />
  </Page>{pickCustomer && <CustomerPicker store={store} onClose={()=>setPickCustomer(false)} onChanged={onChanged} onSelect={id=>{setCustomerId(id);setPickCustomer(false);}} />}</Sheet>;
}
export function Cashier({store,cart,onCart,checkoutKey,onComplete,onChanged}:{store:Store;cart:CartItem[];onCart:(cart:CartItem[])=>void;checkoutKey:()=>string;onComplete:(id:string)=>void;onChanged:()=>void}) {
  const [picker,setPicker]=useState(false),[custom,setCustom]=useState(false),[customPrefill,setCustomPrefill]=useState<CustomPrefill>(),[voice,setVoice]=useState(false),[voiceInitial,setVoiceInitial]=useState(''),[voiceAutoListen,setVoiceAutoListen]=useState(true),[payment,setPayment]=useState(false),[edit,setEdit]=useState<CartItem>(),[scanning,setScanning]=useState(false);
  const scanLock=useRef(false);
  function add(p:Product,count=1) {try{onCart(addProduct(cart,p,store.id(),count));setPicker(false);return true;}catch(e){showError(e);return false;}}
  function addVoiceSelections(selections:VoiceSelection[],remainingText:string) {
    try {
      let next=cart;
      for(const item of selections) next=addProduct(next,item.product,store.id(),item.qty);
      onCart(next);
      if(!remainingText) {setVoice(false);setVoiceInitial('');}
      return true;
    }catch(e){showError(e);return false;}
  }
  function openCustomFromVoice(prefill:CustomPrefill,remainingText:string) {
    setVoice(false);
    setVoiceInitial(remainingText);
    setVoiceAutoListen(false);
    setCustomPrefill(prefill);
    setCustom(true);
  }
  function closeCustom() {
    setCustom(false);
    setCustomPrefill(undefined);
    if(voiceInitial) setVoice(true);
  }
  async function scan() {
    if(scanLock.current) return;
    scanLock.current=true;setScanning(true);
    try{
      const barcode=await scanProductBarcode();if(!barcode)return;
      const p=findBarcodeProduct(store.productsForBarcode(barcode),barcode);
      if(p) add(p);
      else Alert.alert('Barcode belum terdaftar','Gunakan produk custom untuk transaksi ini. Barcode dapat dilengkapi kemudian dari menu Produk.',[{text:'Batal',style:'cancel'},{text:'Produk custom',onPress:()=>setCustom(true)}]);
    }catch(e){showError(e);}finally{scanLock.current=false;setScanning(false);}
  }
  function addCustom(item:CartItem) {
    if(cart.length>=500) throw new Error('Maksimal 500 baris per transaksi.');
    const next=[...cart,item];cartTotal(next);onCart(next);
  }
  return <View style={ui.fill}><FlatList data={cart} keyExtractor={item=>item.key} contentContainerStyle={ui.page} keyboardShouldPersistTaps="handled"
    ListHeaderComponent={<View style={{gap:14}}><View style={ui.between}><Text style={ui.title}>Kasir</Text><Text style={{color:colors.primary,fontWeight:'700',backgroundColor:colors.lavender,paddingHorizontal:12,paddingVertical:7,borderRadius:12,fontSize:12}}>{cart.length} baris</Text></View><View style={ui.row}><View style={ui.fill}><Button fitLabel icon="package" title="Pilih produk" onPress={()=>setPicker(true)} /></View><View style={ui.fill}><Button fitLabel icon="mic" title="Catat suara" onPress={()=>{setVoiceInitial('');setVoiceAutoListen(true);setVoice(true);}} /></View></View><View style={ui.row}><View style={ui.fill}><Button fitLabel icon="edit" title="Produk custom" variant="secondary" onPress={()=>{setVoiceInitial('');setCustomPrefill(undefined);setCustom(true);}} /></View><View style={ui.fill}><Button fitLabel icon="scan" title={scanning ? 'Membuka kamera…' : 'Scan barcode'} variant="secondary" disabled={scanning} onPress={scan} /></View></View></View>}
    ListEmptyComponent={<Empty icon="cart" title="Keranjang masih kosong" body="Pilih produk katalog, catat dengan suara, atau tulis produk custom." />}
    renderItem={({item})=><Card><View style={ui.between}><View style={[ui.row,ui.fill]}><IconTile icon="package" tone={item.productId?'mint':'peach'} size={38}/><Text style={[ui.heading,ui.fill]}>{item.name}</Text></View><Text style={ui.price}>{rupiah(item.price*item.qty)}</Text></View><Text style={ui.muted}>{rupiah(item.price)} / {item.unit}{item.productId ? '' : ' · Produk baru'}</Text><View style={ui.between}><View style={[ui.row,ui.fill]}><Button title="−" label={`Kurangi ${item.name}`} variant="secondary" disabled={item.qty===1} onPress={()=>{try{onCart(changeQuantity(cart,item.key,item.qty-1));}catch(e){showError(e);}}} /><Button title={`${item.qty} ${item.unit}`} variant="secondary" onPress={()=>setEdit(item)} /><Button title="+" label={`Tambah jumlah ${item.name}`} variant="secondary" onPress={()=>{try{onCart(changeQuantity(cart,item.key,item.qty+1));}catch(e){showError(e);}}} /></View><IconButton icon="trash" label={`Hapus ${item.name}`} onPress={()=>onCart(cart.filter(i=>i.key!==item.key))}/></View></Card>} />
    <View style={[ui.card,{borderRadius:26,marginHorizontal:16,marginTop:4,marginBottom:6,padding:16}]}><MoneyLine label="Total" value={cartTotal(cart)} strong /><View style={ui.row}><View style={ui.fill}><Button fitLabel icon="trash" title="Kosongkan" variant="secondary" disabled={!cart.length} onPress={()=>Alert.alert('Kosongkan keranjang?','Produk custom yang belum dibayar tidak akan masuk katalog.',[{text:'Batal',style:'cancel'},{text:'Kosongkan',style:'destructive',onPress:()=>onCart([])}])} /></View><View style={ui.fill}><Button fitLabel icon="arrow" title="Lanjut bayar" disabled={!cart.length} onPress={()=>setPayment(true)} /></View></View></View>
    {picker && <ProductPicker store={store} onChoose={add} onClose={()=>setPicker(false)} />}
    {voice && <VoiceOrderSheet store={store} initialText={voiceInitial} autoListen={voiceAutoListen} onAddItems={addVoiceSelections} onCustom={openCustomFromVoice} onClose={()=>{setVoice(false);setVoiceInitial('');}} />}
    {custom && <CustomForm store={store} initial={customPrefill} onAdd={addCustom} onUse={add} onClose={closeCustom} />}
    {edit && <QuantityForm item={edit} onClose={()=>setEdit(undefined)} onSave={qty=>onCart(changeQuantity(cart,edit.key,qty))} />}
    {payment && <PaymentForm store={store} cart={cart} checkoutKey={checkoutKey} onChanged={onChanged} onClose={()=>setPayment(false)} onComplete={id=>{setPayment(false);onComplete(id);}} />}
  </View>;
}
