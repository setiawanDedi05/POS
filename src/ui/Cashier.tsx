import {useEffect, useRef, useState} from 'react';
import {Alert, BackHandler, FlatList, Pressable, SectionList, StyleSheet, Switch, Text, View} from 'react-native';
import {Icon, type IconName} from './Icon';
import {SwipeReveal} from './SwipeReveal';
import {ConfirmationDialog} from './ConfirmationDialog';
import {scanProductBarcode} from '../adapters/camera';
import type {Store} from '../data/store';
import {addProduct, cartTotal, changeQuantity, customItem, paymentSummary} from '../domain/cart';
import {findBarcodeProduct} from '../domain/barcode';
import {nominal, quantity, rupiah} from '../domain/money';
import type {CartItem, Method, Product} from '../domain/types';
import {CustomerPicker} from './Customers';
import {OptionField} from './OptionField';
import {groupProducts} from '../domain/productGroups';
import {CategoryHeader} from './CategoryHeader';
import {searchCustomProducts} from '../domain/productSearch';
import {VoiceOrderSheet, type CustomPrefill, type VoiceSelection} from './VoiceOrderSheet';
import {Button, Card, Chip, IconButton, colors, CurrencyField, Empty, Field, MoneyLine, Page, Sheet, showError, ui} from './shared';

function ProductPicker({store,onChoose,onClose}:{store:Store;onChoose:(p:Product)=>void;onClose:()=>void}) {
  const [search,setSearch]=useState('');
  return <Sheet title="Pilih produk" onClose={onClose}><SectionList sections={groupProducts(store.products(search))} stickySectionHeadersEnabled={false} keyExtractor={p=>p.id} keyboardShouldPersistTaps="handled" contentContainerStyle={[ui.page,ui.compactList]}
    ListHeaderComponent={<Field label="Cari produk" value={search} onChangeText={setSearch} placeholder="Nama, kode, atau barcode" />}
    ListEmptyComponent={<Empty title="Produk tidak ditemukan" body="Tambahkan dari menu Produk atau gunakan produk custom di kasir." />}
    renderSectionHeader={({section})=><CategoryHeader name={section.title} count={section.data.length}/>}
    renderItem={({item:p})=><Card style={ui.compactCard}><View style={ui.between}><View style={ui.fill}><Text style={ui.productName}>{p.name}</Text><Text style={ui.productPrice}>{rupiah(p.price)} / {p.unit}</Text></View><IconButton icon="plus" label={`Tambah ${p.name}`} onPress={()=>onChoose(p)}/></View><Text style={ui.muted}>{p.code} · {p.category}</Text></Card>} /></Sheet>;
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
      {matches.slice(0,5).map(p=><Card key={p.id} style={ui.compactCard}><Text style={ui.productName}>{p.name}</Text><Text style={ui.muted}>{p.code} · {p.category}{p.active?'':' · Nonaktif'}</Text><Text style={ui.productPrice}>{rupiah(p.price)} / {p.unit}</Text><Button title="Gunakan produk ini" disabled={!p.active} variant="secondary" onPress={()=>{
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
    <Card tone="lavender"><Text style={ui.label}>Total belanja</Text><Text style={[ui.price,{fontSize:30}]}>{rupiah(total)}</Text><Text style={ui.muted}>{cart.reduce((sum,item)=>sum+item.qty,0)} barang · {cart.length} baris</Text></Card>
    <Text style={ui.label}>Metode pembayaran</Text><View style={ui.wrap}>{(['Tunai','Transfer','QRIS'] as const).map(m=><Chip key={m} title={m} icon={m==='Tunai'?'wallet':m==='Transfer'?'card':'qr'} active={method===m} onPress={()=>{if(!busy){setMethod(m);setConfirmed(false);}}} />)}</View>
    <CurrencyField label={method==='Tunai' ? 'Uang diterima (Rp)' : 'Nominal diterima (Rp)'} value={amount} onChangeText={value=>{setAmount(value);setConfirmed(false);}} editable={!busy} allowZero />
    <Text style={ui.muted}>Isi 0 untuk kasbon penuh. Isi sebagian total untuk kasbon sebagian.</Text>
    <View style={ui.wrap}><Button icon="wallet" title="Uang pas" variant="secondary" disabled={busy} onPress={()=>{setAmount(String(total));setConfirmed(false);}} /><Button icon="wallet" title="Kasbon penuh" variant="secondary" disabled={busy} onPress={()=>{setAmount('0');setConfirmed(false);}} /></View>
    {error ? <Text style={ui.error}>{error}</Text> : summary && <Card><MoneyLine label="Dibayar" value={summary.paid} /><MoneyLine label="Kembalian" value={summary.change} /><MoneyLine label="Sisa kasbon transaksi ini" value={summary.debt} strong /></Card>}
    <Card><Text style={ui.label}>Pelanggan{summary?.debt ? ' · wajib untuk kasbon' : ' · opsional'}</Text><Text style={ui.heading}>{customer?.name ?? 'Pelanggan umum'}</Text>{customer && <><Text style={ui.muted}>Pelanggan #{customer.id.slice(-6).toUpperCase()}</Text><MoneyLine label="Kasbon sebelumnya" value={customer.balance} /></>}<Button title={customer ? 'Ganti pelanggan' : 'Pilih pelanggan'} variant="secondary" disabled={busy} onPress={()=>setPickCustomer(true)} />{customer && <Button title="Tanpa pelanggan" variant="secondary" disabled={busy} onPress={()=>setCustomerId(null)} />}</Card>
    {!!summary?.debt && !customer && <Text style={ui.error}>Pilih pelanggan sebelum menyimpan kasbon.</Text>}
    {method!=='Tunai' && (summary?.paid ?? 0)>0 && <Card><Text style={ui.muted}>Periksa pembayaran {method} secara manual. Aplikasi tidak memverifikasi pembayaran melalui penyedia.</Text><View style={ui.between}><Text style={[ui.text,ui.fill]}>Pembayaran sudah diterima</Text><Switch trackColor={{false:colors.border,true:colors.primary}} thumbColor={colors.white} accessibilityLabel="Pembayaran sudah diterima" value={confirmed} disabled={busy} onValueChange={setConfirmed} /></View></Card>}
    <Button icon="check" title={busy ? 'Menyimpan…' : 'Simpan transaksi'} disabled={!canSave || busy} onPress={confirmPayment} />
  </Page>{pickCustomer && <CustomerPicker store={store} onClose={()=>setPickCustomer(false)} onChanged={onChanged} onSelect={id=>{setCustomerId(id);setPickCustomer(false);}} />}</Sheet>;
}
export function Cashier({store,cart,onCart,checkoutKey,onComplete,onChanged}:{store:Store;cart:CartItem[];onCart:(cart:CartItem[])=>void;checkoutKey:()=>string;onComplete:(id:string)=>void;onChanged:()=>void}) {
  const [picker,setPicker]=useState(false),[custom,setCustom]=useState(false),[customPrefill,setCustomPrefill]=useState<CustomPrefill>(),[voice,setVoice]=useState(false),[voiceInitial,setVoiceInitial]=useState(''),[voiceAutoListen,setVoiceAutoListen]=useState(true),[payment,setPayment]=useState(false),[edit,setEdit]=useState<CartItem>(),[scanning,setScanning]=useState(false);
  const [confirmClear,setConfirmClear]=useState(false);
  const [actionsOpen,setActionsOpen]=useState(false),[swipe,setSwipe]=useState<string>(),[footerHeight,setFooterHeight]=useState(96);
  const scanLock=useRef(false);
  useEffect(()=>{
    if(!actionsOpen&&!swipe)return;
    const subscription=BackHandler.addEventListener('hardwareBackPress',()=>{setActionsOpen(false);setSwipe(undefined);return true;});
    return ()=>subscription.remove();
  },[actionsOpen,swipe]);
  function clearCart() {setConfirmClear(true);}
  function change(item:CartItem,qty:number) {try{onCart(changeQuantity(cart,item.key,qty));}catch(e){showError(e);}}
  const actions:{title:string;icon:IconName;right:number;bottom:number;run:()=>void;disabled?:boolean}[]=[
    {title:'Pilih produk',icon:'package',right:112,bottom:12,run:()=>setPicker(true)},
    {title:'Catat suara',icon:'mic',right:96,bottom:72,run:()=>{setVoiceInitial('');setVoiceAutoListen(true);setVoice(true);}},
    {title:'Custom',icon:'edit',right:52,bottom:104,run:()=>{setVoiceInitial('');setCustomPrefill(undefined);setCustom(true);}},
    {title:scanning?'Membuka kamera…':'Scan',icon:'scan',right:0,bottom:116,run:()=>{void scan();},disabled:scanning},
  ];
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
  return <View style={[ui.fill,{backgroundColor:'#FAF7FF'}]}>
    <FlatList data={cart} keyExtractor={item=>item.key} contentContainerStyle={cash.page} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} importantForAccessibility={actionsOpen?'no-hide-descendants':'auto'}
      ListHeaderComponent={<View style={[ui.between,{marginBottom:2}]}><Text style={cash.title}>Kasir</Text><Text style={cash.count}>{cart.length} barang</Text></View>}
      ListEmptyComponent={<View style={cash.empty}><View style={cash.emptyIcon}><Icon name="cart" size={42} color="#6416C8"/></View><Text style={cash.emptyTitle}>Keranjang masih kosong</Text><Text style={cash.emptyBody}>Pilih produk katalog, catat dengan suara, atau tulis produk custom.</Text></View>}
      renderItem={({item})=><SwipeReveal open={swipe===item.key} onOpen={()=>setSwipe(item.key)} onClose={()=>setSwipe(undefined)} label={`Hapus ${item.name}`} onAction={()=>{onCart(cart.filter(i=>i.key!==item.key));setSwipe(undefined);}}>
        <View style={cash.product}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Aksi ${item.name}`} accessibilityHint="Tampilkan tombol hapus produk" onPress={()=>setSwipe(swipe===item.key?undefined:item.key)} style={cash.thumbnail}><Icon name="package" size={30} color="#7720DE"/></Pressable>
          <View style={{flex:1,gap:2}}><Text numberOfLines={2} style={cash.name}>{item.name}</Text><Text style={cash.description}>{rupiah(item.price)}/{item.unit}{item.productId?'':' · Baru'}</Text><Text style={cash.unitPrice}>{rupiah(item.price)}</Text></View>
          <View style={{alignItems:'flex-end',gap:2}}><View style={cash.quantity}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Kurangi ${item.name}`} accessibilityState={{disabled:item.qty===1}} disabled={item.qty===1} onPress={()=>change(item,item.qty-1)} style={[cash.quantityButton,item.qty===1&&{opacity:0.35}]}><Icon name="minus" size={22} color="#7500ED"/></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Ubah jumlah ${item.name}, ${item.qty} ${item.unit}`} onPress={()=>setEdit(item)} style={cash.quantityButton}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.55} style={cash.quantityText}>{item.qty}</Text></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Tambah jumlah ${item.name}`} onPress={()=>change(item,item.qty+1)} style={cash.quantityButton}><Icon name="plus" size={22} color="#7500ED"/></Pressable>
          </View><Text style={cash.subtotal}>{rupiah(item.price*item.qty)}</Text></View>
        </View>
      </SwipeReveal>}/>
    <View onLayout={event=>setFooterHeight(event.nativeEvent.layout.height)} style={cash.footer} importantForAccessibility={actionsOpen?'no-hide-descendants':'auto'}>
      <SwipeReveal open={swipe==='payment'} disabled={!cart.length} onOpen={()=>setSwipe('payment')} onClose={()=>setSwipe(undefined)} label="Kosongkan keranjang" onAction={clearCart}>
        <View style={cash.payment}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Total pembayaran ${rupiah(cartTotal(cart))}, tampilkan Kosongkan keranjang`} accessibilityHint="Geser panel ke kiri atau ketuk untuk menampilkan aksi Kosongkan" disabled={!cart.length} onPress={()=>setSwipe(swipe==='payment'?undefined:'payment')} style={{flex:1,gap:3,minHeight:48,justifyContent:'center'}}><Text style={cash.paymentLabel}>Total pembayaran</Text><Text adjustsFontSizeToFit numberOfLines={1} minimumFontScale={0.5} style={cash.total}>{rupiah(cartTotal(cart))}</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Lanjut bayar" accessibilityState={{disabled:!cart.length}} disabled={!cart.length} onPress={()=>{setSwipe(undefined);setPayment(true);}} style={[cash.payButton,!cart.length&&{opacity:0.4}]}><Icon name="wallet" size={23} color="#FFFFFF"/><Text style={cash.payText}>Lanjut bayar</Text></Pressable>
        </View>
      </SwipeReveal>
    </View>
    {actionsOpen&&<Pressable accessibilityRole="button" accessibilityLabel="Tutup menu aksi kasir" onPress={()=>setActionsOpen(false)} style={StyleSheet.absoluteFill}/>}
    <View accessibilityViewIsModal={actionsOpen} style={{position:'absolute',right:24,bottom:footerHeight+24,width:60,height:60}}>
      {actionsOpen&&actions.map(action=><Pressable key={action.icon} accessibilityRole="button" accessibilityLabel={action.title} accessibilityState={{disabled:!!action.disabled}} disabled={action.disabled} onPress={()=>{setActionsOpen(false);setSwipe(undefined);action.run();}} style={({pressed})=>[cash.radial,{right:action.right,bottom:action.bottom},pressed&&ui.pressed,action.disabled&&ui.disabled]}><Icon name={action.icon} size={25} color="#7500ED"/></Pressable>)}
      <Pressable accessibilityRole="button" accessibilityLabel={actionsOpen?'Tutup aksi kasir':'Buka aksi kasir'} accessibilityState={{expanded:actionsOpen}} onPress={()=>{setSwipe(undefined);setActionsOpen(!actionsOpen);}} style={({pressed})=>[cash.fab,pressed&&ui.pressed]}><Icon name={actionsOpen?'close':'plus'} size={32} color="#FFFFFF"/></Pressable>
    </View>
    {confirmClear&&<ConfirmationDialog title="Kosongkan keranjang?" message="Semua barang akan dikeluarkan dari keranjang. Produk custom yang belum dibayar belum tersimpan ke katalog." summary={`${cart.length} jenis produk · ${cart.reduce((sum,item)=>sum+item.qty,0)} barang\nTotal ${rupiah(cartTotal(cart))}`} confirmLabel="Ya, kosongkan" destructive onCancel={()=>setConfirmClear(false)} onConfirm={()=>{onCart([]);setSwipe(undefined);setConfirmClear(false);}}/>}
    {picker && <ProductPicker store={store} onChoose={add} onClose={()=>setPicker(false)} />}
    {voice && <VoiceOrderSheet store={store} initialText={voiceInitial} autoListen={voiceAutoListen} onAddItems={addVoiceSelections} onCustom={openCustomFromVoice} onClose={()=>{setVoice(false);setVoiceInitial('');}} />}
    {custom && <CustomForm store={store} initial={customPrefill} onAdd={addCustom} onUse={add} onClose={closeCustom} />}
    {edit && <QuantityForm item={edit} onClose={()=>setEdit(undefined)} onSave={qty=>onCart(changeQuantity(cart,edit.key,qty))} />}
    {payment && <PaymentForm store={store} cart={cart} checkoutKey={checkoutKey} onChanged={onChanged} onClose={()=>setPayment(false)} onComplete={id=>{setPayment(false);onComplete(id);}} />}
  </View>;
}

const cash=StyleSheet.create({
  page:{padding:14,paddingTop:17,paddingBottom:100,gap:4},title:{fontSize:26,lineHeight:34,fontWeight:'800',color:'#141026'},count:{fontSize:14,lineHeight:20,fontWeight:'700',color:'#0B9C48',backgroundColor:'#E4F5EC',paddingHorizontal:15,paddingVertical:7,borderRadius:22},
  empty:{minHeight:224,borderRadius:18,borderWidth:1,borderColor:'#E9E0FA',backgroundColor:'#FDFBFF',padding:24,alignItems:'center',gap:16},emptyIcon:{width:72,height:72,borderRadius:22,backgroundColor:'#F0E8FF',alignItems:'center',justifyContent:'center'},emptyTitle:{fontSize:19,lineHeight:25,fontWeight:'700',color:'#141026',textAlign:'center'},emptyBody:{fontSize:14,lineHeight:23,color:'#777080',textAlign:'center'},
  product:{minHeight:84,borderRadius:18,borderWidth:1,borderColor:'#EDE5FA',backgroundColor:'#FDFBFF',paddingHorizontal:12,paddingVertical:6,flexDirection:'row',alignItems:'center',gap:10},thumbnail:{width:48,height:56,borderRadius:12,backgroundColor:'#FFFFFF',alignItems:'center',justifyContent:'center'},name:{fontSize:14,lineHeight:16,fontWeight:'700',color:'#141026'},description:{fontSize:11,lineHeight:13,color:'#777080'},unitPrice:{fontSize:16,lineHeight:20,fontWeight:'700',color:'#7500ED',fontVariant:['tabular-nums']},subtotal:{fontSize:16,lineHeight:20,fontWeight:'700',color:'#141026',fontVariant:['tabular-nums']},
  quantity:{flexDirection:'row',borderRadius:24,borderWidth:1,borderColor:'#F0E8FF',backgroundColor:'#FCF8FF'},quantityButton:{width:48,minHeight:48,alignItems:'center',justifyContent:'center'},quantityText:{width:44,textAlign:'center',fontSize:16,fontWeight:'700',color:'#141026',fontVariant:['tabular-nums']},
  footer:{paddingHorizontal:10,paddingTop:8,paddingBottom:8},payment:{minHeight:72,borderRadius:18,backgroundColor:'#FDFBFF',padding:14,flexDirection:'row',alignItems:'center',gap:12},paymentLabel:{fontSize:11,lineHeight:16,color:'#777080'},total:{fontSize:23,lineHeight:29,fontWeight:'800',color:'#141026',fontVariant:['tabular-nums']},payButton:{minHeight:48,borderRadius:15,backgroundColor:'#7500ED',paddingHorizontal:14,flexDirection:'row',alignItems:'center',gap:8},payText:{fontSize:15,fontWeight:'700',color:'#FFFFFF'},
  fab:{width:60,height:60,borderRadius:30,backgroundColor:'#7500ED',alignItems:'center',justifyContent:'center',elevation:6,shadowColor:'#6111C7',shadowOpacity:0.2,shadowRadius:10,shadowOffset:{width:0,height:5}},radial:{position:'absolute',width:48,height:48,borderRadius:24,backgroundColor:'#FFFFFF',alignItems:'center',justifyContent:'center',elevation:4,shadowColor:'#6111C7',shadowOpacity:0.12,shadowRadius:10,shadowOffset:{width:0,height:5}},
});
