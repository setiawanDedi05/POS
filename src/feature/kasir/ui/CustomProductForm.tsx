import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { nominal, quantity, rupiah } from '../../../shared/domain/money';
import type { CartItem, Product } from '../../../shared/domain/types';
import { AppAlert as Alert } from '../../../shared/ui/AppAlert';
import { Button } from '../../../shared/ui/Button';
import { CurrencyField } from '../../../shared/ui/CurrencyField';
import { Field } from '../../../shared/ui/Field';
import { Icon } from '../../../shared/ui/Icon';
import { OptionField } from '../../../shared/ui/OptionField';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { searchCustomProducts } from '../../produk/domain/productSearch';
import { customItem } from '../domain/cart';
import { type CustomPrefill } from './VoiceOrderSheet';

type CustomProductFormProps = {
  store: Store;
  initial?: CustomPrefill;
  onAdd: (item: CartItem) => void;
  onUse: (p: Product, count: number) => boolean;
  onClose: () => void;
};

export function CustomProductForm({
  store,
  initial,
  onAdd,
  onUse,
  onClose,
}: CustomProductFormProps) {
  const { ui, colors } = useTheme();

  const [name, setName] = useState(initial?.name ?? '');
  const [price, setPrice] = useState('');
  const [qty, setQty] = useState(initial?.qty ?? '1');
  const [unit, setUnit] = useState(initial?.unit ?? 'pcs');
  const [category, setCategory] = useState('Umum');
  const products = store.products('', true);
  const categoryOptions = store.categories().map((option) => ({
    ...option,
    count: products.filter((product) => product.category === option.name).length,
  }));
  const matches = searchCustomProducts(products, name);
  const exactMatch = matches.some(
    (p) => p.name.trim().toLocaleLowerCase('id-ID') === name.trim().toLocaleLowerCase('id-ID'),
  );
  function addDifferent() {
    try {
      onAdd(customItem(store.id(), name, price, qty, unit, category));
      onClose();
    } catch (e) {
      showError(e);
    }
  }
  function add() {
    try {
      customItem('validate', name, price, qty, unit, category);
      if (exactMatch) {
        Alert.alert(
          'Nama produk sudah ada',
          'Gunakan produk katalog di hasil pencarian, atau buat produk berbeda tanpa mengubah produk lama.',
          [
            { text: 'Kembali', style: 'cancel' },
            { text: 'Buat produk berbeda', onPress: addDifferent },
          ],
        );
      } else {
        addDifferent();
      }
    } catch (e) {
      showError(e);
    }
  }
  return (
    <Sheet title="Produk custom" onClose={onClose}>
      <Page>
        <Field
          icon="package"
          label="Nama produk"
          value={name}
          onChangeText={setName}
          placeholder="Contoh: Kopi susu"
        />
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <CurrencyField
              label="Harga satuan (Rp)"
              value={price}
              onChangeText={setPrice}
              placeholder="10.000"
            />
          </View>
          <View style={{ width: 136, gap: 8 }}>
            <Text style={ui.label}>Jumlah</Text>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 56,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.paper,
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Kurangi jumlah produk custom"
                accessibilityState={{ disabled: !/^\d+$/.test(qty) || Number(qty) <= 1 }}
                disabled={!/^\d+$/.test(qty) || Number(qty) <= 1}
                onPress={() => {
                  try {
                    setQty(String(quantity(quantity(nominal(qty)) - 1)));
                  } catch (e) {
                    showError(e);
                  }
                }}
                style={({ pressed }) => [
                  { width: 44, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
                  pressed && ui.pressed,
                  (!/^\d+$/.test(qty) || Number(qty) <= 1) && ui.disabled,
                ]}
              >
                <Icon name="minus" size={19} />
              </Pressable>
              <TextInput
                accessibilityLabel="Jumlah produk custom"
                value={qty}
                onChangeText={setQty}
                keyboardType="number-pad"
                maxLength={7}
                selectTextOnFocus
                selectionColor={colors.primary}
                style={{
                  flex: 1,
                  minWidth: 0,
                  minHeight: 52,
                  paddingHorizontal: 0,
                  paddingVertical: 10,
                  textAlign: 'center',
                  fontSize: 17,
                  fontWeight: '700',
                  color: colors.ink,
                }}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tambah jumlah produk custom"
                accessibilityState={{ disabled: Number(qty) >= 1000000 }}
                disabled={Number(qty) >= 1000000}
                onPress={() => {
                  try {
                    setQty(String(quantity((qty === '' ? 0 : quantity(nominal(qty))) + 1)));
                  } catch (e) {
                    showError(e);
                  }
                }}
                style={({ pressed }) => [
                  { width: 44, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
                  pressed && ui.pressed,
                  Number(qty) >= 1000000 && ui.disabled,
                ]}
              >
                <Icon name="plus" size={19} />
              </Pressable>
            </View>
          </View>
        </View>
        <OptionField label="Satuan" value={unit} onChange={setUnit} options={store.units()} />
        <OptionField
          label="Kategori"
          value={category}
          onChange={setCategory}
          options={categoryOptions}
        />
        {!!matches.length && (
          <View style={{ gap: 8, padding: 12, borderRadius: 16, backgroundColor: colors.lavender }}>
            <Text accessibilityRole="header" style={ui.productName}>
              Sudah ada di katalog?
            </Text>
            <Text accessibilityLiveRegion="polite" style={ui.muted}>
              Pilih produk berikut untuk memakai harga katalog dan jumlah yang diisi.
            </Text>
            {matches.slice(0, 5).map((p) => (
              <View
                key={p.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  padding: 10,
                  borderRadius: 12,
                  backgroundColor: colors.paper,
                }}
              >
                <View style={[ui.fill, { gap: 3 }]}>
                  <Text style={ui.productName}>{p.name}</Text>
                  <Text style={[ui.muted, { fontSize: 11 }]}>
                    {p.code} · {p.category}
                    {p.active ? '' : ' · Nonaktif'}
                  </Text>
                  <Text style={ui.productPrice}>
                    {rupiah(p.price)} / {p.unit}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Gunakan ${p.name}`}
                  accessibilityState={{ disabled: !p.active }}
                  disabled={!p.active}
                  onPress={() => {
                    try {
                      if (onUse(p, quantity(nominal(qty)))) {
                        onClose();
                      }
                    } catch (e) {
                      showError(e);
                    }
                  }}
                  style={({ pressed }) => [
                    {
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      backgroundColor: colors.lavender,
                      alignItems: 'center',
                      justifyContent: 'center',
                    },
                    pressed && ui.pressed,
                    !p.active && ui.disabled,
                  ]}
                >
                  <Icon name="plus" size={22} />
                </Pressable>
              </View>
            ))}
            {matches.length > 5 && (
              <Text style={ui.muted}>
                Menampilkan 5 produk teratas. Ketik nama lebih lengkap untuk mempersempit pencarian.
              </Text>
            )}
          </View>
        )}
        {exactMatch && (
          <Text style={ui.error}>
            Nama produk sudah ada. Pilih produk katalog jika barangnya sama. Membuat produk berbeda
            memerlukan konfirmasi.
          </Text>
        )}
        <View
          style={[
            ui.row,
            {
              alignItems: 'flex-start',
              padding: 12,
              borderRadius: 14,
              backgroundColor: colors.lavender,
            },
          ]}
        >
          <Icon name="info" size={18} />
          <Text style={[ui.muted, ui.fill]}>
            Produk tersimpan ke katalog setelah transaksi berhasil. Kode dan barcode dibuat
            otomatis.
          </Text>
        </View>
        <Button icon="plus" title="Tambah ke keranjang" onPress={add} />
      </Page>
    </Sheet>
  );
}
