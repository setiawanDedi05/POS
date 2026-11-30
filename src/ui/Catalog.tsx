import {useRef, useState} from 'react';
import {Alert, SectionList, Switch, Text, View} from 'react-native';
import type {Store} from '../data/store';
import {nominal, rupiah} from '../domain/money';
import type {Product} from '../domain/types';
import {Button, Card, CurrencyField, Empty, Field, IconButton, Page, Sheet, showError, ui} from './shared';
import {OptionField} from './OptionField';
import {ProductFiles} from './ProductFiles';
import {ProductBarcodePrint} from './ProductBarcodePrint';
import {Barcode} from './Barcode';
import {groupProducts, categoryTone} from '../domain/productGroups';
import {CategoryHeader} from './CategoryHeader';
import {productConflict} from '../domain/productValidation';

function ProductForm({store,product,onClose,onSaved}:{store:Store;product:Product|null;onClose:()=>void;onSaved:()=>void}) {
  const [manualCode,setCode]=useState<string|null>(product?.code ?? null);
  const [name,setName]=useState(product?.name ?? '');
  const [category,setCategory]=useState(product?.category ?? 'Umum');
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
    <Field icon="package" label="Nama produk" value={name} onChangeText={setName} placeholder="Contoh: Kopi susu" />
    {!!conflict&&<Text accessibilityLiveRegion="polite" style={ui.error}>{conflict}</Text>}
    <Field icon="tag" label="Kode produk" value={code} onChangeText={value=>setCode(value.trim() ? value.toUpperCase() : null)} autoCapitalize="characters" placeholder="Otomatis dari kategori dan nama" />
    <Text style={ui.muted}>Kode otomatis memakai singkatan kategori–produk, misalnya RKK-SMPR. Jika sudah dipakai, ditambah -001, -002, dan seterusnya.</Text>
    {manualCode!==null && <Button icon="tag" title="Gunakan kode otomatis" variant="secondary" onPress={()=>setCode(null)} />}
    <CurrencyField label="Harga jual (Rp)" value={price} onChangeText={setPrice} placeholder="15.000" />
    <OptionField label="Kategori" value={category} onChange={setCategory} options={store.categories()} />
    <OptionField label="Satuan" value={unit} onChange={setUnit} options={store.units()} />
    <Field icon="scan" label="Barcode" value={manualBarcode ?? code} onChangeText={value=>setBarcode(value.trim() ? value : null)} autoCapitalize="none" maxLength={100} placeholder="Otomatis mengikuti kode produk" />
    {manualBarcode!==null && <Button icon="scan" title="Barcode dari kode produk" variant="secondary" onPress={()=>setBarcode(null)} />}
    {!!(manualBarcode ?? code) && <Barcode value={manualBarcode ?? code} />}
    <View style={ui.between}><Text style={ui.text}>Produk aktif</Text><Switch accessibilityLabel="Produk aktif" value={active} onValueChange={setActive} /></View>
    <Button icon="check" title="Simpan produk" disabled={!!conflict} onPress={submit} />
  </Page></Sheet>;
}
export function Catalog({store,onChanged}:{store:Store;onChanged:()=>void}) {
  const [search,setSearch]=useState(''),[all,setAll]=useState(false),[form,setForm]=useState<Product|null|undefined>(),[printProduct,setPrintProduct]=useState<Product>(),[batchPrint,setBatchPrint]=useState(false);
  const products=store.products(search,all);
  function remove(product:Product) {
    const used=store.productHasSales(product.id);
    Alert.alert('Hapus produk?',used?`${product.name} sudah pernah terjual. Produk akan dinonaktifkan agar riwayat transaksi tetap aman. Tersedia kembali melalui tampilan produk nonaktif.`:`${product.name} belum pernah terjual dan akan dihapus permanen.`,[{text:'Batal',style:'cancel'},{text:used?'Nonaktifkan':'Hapus',style:'destructive',onPress:()=>{try{store.deleteProduct(product.id);onChanged();}catch(e){showError(e);}}}]);
  }
  return <View style={ui.fill}>
    <SectionList sections={groupProducts(products)} stickySectionHeadersEnabled={false} keyExtractor={p=>p.id} keyboardShouldPersistTaps="handled" contentContainerStyle={[ui.page,ui.compactList]}
      ListHeaderComponent={<View style={{gap:14}}><View style={ui.between}><Text style={ui.title}>Produk</Text><Button icon="plus" title="Tambah produk" onPress={()=>setForm(null)} /></View><ProductFiles store={store} onChanged={onChanged} /><Button icon="printer" title="Cetak barcode banyak produk" variant="secondary" onPress={()=>setBatchPrint(true)} /><Field label="Cari produk" value={search} onChangeText={setSearch} placeholder="Nama, kode, atau barcode" /><View style={ui.between}><Text style={ui.muted}>Tampilkan produk nonaktif</Text><Switch accessibilityLabel="Tampilkan produk nonaktif" value={all} onValueChange={setAll} /></View></View>}
      ListEmptyComponent={<Empty title={search ? 'Produk tidak ditemukan' : 'Belum ada produk'} body="Tambahkan produk di sini atau masukkan produk custom saat transaksi." />}
      renderSectionHeader={({section})=><CategoryHeader name={section.title} count={section.data.length}/>}
      renderItem={({item:p})=><Card style={[ui.compactCard,{borderLeftWidth:4,borderLeftColor:categoryTone(p.category).borderColor}]}><View style={ui.between}><View style={ui.fill}><Text style={ui.productName}>{p.name}</Text><Text style={ui.productPrice}>{rupiah(p.price)} / {p.unit}</Text></View><View style={ui.row}><IconButton icon="printer" label={`Cetak barcode ${p.name}`} onPress={()=>setPrintProduct(p)}/><IconButton icon="edit" label={`Ubah ${p.name}`} onPress={()=>setForm(p)}/><IconButton icon="trash" label={`Hapus ${p.name}`} onPress={()=>remove(p)}/></View></View><Text style={ui.muted}>{p.code} · {p.category}{p.active ? '' : ' · Nonaktif'}</Text></Card>} />
    {batchPrint&&<ProductBarcodePrint store={store} products={store.products('',true)} onClose={()=>setBatchPrint(false)}/>}
    {printProduct&&<ProductBarcodePrint store={store} product={printProduct} onClose={()=>setPrintProduct(undefined)}/>}
    {form!==undefined && <ProductForm store={store} product={form} onClose={()=>setForm(undefined)} onSaved={onChanged} />}
  </View>;
}
