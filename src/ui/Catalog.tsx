import {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Easing, Alert, FlatList, Pressable, ScrollView, Switch, Text, View} from 'react-native';
import type {Store} from '../data/store';
import {nominal, rupiah} from '../domain/money';
import type {Product} from '../domain/types';
import {Button, colors, CurrencyField, Empty, Field, IconButton, Page, Sheet, showError, ui} from './shared';
import {OptionField} from './OptionField';
import {ProductFiles} from './ProductFiles';
import {ProductBarcodePrint} from './ProductBarcodePrint';
import {Barcode} from './Barcode';
import {categoryTone} from '../domain/productGroups';
import {Icon} from './Icon';
import {productConflict} from '../domain/productValidation';

function CategoryTab({name,active,reduceMotion,onPress}:{name:string|null;active:boolean;reduceMotion:boolean;onPress:()=>void}) {
  const lift=useRef(new Animated.Value(active?1:0)).current;
  useEffect(()=>{
    lift.stopAnimation();
    if(reduceMotion){lift.setValue(active?1:0);return;}
    const animation=Animated.timing(lift,{toValue:active?1:0,duration:220,easing:Easing.out(Easing.cubic),useNativeDriver:false});
    animation.start();return ()=>animation.stop();
  },[active,reduceMotion,lift]);
  const tone=name===null?{backgroundColor:colors.lavender,borderColor:colors.primary,color:colors.primaryInk}:categoryTone(name);
  return <Pressable accessibilityRole="tab" accessibilityLabel={`Kategori ${name??'Semua produk'}`} accessibilityState={{selected:active}} onPress={onPress} style={({pressed})=>[{width:132,height:64,justifyContent:'flex-end',zIndex:active?1:0},pressed&&ui.pressed]}>
    <Animated.View pointerEvents="none" style={{height:lift.interpolate({inputRange:[0,1],outputRange:[48,60]}),justifyContent:'center',paddingHorizontal:16,borderTopLeftRadius:10,borderTopRightRadius:10,borderWidth:1,borderBottomWidth:0,borderColor:active?tone.borderColor:colors.border,backgroundColor:tone.backgroundColor}}>
      <Text numberOfLines={2} style={[ui.label,{color:tone.color,fontWeight:active?'800':'500'}]}>{name??'Semua'}</Text>
    </Animated.View>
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
export function Catalog({store,onChanged}:{store:Store;onChanged:()=>void}) {
  const [search,setSearch]=useState(''),[all,setAll]=useState(false),[form,setForm]=useState<Product|null|undefined>(),[printProduct,setPrintProduct]=useState<Product>(),[batchPrint,setBatchPrint]=useState(false),[manage,setManage]=useState(false);
  const products=store.products(search,all);
  const [category,setCategory]=useState<string|null>(null),[pickCategory,setPickCategory]=useState(false);
  const [actions,setActions]=useState<string>();
  const visibleProducts=category===null?products:products.filter(p=>p.category===category);
  const panelTone=category===null?{borderColor:colors.border}:categoryTone(category);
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
  return <Animated.View style={[ui.fill,{opacity:transition}]}>
    <FlatList data={visibleProducts} keyExtractor={p=>p.id} keyboardShouldPersistTaps="handled" contentContainerStyle={[ui.page,{gap:0}]}
      ListHeaderComponent={<View style={{gap:14,marginBottom:0}}><View style={ui.between}><Text style={ui.title}>Produk</Text><Button icon="plus" title="Tambah produk" onPress={()=>setForm(null)} /></View><Field label="Cari produk" value={search} onChangeText={value=>{setSearch(value);setActions(undefined);}} placeholder="Nama, kode, atau barcode" /><View style={ui.row}><View style={ui.fill}><Button fitLabel icon="tag" title="Cari kategori" label="Pilih kategori produk" variant="secondary" onPress={()=>setPickCategory(true)}/></View><View style={ui.fill}><Button fitLabel icon="printer" title="Kelola & cetak" variant="secondary" onPress={()=>setManage(true)}/></View></View><View style={ui.between}><Text style={ui.muted}>Tampilkan produk nonaktif</Text><Switch trackColor={{false:colors.border,true:colors.primary}} thumbColor={colors.white} accessibilityLabel="Tampilkan produk nonaktif" value={all} onValueChange={value=>{setAll(value);setActions(undefined);}} /></View><Text style={ui.muted}>Tekan lama produk untuk melihat aksi.</Text>
        <View>
          <ScrollView horizontal accessibilityRole="tablist" showsHorizontalScrollIndicator={false} contentContainerStyle={{alignItems:'flex-end'}}>
            {[null,...store.categories().map(c=>c.name)].map(name=><CategoryTab key={name??'all'} name={name} active={category===name} reduceMotion={reduceMotion.current} onPress={()=>selectCategory(name)}/>)}
          </ScrollView>
          <View style={[ui.between,{padding:12,borderWidth:1,borderColor:panelTone.borderColor,backgroundColor:colors.paper}]}><Text style={ui.muted}>{visibleProducts.length} produk</Text><Text style={[ui.muted,{flex:1,textAlign:'right'}]}>Ketuk atau geser sekat warna</Text></View>
        </View>
      </View>}
      ListEmptyComponent={<Empty title={search ? 'Produk tidak ditemukan' : category ? 'Belum ada produk di kategori ini' : 'Belum ada produk'} body="Tambahkan produk di sini atau masukkan produk custom saat transaksi." />}
      renderItem={({item:p,index})=><Pressable
        accessible={actions!==p.id}
        accessibilityRole="button"
        accessibilityLabel={`${p.name}, ${rupiah(p.price)} per ${p.unit}, ${p.code}${p.active?'':', Nonaktif'}`}
        accessibilityHint="Tekan lama untuk melihat aksi produk."
        accessibilityActions={[{name:'activate',label:'Tampilkan aksi produk'},{name:'longpress',label:'Tampilkan aksi produk'}]}
        onAccessibilityAction={()=>setActions(p.id)}
        onLongPress={()=>setActions(actions===p.id?undefined:p.id)}
        style={({pressed})=>pressed&&ui.pressed}>
        <View style={[ui.compactCard,{backgroundColor:colors.paper,borderWidth:1,borderTopWidth:0,borderColor:panelTone.borderColor,borderRadius:0},index===visibleProducts.length-1&&{borderBottomLeftRadius:12,borderBottomRightRadius:12}]}>
          <View style={[ui.between,{alignItems:'flex-start'}]}>
            <Text numberOfLines={2} style={[ui.productName,ui.fill]}>{p.name}</Text>
            <Text style={[ui.productPrice,{maxWidth:'48%',textAlign:'right'}]}>{rupiah(p.price)}</Text>
          </View>
          <Text style={ui.muted}>{p.code} · {p.unit}{p.active?'':' · Nonaktif'}</Text>
          {actions===p.id&&<View style={[ui.row,{justifyContent:'flex-end'}]}>
            <IconButton icon="printer" label={`Cetak barcode ${p.name}`} onPress={()=>{setActions(undefined);setPrintProduct(p);}}/>
            <IconButton icon="edit" label={`Ubah ${p.name}`} onPress={()=>{setActions(undefined);setForm(p);}}/>
            <IconButton icon="trash" label={`Hapus ${p.name}`} onPress={()=>{setActions(undefined);remove(p);}}/>
          </View>}
        </View>
      </Pressable>} />
    {manage&&<Sheet title="Kelola & cetak" onClose={()=>setManage(false)}><Page><ProductFiles store={store} onChanged={onChanged}/><Button icon="printer" title="Cetak barcode banyak produk" variant="secondary" onPress={()=>setBatchPrint(true)}/></Page></Sheet>}
    {batchPrint&&<ProductBarcodePrint store={store} products={store.products('',true)} onClose={()=>setBatchPrint(false)}/>}
    {printProduct&&<ProductBarcodePrint store={store} product={printProduct} onClose={()=>setPrintProduct(undefined)}/>}
    {pickCategory&&<CategoryPicker store={store} products={products} selected={category} onSelect={selectCategory} onClose={()=>setPickCategory(false)} onChanged={onChanged}/>}
    {form!==undefined && <ProductForm store={store} product={form} initialCategory={category??undefined} onClose={()=>setForm(undefined)} onSaved={onChanged} />}
  </Animated.View>;
}
