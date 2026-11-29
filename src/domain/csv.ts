import type {Product} from './types';
import {nominal, required} from './money';
import type {Store} from '../data/store';

const headers = ['kode_produk','nama','kategori','barcode','satuan','harga_jual'];
function safeCell(value: unknown) {
  let s=String(value ?? '');
  if (/^(\s*[=+\-@\t\r]|')/.test(s)) s=`'${s}`;
  return `"${s.replaceAll('"','""')}"`;
}
export function csv(rows: unknown[][]) { return '\uFEFF'+rows.map(row=>row.map(safeCell).join(',')).join('\r\n'); }
export function parseCsv(source: string): string[][] {
  if(source.length>2_000_000) throw new Error('CSV maksimal 2 MB.');
  const text=source.replace(/^\uFEFF/,'');
  const rows:string[][]=[]; let row:string[]=[],cell='',quoted=false,closed=false;
  for(let i=0;i<text.length;i++) {
    const c=text[i];
    if(quoted) {
      if(c==='"' && text[i+1]==='"') { cell+='"'; i++; }
      else if(c==='"') { quoted=false; closed=true; }
      else cell+=c;
    } else if(c==='"') {
      if(cell || closed) throw new Error('Tanda kutip CSV tidak valid.');
      quoted=true;
    } else if(c===',' || c==='\n' || c==='\r') {
      row.push(cell); cell=''; closed=false;
      if(c!==',') { if(row.some(v=>v!=='')) rows.push(row); row=[]; if(c==='\r' && text[i+1]==='\n') i++; }
    } else {
      if(closed) throw new Error('Karakter setelah penutup kutip CSV tidak valid.');
      cell+=c;
    }
    if(rows.length>10_000 || cell.length>2000) throw new Error('CSV terlalu besar.');
  }
  if(quoted) throw new Error('Kutip CSV belum ditutup.');
  row.push(cell); if(row.some(v=>v!=='')) rows.push(row);
  return rows.map(r=>r.map(c=>/^'(\s*[=+\-@\t\r]|')/.test(c) ? c.slice(1) : c));
}
export const productCsv = (products: Product[]) => csv([headers,...products.map(p=>[p.code,p.name,p.category,p.barcode ?? '',p.unit,p.price])]);
export const templateCsv = () => csv([headers,['CONTOH-001','Produk contoh','Umum','','pcs',10000]]);
export type ProductPreview = {products: Omit<Product,'id'>[]; errors: string[]; added: number; updated: number};
export function previewProducts(text:string, existing:Product[]):ProductPreview {
  const rows=parseCsv(text),errors:string[]=[],products:Omit<Product,'id'>[]=[];
  if(rows.shift()?.join(',')!==headers.join(',')) throw new Error('Kolom CSV tidak sesuai template.');
  const codes=new Set<string>();
  for(const [i,row] of rows.entries()) {
    try {
      if(row.length!==headers.length) throw new Error('Jumlah kolom tidak sesuai.');
      const [code,name,category,barcode,unit,price]=row;
      const p={code:required(code,'Kode'),name:required(name,'Nama'),category:required(category,'Kategori'),barcode:barcode.trim() || required(code,'Kode'),unit:required(unit,'Satuan',40),price:nominal(price),active:1};
      if(codes.has(p.code)) throw new Error('Kode berulang dalam file.');
      if(p.barcode && p.barcode.length>100) throw new Error('Barcode terlalu panjang.');
      codes.add(p.code); products.push(p);
    } catch(e) { errors.push(`Baris ${i+2}: ${(e as Error).message}`); }
  }
  const merged=new Map(existing.map(p=>[p.code,p]));
  for(const p of products) merged.set(p.code,{...p,id:merged.get(p.code)?.id ?? p.code});
  const barcodes=new Set<string>();
  for(const p of merged.values()) if(p.barcode) { if(barcodes.has(p.barcode)) errors.push(`Barcode ${p.barcode} dipakai lebih dari satu produk.`); barcodes.add(p.barcode); }
  if(!rows.length) errors.push('CSV tidak memiliki produk.');
  const existingCodes=new Set(existing.map(p=>p.code));
  const updated=products.filter(p=>existingCodes.has(p.code)).length;
  return {products,errors,updated,added:products.length-updated};
}
export function importProducts(store:Store,text:string) {
  store.db.withTransactionSync(()=>{
    const existing=store.products('',true), preview=previewProducts(text,existing);
    const existingByCode=new Map(existing.map(p=>[p.code,p]));
    if(preview.errors.length) throw new Error(preview.errors.join('\n'));
    for(const p of preview.products) store.db.runSync('UPDATE products SET barcode=NULL WHERE code=?',p.code);
    for(const p of preview.products) {
      store.addCategory(p.category);
      store.addUnit(p.unit);
      const id=existingByCode.get(p.code)?.id ?? store.id();
      store.db.runSync(`INSERT INTO products VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(code) DO UPDATE SET name=excluded.name,category=excluded.category,barcode=excluded.barcode,unit=excluded.unit,price=excluded.price`,id,p.code,p.name,p.category,p.barcode,p.unit,p.price,p.active);
    }
  });
}
