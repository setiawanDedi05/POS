import {useRef, useState} from 'react';
import {Alert, Text, View} from 'react-native';
import type {Store} from '../data/store';
import Device, {type PairedPrinter} from '../adapters/PosDevice';
import {pairedPrinters, printerPermission} from '../adapters/printer';
import {PrinterPicker} from './PrinterPicker';
import {receiptLines} from '../domain/receipt';
import {Button, Card, Page, Sheet, showError, ui} from './shared';
export function Receipt({store,id,original=false}:{store:Store;id:string;original?:boolean}) {
  const [open,setOpen]=useState(false),[printers,setPrinters]=useState<PairedPrinter[]|null>(null),[busy,setBusy]=useState(false),[issued,setIssued]=useState(false),[message,setMessage]=useState('');
  const pending=useRef(false),[address,setAddress]=useState(store.setting('printerAddress')),[printerName,setPrinterName]=useState(store.setting('printerName'));
  const sale=store.sale(id),copy=!original||issued;
  const lines=receiptLines(sale,store.items(id),{name:store.setting('storeName')||'Toko',address:store.setting('storeAddress'),phone:store.setting('storePhone'),footer:store.setting('receiptFooter')},copy);
  async function run(task:()=>Promise<void>){if(pending.current)return;pending.current=true;setBusy(true);setMessage('');try{await task();}catch(e){showError(e);setMessage('Transaksi tetap tersimpan. Periksa hasil fisik sebelum mencoba cetak ulang.');}finally{pending.current=false;setBusy(false);}}
  async function choose(){await run(async()=>setPrinters(await pairedPrinters()));}
  async function print(){if(!address){await choose();return;}await run(async()=>{await printerPermission();await Device.printReceipt(address,lines);setIssued(true);setMessage('Struk berhasil dikirim ke printer. Periksa hasil cetak fisik.');});}
  function confirmPrint(){Alert.alert(copy?'Cetak salinan struk?':'Cetak struk?',`${printerName||address}\nThermal 58 mm, Bluetooth Classic ESC/POS. Periksa kertas dan printer sebelum melanjutkan.`,[{text:'Batal',style:'cancel'},{text:'Cetak',onPress:print}]);}
  async function share(format:'pdf'|'png'){await run(async()=>{await Device.shareReceipt(lines,format);setIssued(true);setMessage('Pemilih aplikasi berbagi telah dibuka.');});}
  return <><Button icon="printer" title="Struk / cetak ulang" variant="secondary" onPress={()=>setOpen(true)}/>{open&&<Sheet title={copy?'Salinan struk':'Struk transaksi'} busy={busy} onClose={()=>setOpen(false)}><Page><Card>{lines.map((line,index)=><Text key={index} style={{fontFamily:'monospace',fontSize:14,color:'#000'}}>{line||' '}</Text>)}</Card><Text style={ui.muted}>Printer: {printerName||'Belum dipilih'}. Target awal 58 mm Bluetooth Classic ESC/POS (384 dot); kecocokan model harus diuji pada printer fisik.</Text><Button icon="printer" title="Pilih / ganti printer" variant="secondary" disabled={busy} onPress={choose}/><Button icon="printer" title={busy?'Memproses…':address?'Cetak struk':'Pilih printer untuk cetak'} disabled={busy} onPress={address?confirmPrint:choose}/><View style={{gap:8}}><Button icon="share" title="Bagikan PDF" variant="secondary" disabled={busy} onPress={()=>share('pdf')}/><Button icon="share" title="Bagikan gambar" variant="secondary" disabled={busy} onPress={()=>share('png')}/></View>{!!message&&<Text accessibilityLiveRegion="polite" style={ui.notice}>{message}</Text>}<Text style={ui.muted}>Kegagalan cetak tidak mengubah transaksi. Cetak ulang tetap tersedia dari Riwayat. Transfer/QRIS dan pengembalian uang dilakukan secara manual.</Text></Page>{printers!==null&&<PrinterPicker printers={printers} address={address} busy={busy} onClose={()=>setPrinters(null)} onRefresh={choose} onChoose={item=>{try{store.db.withTransactionSync(()=>{store.setSetting('printerAddress',item.address);store.setSetting('printerName',item.name);});setAddress(item.address);setPrinterName(item.name);setPrinters(null);}catch(e){showError(e);}}}/>}</Sheet>}</>;
}
