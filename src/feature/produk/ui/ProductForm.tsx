import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Switch, Text, View } from 'react-native';
import Device from '../../../shared/adapters/PosDevice';
import { captureProductPhoto } from '../../../shared/adapters/camera';
import type { Store } from '../../../shared/data/store';
import { nominal } from '../../../shared/domain/money';
import type { Product } from '../../../shared/domain/types';
import { AppAlert as Alert } from '../../../shared/ui/AppAlert';
import { Button } from '../../../shared/ui/Button';
import { CurrencyField } from '../../../shared/ui/CurrencyField';
import { Field } from '../../../shared/ui/Field';
import { Icon } from '../../../shared/ui/Icon';
import { OptionField } from '../../../shared/ui/OptionField';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { useTheme } from '../../../shared/ui/ThemeProvider';
import { showError } from '../../../shared/ui/showError';

import { productConflict } from '../domain/productValidation';
import { Barcode } from './Barcode';
import { ProductFormLoading } from './ProductFormLoading';

type ProductFormProps = {
  store: Store;
  product: Product | null;
  initialCategory?: string;
  onClose: () => void;
  onSaved: () => void;
};

export function ProductForm(props: ProductFormProps) {
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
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
    <Sheet
      title={props.product ? 'Ubah produk' : 'Tambah produk'}
      onClose={props.onClose}
      busy={busy}
    >
      {ready ? <ProductFormContent {...props} onBusy={setBusy} /> : <ProductFormLoading />}
    </Sheet>
  );
}

function ProductFormContent({
  store,
  product,
  initialCategory,
  onClose,
  onSaved,
  onBusy,
}: ProductFormProps & { onBusy: (busy: boolean) => void }) {
  const { colors, ui } = useTheme();
  const [photo, setPhoto] = useState(() =>
    product ? store.setting(`productPhoto:${product.id}`) : '',
  );
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [photoSource, setPhotoSource] = useState(false);
  const photoLock = useRef(false);
  async function pickPhoto(source: 'camera' | 'gallery') {
    if (photoLock.current) {
      return;
    }
    photoLock.current = true;
    setPickingPhoto(true);
    onBusy(true);
    try {
      if (source === 'gallery' && typeof Device?.pickProductPhoto !== 'function') {
        throw new Error(
          'Pemilih foto belum tersedia di APK ini. Build dan pasang ulang APK terbaru tanpa menghapus data aplikasi. Reload Metro saja belum cukup.',
        );
      }
      const value = await (source === 'camera' ? captureProductPhoto() : Device.pickProductPhoto());
      if (value) {
        setPhoto(value);
      }
    } catch (e) {
      showError(e);
    } finally {
      photoLock.current = false;
      setPickingPhoto(false);
      onBusy(false);
    }
  }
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
    if (saving.current || photoLock.current || conflict) {
      return;
    }
    saving.current = true;
    try {
      store.saveProduct(
        {
          id: product?.id,
          code: manualCode ?? '',
          name,
          category,
          barcode: manualBarcode,
          unit,
          price: nominal(price),
          active: active ? 1 : 0,
        },
        photo,
      );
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
        <View
          style={{
            padding: 16,
            gap: 12,
            borderRadius: 18,
            backgroundColor: colors.lavender,
            alignItems: 'center',
          }}
        >
          {photo ? (
            <Image
              source={{ uri: photo }}
              accessibilityLabel="Foto produk"
              resizeMode="contain"
              style={{ width: 120, height: 120, borderRadius: 12, backgroundColor: colors.paper }}
            />
          ) : (
            <View
              style={{
                width: 100,
                height: 100,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.paper,
              }}
            >
              <Icon name="package" size={40} />
            </View>
          )}
          <Text style={ui.muted}>Foto produk (opsional)</Text>
          <View style={ui.wrap}>
            <Button
              icon="packagePlus"
              loading={pickingPhoto}
              title={pickingPhoto ? 'Memilih foto…' : photo ? 'Ganti foto' : 'Pilih foto'}
              variant="secondary"
              disabled={pickingPhoto}
              onPress={() => setPhotoSource(true)}
            />
            {!!photo && (
              <Button
                icon="trash"
                title="Hapus foto"
                variant="danger"
                disabled={pickingPhoto}
                onPress={() => setPhoto('')}
              />
            )}
          </View>
        </View>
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
        <Button
          icon="check"
          title="Simpan produk"
          disabled={!!conflict || pickingPhoto}
          onPress={submit}
        />
      </Page>
      {photoSource && (
        <Sheet title="Foto produk" onClose={() => setPhotoSource(false)}>
          <Page>
            <Text style={ui.muted}>
              Pilih sumber foto kemasan. Usahakan satu produk memenuhi gambar.
            </Text>
            <Button
              icon="camera"
              title="Ambil dari kamera"
              variant="secondary"
              onPress={() => {
                setPhotoSource(false);
                void pickPhoto('camera');
              }}
            />
            <Button
              icon="package"
              title="Pilih dari galeri"
              variant="secondary"
              onPress={() => {
                setPhotoSource(false);
                void pickPhoto('gallery');
              }}
            />
          </Page>
        </Sheet>
      )}
    </>
  );
}
