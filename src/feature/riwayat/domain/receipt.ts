import type { Sale, SaleItem } from '../../../shared/domain/types';
export function wrapReceipt(value: string, width = 32): string[] {
  const lines: string[] = [];
  for (const paragraph of Array.from(value)
    .filter((ch) => ch === '\n' || (ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) !== 127))
    .join('')
    .split('\n')) {
    let rest = Array.from(paragraph);
    if (!rest.length) {
      lines.push('');
    }
    while (rest.length) {
      let end = Math.min(width, rest.length);
      if (rest.length > width) {
        const space = rest.slice(0, width + 1).lastIndexOf(' ');
        if (space > 0) {
          end = space;
        }
      }
      lines.push(rest.slice(0, end).join(''));
      rest = rest.slice(end);
      while (rest[0] === ' ') {
        rest.shift();
      }
    }
  }
  return lines;
}
export function receiptLines(
  sale: Sale,
  items: SaleItem[],
  profile: { name: string; address: string; phone: string; footer: string },
  copy: boolean,
) {
  const amount = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;
  const lines: string[] = [];
  const add = (value: string) => lines.push(...wrapReceipt(value));
  add(profile.name);
  if (profile.address) {
    add(profile.address);
  }
  if (profile.phone) {
    add(profile.phone);
  }
  if (copy) {
    add('*** SALINAN ***');
  }
  if (sale.cancelled_at) {
    add('*** DIBATALKAN ***');
  }
  add(sale.number);
  add(new Date(sale.created_at).toLocaleString('id-ID'));
  add(`Tanggal: ${sale.local_day}`);
  add(`Pelanggan: ${sale.customer_name ?? 'Umum'}`);
  if (sale.customer_id) {
    add(`ID pelanggan: ${sale.customer_id}`);
  }
  add('-'.repeat(32));
  for (const item of items) {
    add(item.name);
    add(`${item.qty} ${item.unit} x ${amount(item.price)}`);
    add(amount(item.subtotal));
  }
  add('-'.repeat(32));
  add(`TOTAL: ${amount(sale.total)}`);
  add(`Metode: ${sale.method}`);
  add(`Bayar saat jual: ${amount(sale.initial_paid)}`);
  if (sale.method === 'Tunai') {
    add(`Uang diserahkan: ${amount(sale.tendered)}`);
    add(`Kembalian: ${amount(sale.tendered - sale.initial_paid)}`);
  }
  add(`Kasbon saat jual: ${amount(sale.total - sale.initial_paid)}`);
  if (sale.total > sale.initial_paid) {
    add('Cicilan berikutnya tercatat terpisah dari struk penjualan ini.');
  }
  if (sale.cancelled_at) {
    add(`Batal: ${new Date(sale.cancelled_at).toLocaleString('id-ID')}`);
    add(`Alasan: ${sale.cancel_reason}`);
  }
  add(profile.footer || 'Terima kasih');
  return lines;
}
