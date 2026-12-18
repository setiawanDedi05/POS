import { useEffect, useMemo, useRef, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { nominal } from '../../../shared/domain/money';
import type { Product } from '../../../shared/domain/types';
import { AppAlert as Alert } from '../../../shared/ui/AppAlert';
import { Button } from '../../../shared/ui/Button';
import { CurrencyField } from '../../../shared/ui/CurrencyField';
import { Field } from '../../../shared/ui/Field';
import { OptionField } from '../../../shared/ui/OptionField';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { useTheme } from '../../../shared/ui/ThemeProvider';
import { showError } from '../../../shared/ui/showError';

import { productConflict } from '../domain/productValidation';
import { Barcode } from './Barcode';
import { ProductFormLoading } from './ProductFormLoading';
import { ProductOcr } from './ProductOcr';

type ProductFormProps = {
  store: Store;
  product: Product | null;
  initialCategory?: string;
  onClose: () => void;
  onSaved: () => void;
};

export function ProductForm(props: ProductFormProps) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Let the sheet and loading indicator paint before reading the catalog.
    let secondFrame = 0;
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
    };
  }, []);
  return (
    <Sheet title={props.product ? 'Ubah produk' : 'Tambah produk'} onClose={props.onClose}>
      {ready ? <ProductFormContent {...props} /> : <ProductFormLoading />}
    </Sheet>
  );
}

function ProductFormContent({
  store,
  product,
  initialCategory,
  onClose,
  onSaved,
}: ProductFormProps) {
  const { colors, ui } = useTheme();
  const [ocrOpen, setOcrOpen] = useState(false);
  const [manualCode, setCode] = useState<string | null>(product?.code ?? null);
  const [name, setName] = useState(product?.name ?? '');
  const [category, setCategory] = useState(product?.category ?? initialCategory ?? 'Umum');
  const [manualBarcode, setBarcode] = useState<string | null>(
    product?.barcode && product.barcode !== product.code ? product.barcode : null,
  );
  const [unit, setUnit] = useState(product?.unit ?? 'pcs');
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [active, setActive] = useState(product?.active !== 0);
  const products = useMemo(() => store.products('', true), [store]);
  const units = useMemo(() => store.units(), [store]);
  const categoryOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of products) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return store.categories().map((option) => ({ ...option, count: counts.get(option.name) ?? 0 }));
  }, [store, products]);
  const code = useMemo(
    () =>
      manualCode ??
      (name.trim() && category.trim() ? store.nextProductCode(category, name, product?.id) : ''),
    [store, manualCode, name, category, product?.id],
  );
  const conflict = useMemo(
    () => productConflict(products, { id: product?.id, name, code, barcode: manualBarcode }),
    [products, product?.id, name, code, manualBarcode],
  );
  const saving = useRef(false);
  function save() {
    if (saving.current || conflict) {
      return;
    }
    saving.current = true;
    try {
      store.saveProduct({
        id: product?.id,
        code: manualCode ?? '',
        name,
        category,
        barcode: manualBarcode,
        unit,
        price: nominal(price),
        active: active ? 1 : 0,
      });
      onSaved();
      onClose();
    } catch (e) {
      saving.current = false;
      showError(e);
    }
  }
  function submit() {
    if (product?.active && !active) {
      Alert.alert(
        'Nonaktifkan produk?',
        'Produk tidak dapat dipilih kasir. Riwayat transaksi tetap tersedia.',
        [
          { text: 'Batal', style: 'cancel' },
          { text: 'Nonaktifkan', onPress: save },
        ],
      );
    } else {
      save();
    }
  }
  return (
    <>
      <Page>
        {!product && (
          <Button
            icon="scan"
            title="Tambah dari scan OCR"
            variant="secondary"
            onPress={() => setOcrOpen(true)}
          />
        )}
        <Text accessibilityRole="header" style={ui.heading}>
          Info produk
        </Text>
        <Field
          icon="package"
          label="Nama produk"
          value={name}
          onChangeText={setName}
          placeholder="Contoh: Kopi susu"
        />
        <OptionField
          label="Kategori"
          value={category}
          onChange={setCategory}
          options={categoryOptions}
        />
        {!!conflict && (
          <Text accessibilityLiveRegion="polite" style={ui.error}>
            {conflict}
          </Text>
        )}
        <Text accessibilityRole="header" style={ui.heading}>
          Harga & satuan
        </Text>
        <CurrencyField
          label="Harga jual (Rp)"
          value={price}
          onChangeText={setPrice}
          placeholder="15.000"
        />
        <OptionField label="Satuan" value={unit} onChange={setUnit} options={units} />
        <Text accessibilityRole="header" style={ui.heading}>
          Kode & barcode
        </Text>
        <Field
          icon="tag"
          label="Kode produk"
          value={code}
          onChangeText={(value) => setCode(value.trim() ? value.toUpperCase() : null)}
          autoCapitalize="characters"
          placeholder="Otomatis dari kategori dan nama"
        />
        <Text style={ui.muted}>
          Kode otomatis memakai singkatan kategori–produk, misalnya RKK-SMPR. Jika sudah dipakai,
          ditambah -001, -002, dan seterusnya.
        </Text>
        {manualCode !== null && (
          <Button
            icon="tag"
            title="Gunakan kode otomatis"
            variant="secondary"
            onPress={() => setCode(null)}
          />
        )}
        <Field
          icon="scan"
          label="Barcode"
          value={manualBarcode ?? code}
          onChangeText={(value) => setBarcode(value.trim() ? value : null)}
          autoCapitalize="none"
          maxLength={100}
          placeholder="Otomatis mengikuti kode produk"
        />
        {manualBarcode !== null && (
          <Button
            icon="scan"
            title="Barcode dari kode produk"
            variant="secondary"
            onPress={() => setBarcode(null)}
          />
        )}
        {!!(manualBarcode ?? code) && <Barcode value={manualBarcode ?? code} />}
        <View style={ui.between}>
          <Text style={ui.text}>Produk aktif</Text>
          <Switch
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.white}
            accessibilityLabel="Produk aktif"
            value={active}
            onValueChange={setActive}
          />
        </View>
        <Button icon="check" title="Simpan produk" disabled={!!conflict} onPress={submit} />
      </Page>
      {ocrOpen && (
        <ProductOcr onName={setName} onPrice={setPrice} onClose={() => setOcrOpen(false)} />
      )}
    </>
  );
}
