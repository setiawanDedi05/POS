import JsBarcode from 'jsbarcode';
export function barcodeBits(value:string) {
  if(!/^[\x20-\x7e]{1,100}$/.test(value)) throw new Error('Barcode visual memerlukan 1–100 karakter Latin/angka yang dapat dicetak.');
  const output:{encodings?:{data:string}[]}={};
  JsBarcode(output,value,{format:'CODE128',displayValue:false,margin:0});
  const bits=output.encodings?.map(part=>part.data).join('');
  if(!bits || !/^[01]+$/.test(bits))throw new Error('Barcode tidak dapat dibuat.');
  return bits;
}
