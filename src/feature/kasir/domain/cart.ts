import { money, nominal, quantity, required } from '../../../shared/domain/money';
import type { CartItem, Method, Product } from '../../../shared/domain/types';

export function cartTotal(cart: CartItem[]) {
  return money(
    cart.reduce((sum, item) => sum + money(money(item.price) * quantity(item.qty)), 0),
    true,
  );
}
export function addProduct(cart: CartItem[], product: Product, key: string, count = 1): CartItem[] {
  if (!product.active) {
    throw new Error('Produk sudah dinonaktifkan.');
  }
  quantity(count);
  const previous = cart.find((item) => item.productId === product.id);
  if (previous && previous.price !== product.price) {
    throw new Error('Harga produk berubah. Hapus item lama lalu pilih ulang produk.');
  }
  const next = previous
    ? cart.map((item) =>
        item.key === previous.key ? { ...item, qty: quantity(item.qty + count) } : item,
      )
    : [
        ...cart,
        {
          key,
          productId: product.id,
          name: product.name,
          price: money(product.price),
          unit: product.unit,
          qty: count,
        },
      ];
  if (next.length > 500) {
    throw new Error('Maksimal 500 baris per transaksi.');
  }
  cartTotal(next);
  return next;
}
export function customItem(
  key: string,
  name: string,
  price: string,
  qty: string,
  unit = 'pcs',
  category = 'Umum',
): CartItem {
  const item = {
    key,
    name: required(name, 'Nama produk'),
    price: nominal(price),
    qty: quantity(nominal(qty)),
    unit: required(unit, 'Satuan', 40),
    category: required(category, 'Kategori'),
  };
  money(item.price * item.qty);
  return item;
}
export function changeQuantity(cart: CartItem[], key: string, qty: number): CartItem[] {
  const next = cart.map((item) => (item.key === key ? { ...item, qty: quantity(qty) } : item));
  cartTotal(next);
  return next;
}
export function paymentSummary(total: number, text: string, method: Method) {
  money(total);
  const tendered = nominal(text, true);
  if (method !== 'Tunai' && tendered > total) {
    throw new Error('Pembayaran non-tunai tidak boleh melebihi total.');
  }
  const paid = Math.min(total, tendered);
  return { tendered, paid, change: tendered - paid, debt: total - paid };
}
