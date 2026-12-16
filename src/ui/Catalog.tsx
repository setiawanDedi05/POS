import {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Easing, Alert, Modal, FlatList, Pressable, ScrollView, Switch, Text, TextInput, useWindowDimensions, View} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import type {Store} from '../data/store';
import {nominal, rupiah} from '../domain/money';
import type {Product} from '../domain/types';
import {Button, colors, CurrencyField, Empty, Field, Page, Sheet, showError, ui} from './shared';
import {OptionField} from './OptionField';
import {ProductFiles} from './ProductFiles';
import {ProductBarcodePrint} from './ProductBarcodePrint';
import {Barcode} from './Barcode';
import {categoryTone} from '../domain/productGroups';
import {Icon} from './Icon';
import {FloatingActions, type FloatingAction} from './FloatingActions';
import {productConflict} from '../domain/productValidation';

function CategoryTab({name,count,active,width,onPress}:{name:string|null;count:number;active:boolean;width:number;onPress:()=>void}) {
  return <Pressable accessibilityRole="tab" accessibilityLabel={`Kategori ${name??'Semua'}, ${count} produk`} accessibilityState={{selected:active}} onPress={onPress} style={({pressed})=>[{width,height:72,justifyContent:'flex-end',zIndex:active?1:0},pressed&&ui.pressed]}>
    {active&&<Svg pointerEvents="none" width={width+28} height={66} viewBox={`0 0 ${width+28} 66`} style={{position:'absolute',left:-14,bottom:0}} accessible={false}>
      <Path d={`M0 66 Q14 66 14 49 V20 Q14 0.75 34 0.75 H${width-6} Q${width+14} 0.75 ${width+14} 20 V49 Q${width+14} 66 ${width+28} 66 Z`} fill="#EDE4FF"/>
      <Path d={`M0 65.25 Q14 65.25 14 49 V20 Q14 0.75 34 0.75 H${width-6} Q${width+14} 0.75 ${width+14} 20 V49 Q${width+14} 65.25 ${width+28} 65.25`} fill="none" stroke="#7028FF" strokeWidth={1.5}/>
    </Svg>}
    <View pointerEvents="none" style={{height:active?66:58,justifyContent:'center',gap:4}}>
      <Text numberOfLines={1} style={{fontSize:14,lineHeight:18,fontWeight:'700',textAlign:'center',color:active?'#6522ED':'#292531',includeFontPadding:false,paddingHorizontal:8}}>{name??'Semua'} ({count})</Text>
    </View>
  </Pressable>;
}

function NewCategory({store,onClose,onSaved}:{store:Store;onClose:()=>void;onSaved:(name:string)=>void}) {
  const [name,setName]=useState(''),[error,setError]=useState('');
  const saving=useRef(false);
  function save() {
    if(saving.current)return;
    const value=name.trim();
    if(!value){setError('Isi nama kategori.');return;}
    if(store.categories().some(c=>c.name.toLowerCase()===value.toLowerCase())){setError('Kategori sudah ada. Pilih kategori tersebut dari daftar.');return;}
    saving.current=true;
    try{store.addCategory(value);onSaved(value);}catch(e){saving.current=false;showError(e);}
  }
  return <Sheet title="Tambah kategori" onClose={onClose}><Page>
    <Field label="Nama kategori" icon="tag" value={name} onChangeText={value=>{setName(value);setError('');}} placeholder="Contoh: Produk Lokal" maxLength={160}/>
    {!!error&&<Text accessibilityLiveRegion="polite" style={ui.error}>{error}</Text>}
    <Button icon="check" title="Simpan kategori" onPress={save}/>
  </Page></Sheet>;
}

function CategoryPicker({store,products,selected,onSelect,onClose,onChanged}:{store:Store;products:Product[];selected:string|null;onSelect:(name:string|null)=>void;onClose:()=>void;onChanged:()=>void}) {
  const [search,setSearch]=useState(''),[adding,setAdding]=useState(false);
  const term=search.trim().toLowerCase();
  const categories=store.categories().filter(c=>c.name.toLowerCase().includes(term));
  const counts=new Map<string,number>();
  for(const product of products)counts.set(product.category,(counts.get(product.category)??0)+1);
  return <Sheet title="Pilih kategori" onClose={onClose}>
    <FlatList data={categories} keyExtractor={c=>c.name} keyboardShouldPersistTaps="handled" contentContainerStyle={[ui.page,ui.compactList]}
      ListHeaderComponent={<View style={{gap:12}}><Field label="Cari kategori" value={search} onChangeText={setSearch} placeholder="Nama kategori"/>
        <Button title="Semua kategori" variant={selected===null?'primary':'secondary'} onPress={()=>onSelect(null)}/>
        <Button icon="plus" title="Tambah kategori" variant="secondary" onPress={()=>setAdding(true)}/>
      </View>}
      ListEmptyComponent={<Text style={ui.muted}>Kategori tidak ditemukan. Tambahkan kategori baru.</Text>}
      renderItem={({item})=>{
        const tone=categoryTone(item.name),active=selected===item.name;
        return <Pressable accessibilityRole="button" accessibilityLabel={`Kategori ${item.name}, ${counts.get(item.name)??0} produk`} accessibilityState={{selected:active}} onPress={()=>onSelect(item.name)} style={({pressed})=>[ui.compactCard,ui.between,{minHeight:64,borderWidth:1,borderColor:active?colors.primary:colors.border,backgroundColor:active?colors.lavender:colors.paper},pressed&&ui.pressed]}>
          <View style={{padding:8,borderRadius:10,backgroundColor:tone.backgroundColor}}><Icon name="tag" size={20} color={tone.color}/></View>
          <View style={[ui.fill,{gap:2}]}><Text style={ui.productName}>{item.name}</Text><Text style={ui.muted}>{counts.get(item.name)??0} produk</Text></View>
          <Icon name={active?'check':'arrow'} size={18} color={active?colors.primary:colors.muted}/>
        </Pressable>;
      }}/>
    {adding&&<NewCategory store={store} onClose={()=>setAdding(false)} onSaved={name=>{onChanged();onSelect(name);}}/>}
  </Sheet>;
}

function ProductForm({store,product,initialCategory,onClose,onSaved}:{store:Store;product:Product|null;initialCategory?:string;onClose:()=>void;onSaved:()=>void}) {
  const [manualCode,setCode]=useState<string|null>(product?.code ?? null);
  const [name,setName]=useState(product?.name ?? '');
  const [category,setCategory]=useState(product?.category ?? initialCategory ?? 'Umum');
  const [manualBarcode,setBarcode]=useState<string|null>(product?.barcode && product.barcode!==product.code ? product.barcode : null);
  const [unit,setUnit]=useState(product?.unit ?? 'pcs');
  const [price,setPrice]=useState(product ? String(product.price) : '');
  const [active,setActive]=useState(product?.active!==0);
  const code=manualCode ?? (name.trim() && category.trim() ? store.nextProductCode(category,name,product?.id) : '');
  const conflict=productConflict(store.products('',true),{id:product?.id,name,code,barcode:manualBarcode});
  const saving=useRef(false);
  function save() {
    if(saving.current||conflict)return;
    saving.current=true;
    try {
      store.saveProduct({id:product?.id,code:manualCode ?? '',name,category,barcode:manualBarcode,unit,price:nominal(price),active:active ? 1 : 0});
      onSaved();onClose();
    } catch(e) {saving.current=false;showError(e);}
  }
  function submit() {
    if(product?.active && !active) Alert.alert('Nonaktifkan produk?','Produk tidak dapat dipilih kasir. Riwayat transaksi tetap tersedia.',[{text:'Batal',style:'cancel'},{text:'Nonaktifkan',onPress:save}]);
    else save();
  }
  return <Sheet title={product ? 'Ubah produk' : 'Tambah produk'} onClose={onClose}><Page>
    <Text accessibilityRole="header" style={ui.heading}>Info produk</Text>
    <Field icon="package" label="Nama produk" value={name} onChangeText={setName} placeholder="Contoh: Kopi susu" />
    <OptionField label="Kategori" value={category} onChange={setCategory} options={store.categories()} />
    {!!conflict&&<Text accessibilityLiveRegion="polite" style={ui.error}>{conflict}</Text>}
    <Text accessibilityRole="header" style={ui.heading}>Harga & satuan</Text>
    <CurrencyField label="Harga jual (Rp)" value={price} onChangeText={setPrice} placeholder="15.000" />
    <OptionField label="Satuan" value={unit} onChange={setUnit} options={store.units()} />
    <Text accessibilityRole="header" style={ui.heading}>Kode & barcode</Text>
    <Field icon="tag" label="Kode produk" value={code} onChangeText={value=>setCode(value.trim() ? value.toUpperCase() : null)} autoCapitalize="characters" placeholder="Otomatis dari kategori dan nama" />
    <Text style={ui.muted}>Kode otomatis memakai singkatan kategori–produk, misalnya RKK-SMPR. Jika sudah dipakai, ditambah -001, -002, dan seterusnya.</Text>
    {manualCode!==null && <Button icon="tag" title="Gunakan kode otomatis" variant="secondary" onPress={()=>setCode(null)} />}
    <Field icon="scan" label="Barcode" value={manualBarcode ?? code} onChangeText={value=>setBarcode(value.trim() ? value : null)} autoCapitalize="none" maxLength={100} placeholder="Otomatis mengikuti kode produk" />
    {manualBarcode!==null && <Button icon="scan" title="Barcode dari kode produk" variant="secondary" onPress={()=>setBarcode(null)} />}
    {!!(manualBarcode ?? code) && <Barcode value={manualBarcode ?? code} />}
    <View style={ui.between}><Text style={ui.text}>Produk aktif</Text><Switch trackColor={{false:colors.border,true:colors.primary}} thumbColor={colors.white} accessibilityLabel="Produk aktif" value={active} onValueChange={setActive} /></View>
    <Button icon="check" title="Simpan produk" disabled={!!conflict} onPress={submit} />
  </Page></Sheet>;
}
export function Catalog({store,onChanged,onBack,onCashier}:{store:Store;onChanged:()=>void;onBack:()=>void;onCashier:()=>void}) {
  const {width}=useWindowDimensions();
  const columnWidth=(width-48)/3;
  const [search,setSearch]=useState(''),[all,setAll]=useState(false),[form,setForm]=useState<Product|null|undefined>(),[printProduct,setPrintProduct]=useState<Product>(),[batchPrint,setBatchPrint]=useState(false),[manage,setManage]=useState(false);
  const products=store.products(search,all);
  const [category,setCategory]=useState<string|null>(null),[pickCategory,setPickCategory]=useState(false);
  const [toolsOpen,setToolsOpen]=useState(false);
  const [actions,setActions]=useState<string>();
  const [detail,setDetail]=useState<Product>();
  const selectedProduct=products.find(p=>p.id===actions);
  const visibleProducts=category===null?products:products.filter(p=>p.category===category);
  const transition=useRef(new Animated.Value(1)).current;
  const reduceMotion=useRef(true);
  useEffect(()=>{
    let mounted=true;
    AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(mounted)reduceMotion.current=value;}).catch(()=>{});
    const subscription=AccessibilityInfo.addEventListener('reduceMotionChanged',value=>{reduceMotion.current=value;if(value){transition.stopAnimation();transition.setValue(1);}});
    return ()=>{mounted=false;subscription.remove();transition.stopAnimation();};
  },[transition]);
  function selectCategory(name:string|null){
    setCategory(name);setPickCategory(false);setActions(undefined);
    transition.stopAnimation();
    if(reduceMotion.current){transition.setValue(1);return;}
    transition.setValue(0.65);
    Animated.timing(transition,{toValue:1,duration:220,easing:Easing.out(Easing.cubic),useNativeDriver:true}).start();
  }
  function remove(product:Product) {
    const used=store.productHasSales(product.id);
    Alert.alert('Hapus produk?',used?`${product.name} sudah pernah terjual. Produk akan dinonaktifkan agar riwayat transaksi tetap aman. Tersedia kembali melalui tampilan produk nonaktif.`:`${product.name} belum pernah terjual dan akan dihapus permanen.`,[{text:'Batal',style:'cancel'},{text:used?'Nonaktifkan':'Hapus',style:'destructive',onPress:()=>{try{store.deleteProduct(product.id);onChanged();}catch(e){showError(e);}}}]);
  }
  const tools:FloatingAction[]=[
    {title:'Tambah produk',icon:'plus',right:108,bottom:12,run:()=>setForm(null)},
    {title:'Kelola & cetak',icon:'printer',right:76,bottom:82,run:()=>setManage(true)},
    {title:'Pilih kategori produk',icon:'tag',right:8,bottom:116,run:()=>setPickCategory(true)},
  ];
  return <Animated.View style={[ui.fill,{opacity:transition,backgroundColor:'#FFFFFF'}]}>
    <View style={ui.fill} importantForAccessibility={toolsOpen?'no-hide-descendants':'auto'}>
    <View style={{height:50,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:8}}>
      <Pressable accessibilityRole="button" accessibilityLabel="Kembali ke Beranda" onPress={onBack} style={{width:48,height:48,alignItems:'center',justifyContent:'center'}}><Icon name="backSmall" size={22} color="#201C2B"/></Pressable>
      <View pointerEvents="none" style={{position:'absolute',left:64,right:64,minHeight:48,alignItems:'center',justifyContent:'center'}}><Text accessibilityRole="header" style={{fontSize:22,lineHeight:28,fontWeight:'700',color:'#201C2B',includeFontPadding:false}}>Produk</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Buka keranjang" onPress={onCashier} style={{width:64,height:48,alignItems:'center',justifyContent:'center'}}><Icon name="cart" size={24} color="#7028FF"/></Pressable>
    </View>
    <View style={{height:52,paddingHorizontal:16,flexDirection:'row',alignItems:'center',gap:8}}><Icon name="search" size={22} color="#817A8F"/><TextInput accessibilityLabel="Cari produk" value={search} onChangeText={value=>{setSearch(value);setActions(undefined);}} placeholder="Cari produk..." placeholderTextColor="#817A8F" selectionColor={colors.primary} style={{flex:1,minWidth:0,minHeight:48,fontSize:14,color:'#201C2B',padding:0}}/></View>

    <View style={{height:72,marginHorizontal:16}}><View pointerEvents="none" style={{position:'absolute',bottom:0,left:0,right:0,height:58,borderRadius:18,borderWidth:1.5,borderColor:'#DFDDE7',backgroundColor:'#EEECF3'}}/><ScrollView horizontal accessibilityRole="tablist" showsHorizontalScrollIndicator={false} contentContainerStyle={{alignItems:'flex-end'}}>{[null,...store.categories().map(c=>c.name)].map(name=><CategoryTab key={name??'all'} name={name} count={name===null?products.length:products.filter(p=>p.category===name).length} active={category===name} width={(width-32)/3} onPress={()=>selectCategory(name)}/>)}</ScrollView></View>
    <FlatList numColumns={3} columnWrapperStyle={{gap:8}} data={visibleProducts} keyExtractor={p=>p.id} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:16,paddingTop:12,paddingBottom:108,gap:11}}
      ListEmptyComponent={<Empty title={search ? 'Produk tidak ditemukan' : category ? 'Belum ada produk di kategori ini' : 'Belum ada produk'} body="Tambahkan produk di sini atau masukkan produk custom saat transaksi." />}
      renderItem={({item:p,index})=><Pressable
        accessibilityRole="button"
        accessibilityLabel={`${p.name}, ${rupiah(p.price)} per ${p.unit}${p.active?'':', Nonaktif'}`}
        accessibilityHint="Ketuk untuk detail. Tekan lama untuk aksi produk."
        accessibilityActions={[{name:'longpress',label:'Tampilkan aksi produk'}]}
        onAccessibilityAction={()=>setActions(p.id)} onPress={()=>setDetail(p)} onLongPress={()=>setActions(p.id)}
        style={({pressed})=>[{width:columnWidth,padding:7,height:155,borderWidth:1.5,borderRadius:16,borderColor:actions===p.id?'#7028FF':'#EEEBF5',backgroundColor:'#FFFFFF'},pressed&&ui.pressed]}>
        <View style={{width:76,maxWidth:'100%',height:78,borderRadius:3,padding:5,alignSelf:'center',justifyContent:'center',backgroundColor:['#F6D747','#EFA732','#F3BD51','#AF87EF','#DF443F','#8D4931','#8BC650','#DC9141','#E3B444'][index%9]}}><Text numberOfLines={2} style={{fontSize:10,lineHeight:13,fontWeight:'700',color:'#FFFFFF',includeFontPadding:false}}>{p.name.split(/\s+/)[0]}</Text></View>
        <Text numberOfLines={2} style={{fontSize:12,lineHeight:15,fontWeight:'700',color:'#201C2B',includeFontPadding:false,marginTop:8,height:30}}>{p.name}{p.active?'':' · Nonaktif'}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={{fontSize:14,lineHeight:18,fontWeight:'700',color:'#FF1530',includeFontPadding:false,marginTop:4,fontVariant:['tabular-nums']}}>{rupiah(p.price).replace(/^Rp\s+/,'Rp')}</Text>
      </Pressable>} />
    </View>
    <FloatingActions open={toolsOpen} label="aksi produk" icon="packagePlus" actions={tools} onClose={()=>setToolsOpen(false)} onToggle={()=>{setActions(undefined);setToolsOpen(!toolsOpen);}}/>
    {selectedProduct&&<Modal transparent animationType="slide" onRequestClose={()=>setActions(undefined)}><View style={{flex:1,justifyContent:'flex-end'}}><Pressable accessibilityRole="button" accessibilityLabel="Tutup aksi produk" onPress={()=>setActions(undefined)} style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#201C2B5C'}}/><View accessibilityViewIsModal style={{backgroundColor:colors.paper,borderTopLeftRadius:24,borderTopRightRadius:24,paddingHorizontal:20,paddingTop:12,paddingBottom:36,gap:0,minHeight:252}}><View style={{width:38,height:4,borderRadius:2,backgroundColor:'#BBB6C2',alignSelf:'center',marginBottom:8}}/>{([
      ['printer','Print',()=>setPrintProduct(selectedProduct)],['info','Detail',()=>setDetail(selectedProduct)],['edit','Edit',()=>setForm(selectedProduct)],['trash','Hapus',()=>remove(selectedProduct)],
    ] as const).map(([icon,title,run])=><Pressable key={title} accessibilityRole="button" onPress={()=>{setActions(undefined);run();}} style={({pressed})=>[ui.row,{minHeight:48,paddingHorizontal:8},pressed&&ui.pressed]}><Icon name={icon} size={22} color={title==='Hapus'?'#FF1530':'#201C2B'}/><Text style={{fontSize:16,lineHeight:20,fontWeight:'700',color:title==='Hapus'?'#FF1530':'#201C2B',marginLeft:4,includeFontPadding:false}}>{title}</Text></Pressable>)}</View></View></Modal>}
    {detail&&<Sheet title="Detail produk" onClose={()=>setDetail(undefined)}><Page><Text style={ui.title}>{detail.name}</Text><Text style={ui.price}>{rupiah(detail.price)}</Text><Text style={ui.text}>Kategori: {detail.category}</Text><Text style={ui.text}>Kode: {detail.code}</Text><Text style={ui.text}>Satuan: {detail.unit}</Text><Text style={ui.text}>{detail.active?'Aktif':'Nonaktif'}</Text>{!!detail.barcode&&<Barcode value={detail.barcode}/>}<Button title="Edit produk" icon="edit" onPress={()=>{setForm(detail);setDetail(undefined);}}/></Page></Sheet>}

    {manage&&<Sheet title="Kelola & cetak" onClose={()=>setManage(false)}><Page><Button icon="plus" title="Tambah produk" onPress={()=>{setManage(false);setForm(null);}}/><Button icon="tag" title="Pilih kategori produk" variant="secondary" onPress={()=>{setManage(false);setPickCategory(true);}}/><View style={ui.between}><Text style={ui.text}>Tampilkan produk nonaktif</Text><Switch trackColor={{false:colors.border,true:colors.primary}} thumbColor={colors.white} accessibilityLabel="Tampilkan produk nonaktif" value={all} onValueChange={value=>{setAll(value);setActions(undefined);}}/></View><ProductFiles store={store} onChanged={onChanged}/><Button icon="printer" title="Cetak barcode banyak produk" variant="secondary" onPress={()=>setBatchPrint(true)}/></Page></Sheet>}
    {batchPrint&&<ProductBarcodePrint store={store} products={store.products('',true)} onClose={()=>setBatchPrint(false)}/>}
    {printProduct&&<ProductBarcodePrint store={store} product={printProduct} onClose={()=>setPrintProduct(undefined)}/>}
    {pickCategory&&<CategoryPicker store={store} products={products} selected={category} onSelect={selectCategory} onClose={()=>setPickCategory(false)} onChanged={onChanged}/>}
    {form!==undefined && <ProductForm store={store} product={form} initialCategory={category??undefined} onClose={()=>setForm(undefined)} onSaved={onChanged} />}
  </Animated.View>;
}
