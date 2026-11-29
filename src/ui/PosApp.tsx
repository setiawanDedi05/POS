import {useEffect, useRef, useState} from 'react';
import {Alert, AppState, BackHandler, Pressable, Text, View} from 'react-native';
import type {Store} from '../data/store';
import type {CartItem} from '../domain/types';
import {localDay, rupiah} from '../domain/money';
import {Settings} from './Settings';
import {backupDue} from '../domain/backup';
import {Reports} from './Reports';
import {Cashier} from './Cashier';
import {Catalog} from './Catalog';
import {Customers} from './Customers';
import {History, SaleDetails} from './History';
import {Icon, type IconName} from './Icon';
import {clay} from './theme';
import {Button, Card, colors, IconButton, IconTile, Page, ui} from './shared';

const tabs=['Beranda','Kasir','Produk','Pelanggan','Riwayat','Laporan'] as const;
type Tab=typeof tabs[number];
const tabIcons:Record<Tab,IconName>={Beranda:'home',Kasir:'cart',Produk:'package',Pelanggan:'users',Riwayat:'history',Laporan:'chart'};

export function PosApp({store,onLock}:{store:Store;onLock:()=>void}) {
  const [tab,setTab]=useState<Tab>('Beranda'),[cart,setCart]=useState<CartItem[]>([]),[selectedSale,setSelectedSale]=useState<string>();
  const [settings,setSettings]=useState(false),[original,setOriginal]=useState(false);
  const [,setRevision]=useState(0);
  const orderKey=useRef<string|null>(null);
  const refresh=()=>setRevision(value=>value+1);
  function lock() {
    if(cart.length) Alert.alert('Kunci aplikasi?','Keranjang yang belum dibayar akan dibuang. Produk custom belum disimpan ke katalog.',[{text:'Batal',style:'cancel'},{text:'Kunci aplikasi',onPress:onLock}]);
    else onLock();
  }
  useEffect(()=>{
    const sub=BackHandler.addEventListener('hardwareBackPress',()=>{
      if(tab!=='Beranda') {setTab('Beranda');return true;}
      if(cart.length) {Alert.alert('Transaksi belum selesai','Keranjang tetap tersimpan selama aplikasi terbuka. Selesaikan transaksi atau kosongkan keranjang sebelum keluar.');return true;}
      return false;
    });return()=>sub.remove();
  },[tab,cart.length]);
  useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state==='active')refresh();});const timer=setInterval(refresh,60000);return()=>{sub.remove();clearInterval(timer);};},[]);
  function restored(){setCart([]);orderKey.current=null;setSelectedSale(undefined);setOriginal(false);refresh();setTab('Beranda');}
  function openSale(id:string){setOriginal(false);setSelectedSale(id);}
  function checkoutKey(){if(!orderKey.current)orderKey.current=store.id();return orderKey.current;}
  function complete(id:string){setCart([]);orderKey.current=null;refresh();setOriginal(true);setSelectedSale(id);setTab('Riwayat');}
  return <View style={ui.fill}>
    <View style={[ui.between,{paddingHorizontal:20,paddingTop:10,paddingBottom:14}]}>
      <View style={[ui.row,ui.fill]}><IconTile icon="store" tone="mint" size={46}/><View style={ui.fill}><Text style={{color:colors.muted,fontWeight:'700',fontSize:10,letterSpacing:1.5}}>TOKO ANDA</Text><Text numberOfLines={1} style={[ui.heading,{marginTop:3}]}>{store.setting('storeName')||'Toko saya'}</Text></View></View>
      <IconButton icon="settings" label="Pengaturan" onPress={()=>setSettings(true)}/><IconButton icon="lock" label="Kunci" onPress={lock}/>
    </View>
    <View style={ui.fill}>
      {tab==='Beranda' && <Dashboard store={store} cartCount={cart.length} onCashier={()=>setTab('Kasir')} onCatalog={()=>setTab('Produk')} onSettings={()=>setSettings(true)}/>}
      {tab==='Kasir' && <Cashier store={store} cart={cart} onCart={setCart} checkoutKey={checkoutKey} onComplete={complete} onChanged={refresh} />}
      {tab==='Produk' && <Catalog store={store} onChanged={refresh} />}
      {tab==='Pelanggan' && <Customers store={store} onChanged={refresh} onSale={openSale} />}
      {tab==='Laporan' && <Reports store={store} onSale={openSale} />}
      {tab==='Riwayat' && <History store={store} onOpen={openSale} />}
    </View>
    <View accessibilityRole="tablist" style={{...clay,backgroundColor:colors.paper,marginHorizontal:14,marginTop:4,marginBottom:8,padding:6,borderRadius:27,flexDirection:'row'}}>
      {tabs.map(t=><Pressable key={t} accessibilityRole="tab" accessibilityLabel={t} accessibilityState={{selected:tab===t}} accessibilityHint={t==='Kasir'?`${cart.length} baris di keranjang`:undefined} onPress={()=>setTab(t)} style={({pressed})=>[{flex:1,minHeight:60,alignItems:'center',justifyContent:'center',gap:5,borderRadius:20,backgroundColor:tab===t?colors.lavender:'transparent'},pressed&&ui.pressed]}>
        <View><Icon name={tabIcons[t]} size={21} color={tab===t?colors.primary:colors.muted}/>{t==='Kasir'&&cart.length>0&&<View style={{position:'absolute',right:-9,top:-6,backgroundColor:colors.primary,borderRadius:8,minWidth:16,paddingHorizontal:3,alignItems:'center'}}><Text style={{fontSize:9,color:'#fff',fontWeight:'800'}}>{cart.length>99?'99+':cart.length}</Text></View>}</View>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{maxWidth:'100%',fontSize:11,fontWeight:tab===t?'800':'500',color:tab===t?colors.primaryInk:colors.muted}}>{t}</Text>
      </Pressable>)}
    </View>
    {settings && <Settings store={store} onChanged={refresh} onRestored={restored} onClose={()=>setSettings(false)} />}
    {selectedSale && <SaleDetails store={store} id={selectedSale} original={original} onChanged={refresh} onClose={()=>setSelectedSale(undefined)} />}
  </View>;
}

function Dashboard({store,cartCount,onCashier,onCatalog,onSettings}:{store:Store;cartCount:number;onCashier:()=>void;onCatalog:()=>void;onSettings:()=>void}) {
  const today=store.sales().filter(s=>s.local_day===localDay()),customers=store.customers();
  return <Page>
    <View style={{gap:6}}><View style={ui.between}><Text style={ui.title}>Ringkasan toko</Text><View style={{flexDirection:'row',alignItems:'center',gap:5,backgroundColor:colors.mint,paddingHorizontal:10,paddingVertical:6,borderRadius:12}}><View style={{height:5,width:5,borderRadius:3,backgroundColor:colors.mintInk}}/><Text style={{fontSize:10,color:colors.mintInk,fontWeight:'700'}}>Offline</Text></View></View><Text style={ui.muted}>{new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</Text></View>
    <Card tone="lavender" style={{padding:22,gap:20,overflow:'hidden'}}>
      <View pointerEvents="none" style={{position:'absolute',right:-20,top:-40,width:160,height:160,borderRadius:80,backgroundColor:'#FFFFFF45'}}/>
      <View style={ui.between}><Text style={[ui.label,{color:colors.primaryInk}]}>Penjualan tercatat hari ini</Text><IconTile icon="chart" size={42}/></View>
      <Text adjustsFontSizeToFit minimumFontScale={0.55} numberOfLines={1} style={{fontSize:34,fontWeight:'800',letterSpacing:-1.2,color:colors.primaryInk,fontVariant:['tabular-nums']}}>{rupiah(today.reduce((sum,s)=>sum+s.total,0))}</Text>
      <View style={ui.row}><Icon name="receipt" size={16}/><Text style={{color:colors.primaryInk,fontSize:13,fontWeight:'600'}}>{today.length} transaksi</Text></View>
    </Card>
    {backupDue(store.setting('lastBackupDay'),localDay())&&<Pressable accessibilityRole="button" accessibilityLabel="Buka backup & pengaturan" onPress={onSettings} style={({pressed})=>[{...clay,borderRadius:18,backgroundColor:colors.mint,padding:13,flexDirection:'row',alignItems:'center',gap:11},pressed&&ui.pressed]}><Icon name="backup" size={24} color={colors.mintInk}/><View style={ui.fill}><Text style={{fontSize:13,fontWeight:'700',color:colors.mintInk}}>Waktunya backup data</Text><Text style={{fontSize:11,color:colors.mintInk,marginTop:2}}>Simpan salinan data hari ini</Text></View><Icon name="arrow" size={18} color={colors.mintInk}/></Pressable>}
    <Card tone="peach"><View style={ui.row}><IconTile icon="wallet" tone="peach" size={46}/><View style={ui.fill}><Text style={ui.muted}>Sisa kasbon seluruh pelanggan</Text><Text style={[ui.price,{color:colors.peachInk,fontSize:24,marginTop:4}]}>{rupiah(customers.reduce((sum,c)=>sum+c.balance,0))}</Text></View></View></Card>
    <View style={[ui.row,{alignItems:'stretch'}]}><Card tone="mint" style={ui.fill}><Icon name="package" color={colors.mintInk}/><Text style={[ui.title,{color:colors.mintInk}]}>{store.products().length}</Text><Text style={ui.muted}>Produk aktif</Text></Card><Card style={ui.fill}><Icon name="users"/><Text style={ui.title}>{customers.length}</Text><Text style={ui.muted}>Pelanggan</Text></Card></View>
    <Text style={ui.heading}>Siap melayani pelanggan?</Text><Button icon="cart" title={cartCount?`Lanjutkan keranjang (${cartCount})`:'Mulai transaksi'} onPress={onCashier}/><Button icon="package" title="Kelola produk" variant="secondary" onPress={onCatalog}/>
  </Page>;
}
