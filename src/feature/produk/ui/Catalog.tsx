import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  FlatList,
  Pressable,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import type { Store } from '../../../shared/data/store';
import { rupiah } from '../../../shared/domain/money';
import type { Product } from '../../../shared/domain/types';
import { AppAlert as Alert } from '../../../shared/ui/AppAlert';
import { Button } from '../../../shared/ui/Button';
import { ConnectedTabs } from '../../../shared/ui/ConnectedTabs';
import { Empty } from '../../../shared/ui/Empty';
import { FloatingActions, type FloatingAction } from '../../../shared/ui/FloatingActions';
import { Icon } from '../../../shared/ui/Icon';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { categoryTone } from '../domain/productGroups';
import { Barcode } from './Barcode';
import { CategoryPicker } from './CategoryPicker';
import { ProductBarcodePrint } from './ProductBarcodePrint';
import { ProductCard } from './ProductCard';
import { ProductDetailPhoto } from './ProductDetailPhoto';
import { ProductFiles } from './ProductFiles';
import { ProductForm } from './ProductForm';

type CatalogProps = {
  revision: number;
  store: Store;
  onChanged: () => void;
  onBack: () => void;
  onCashier: () => void;
};

export function Catalog({ store, revision, onChanged, onBack, onCashier }: CatalogProps) {
  const { colors, ui } = useTheme();

  const { width } = useWindowDimensions();
  const columnWidth = (width - 48) / 3;
  const [searchFocused, setSearchFocused] = useState(false);
  const [search, setSearch] = useState('');
  const [all, setAll] = useState(false);
  const [form, setForm] = useState<Product | null | undefined>();
  const [printProduct, setPrintProduct] = useState<Product>();
  const [batchPrint, setBatchPrint] = useState(false);
  const [manage, setManage] = useState(false);
  // Refresh snapshots after writes or foreground refresh, not modal state changes.
  const products = useMemo(() => store.products(search, all), [store, search, all, revision]);
  const categories = useMemo(() => store.categories(), [store, revision]);
  const photoIds = useMemo(() => store.productPhotoIds(), [store, revision]);
  const photoCache = useMemo(() => new Map<string, string>(), [store, revision]);
  function productPhoto(id: string) {
    if (!photoIds.has(id)) {
      return '';
    }
    if (!photoCache.has(id)) {
      photoCache.set(id, store.setting(`productPhoto:${id}`));
    }
    return photoCache.get(id) ?? '';
  }
  const [category, setCategory] = useState<string | null>(null);
  const [pickCategory, setPickCategory] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [actions, setActions] = useState<string>();
  const selectProduct = useCallback((product: Product) => setActions(product.id), []);

  const [detail, setDetail] = useState<Product>();
  const selectedProduct = products.find((p) => p.id === actions);
  const visibleProducts = useMemo(
    () =>
      category === null ? products : products.filter((product) => product.category === category),
    [products, category],
  );
  const tabs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products) {
      counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
    }
    return [
      { id: 'all', label: 'Semua', count: products.length, backgroundColor: colors.lavender },
      ...categories.map((item) => ({
        id: `category:${item.name}`,
        label: item.name,
        count: counts.get(item.name) ?? 0,
        backgroundColor: categoryTone(item.name).backgroundColor,
      })),
    ];
  }, [products, categories, colors.lavender]);
  const panelColor = category === null ? colors.lavender : categoryTone(category).backgroundColor;
  const transition = useRef(new Animated.Value(1)).current;
  const reduceMotion = useRef(true);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (mounted) {
          reduceMotion.current = value;
        }
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      reduceMotion.current = value;
      if (value) {
        transition.stopAnimation();
        transition.setValue(1);
      }
    });
    return () => {
      mounted = false;
      subscription.remove();
      transition.stopAnimation();
    };
  }, [transition]);
  function selectCategory(name: string | null) {
    setCategory(name);
    setPickCategory(false);
    setActions(undefined);
    transition.stopAnimation();
    if (reduceMotion.current) {
      transition.setValue(1);
      return;
    }
    transition.setValue(0.65);
    Animated.timing(transition, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }
  function searchProducts(value: string) {
    setSearch(value);
    const matches = value.trim() ? store.products(value, all) : [];
    const categories = new Set(matches.map((p) => p.category));
    selectCategory(categories.size === 1 ? matches[0].category : null);
  }
  function remove(product: Product) {
    const used = store.productHasSales(product.id);
    Alert.alert(
      'Hapus produk?',
      used
        ? `${product.name} sudah pernah terjual. Produk akan dinonaktifkan agar riwayat transaksi tetap aman. Tersedia kembali melalui tampilan produk nonaktif.`
        : `${product.name} belum pernah terjual dan akan dihapus permanen.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: used ? 'Nonaktifkan' : 'Hapus',
          style: 'destructive',
          onPress: () => {
            try {
              store.deleteProduct(product.id);
              onChanged();
            } catch (e) {
              showError(e);
            }
          },
        },
      ],
    );
  }
  const tools: FloatingAction[] = [
    { title: 'Tambah produk', icon: 'plus', right: 108, bottom: 12, run: () => setForm(null) },
    { title: 'Kelola & cetak', icon: 'printer', right: 76, bottom: 82, run: () => setManage(true) },
    {
      title: 'Pilih kategori produk',
      icon: 'tag',
      right: 8,
      bottom: 116,
      run: () => setPickCategory(true),
    },
  ];
  return (
    <View style={[ui.fill, { backgroundColor: '#FFFFFF' }]}>
      <View style={ui.fill} importantForAccessibility={toolsOpen ? 'no-hide-descendants' : 'auto'}>
        <View
          style={{
            height: 50,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 8,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali ke Beranda"
            onPress={onBack}
            style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="backSmall" size={22} color="#201C2B" />
          </Pressable>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 64,
              right: 64,
              minHeight: 48,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              accessibilityRole="header"
              style={{
                fontSize: 22,
                lineHeight: 28,
                fontWeight: '700',
                color: '#201C2B',
                includeFontPadding: false,
              }}
            >
              Produk
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Buka keranjang"
            onPress={onCashier}
            style={{ width: 64, height: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="cart" size={24} color={colors.primary} />
          </Pressable>
        </View>
        <View
          style={{
            minHeight: 48,
            marginHorizontal: 16,
            marginTop: 6,
            marginBottom: 10,
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: searchFocused ? colors.primary : colors.border,
            borderRadius: 14,
            backgroundColor: searchFocused ? colors.paper : colors.background,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Icon name="search" size={21} color={searchFocused ? colors.primary : colors.muted} />
          <TextInput
            accessibilityLabel="Cari produk"
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            value={search}
            onChangeText={searchProducts}
            placeholder="Cari produk..."
            placeholderTextColor="#817A8F"
            selectionColor={colors.primary}
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: 48,
              fontSize: 14,
              color: '#201C2B',
              padding: 0,
            }}
          />
        </View>

        <ConnectedTabs
          tabs={tabs}
          value={category === null ? 'all' : `category:${category}`}
          onChange={(id) => selectCategory(id === 'all' ? null : id.slice(9))}
        />
        <View style={{ flex: 1, marginTop: -1, backgroundColor: panelColor, overflow: 'hidden' }}>
          <Animated.View style={{ flex: 1, opacity: transition }}>
            <FlatList
              numColumns={3}
              initialNumToRender={6}
              maxToRenderPerBatch={6}
              windowSize={7}
              columnWrapperStyle={{ gap: 8 }}
              data={visibleProducts}
              keyExtractor={(p) => p.id}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                paddingHorizontal: 16,
                paddingTop: 12,
                paddingBottom: 108,
                gap: 10,
              }}
              ListEmptyComponent={
                <Empty
                  title={
                    search
                      ? 'Produk tidak ditemukan'
                      : category
                        ? 'Belum ada produk di kategori ini'
                        : 'Belum ada produk'
                  }
                  body="Tambahkan produk di sini atau masukkan produk custom saat transaksi."
                />
              }
              renderItem={({ item, index }) => (
                <ProductCard
                  product={item}
                  index={index}
                  photo={productPhoto(item.id)}
                  width={columnWidth}
                  selected={actions === item.id}
                  onSelect={selectProduct}
                />
              )}
            />
          </Animated.View>
        </View>
      </View>
      <FloatingActions
        open={toolsOpen}
        label="aksi produk"
        icon="packagePlus"
        actions={tools}
        onClose={() => setToolsOpen(false)}
        onToggle={() => {
          setActions(undefined);
          setToolsOpen(!toolsOpen);
        }}
      />
      {selectedProduct && (
        <Sheet title={selectedProduct.name} surface="paper" onClose={() => setActions(undefined)}>
          <Page>
            {(
              [
                ['printer', 'Print', () => setPrintProduct(selectedProduct)],
                ['info', 'Detail', () => setDetail(selectedProduct)],
                ['edit', 'Edit', () => setForm(selectedProduct)],
                ['trash', 'Hapus', () => remove(selectedProduct)],
              ] as const
            ).map(([icon, title, run]) => (
              <Pressable
                key={title}
                accessibilityRole="button"
                onPress={() => {
                  setActions(undefined);
                  run();
                }}
                style={({ pressed }) => [
                  ui.row,
                  {
                    minHeight: 52,
                    paddingHorizontal: 12,
                    borderRadius: 14,
                    backgroundColor: pressed ? colors.background : colors.paper,
                  },
                  pressed && ui.pressed,
                ]}
              >
                <Icon name={icon} size={22} color={title === 'Hapus' ? colors.red : colors.ink} />
                <Text
                  style={{
                    fontSize: 16,
                    lineHeight: 20,
                    fontWeight: '700',
                    color: title === 'Hapus' ? colors.red : colors.ink,
                    marginLeft: 4,
                    includeFontPadding: false,
                  }}
                >
                  {title}
                </Text>
              </Pressable>
            ))}
          </Page>
        </Sheet>
      )}
      {detail && (
        <Sheet title="Detail produk" onClose={() => setDetail(undefined)}>
          <Page>
            <ProductDetailPhoto photo={productPhoto(detail.id)} name={detail.name} />
            <Text style={ui.title}>{detail.name}</Text>
            <Text style={ui.price}>{rupiah(detail.price)}</Text>
            <Text style={ui.text}>Kategori: {detail.category}</Text>
            <Text style={ui.text}>Kode: {detail.code}</Text>
            <Text style={ui.text}>Satuan: {detail.unit}</Text>
            <Text style={ui.text}>{detail.active ? 'Aktif' : 'Nonaktif'}</Text>
            {!!detail.barcode && <Barcode value={detail.barcode} />}
            <Button
              title="Edit produk"
              icon="edit"
              onPress={() => {
                setForm(detail);
                setDetail(undefined);
              }}
            />
          </Page>
        </Sheet>
      )}

      {manage && (
        <Sheet title="Kelola & cetak" onClose={() => setManage(false)}>
          <Page>
            <Button
              icon="plus"
              title="Tambah produk"
              onPress={() => {
                setManage(false);
                setForm(null);
              }}
            />
            <Button
              icon="tag"
              title="Pilih kategori produk"
              variant="secondary"
              onPress={() => {
                setManage(false);
                setPickCategory(true);
              }}
            />
            <View style={ui.between}>
              <Text style={ui.text}>Tampilkan produk nonaktif</Text>
              <Switch
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.white}
                accessibilityLabel="Tampilkan produk nonaktif"
                value={all}
                onValueChange={(value) => {
                  setAll(value);
                  setActions(undefined);
                }}
              />
            </View>
            <ProductFiles store={store} onChanged={onChanged} />
            <Button
              icon="printer"
              title="Cetak barcode banyak produk"
              variant="secondary"
              onPress={() => setBatchPrint(true)}
            />
          </Page>
        </Sheet>
      )}
      {batchPrint && (
        <ProductBarcodePrint
          store={store}
          products={store.products('', true)}
          onClose={() => setBatchPrint(false)}
        />
      )}
      {printProduct && (
        <ProductBarcodePrint
          store={store}
          product={printProduct}
          onClose={() => setPrintProduct(undefined)}
        />
      )}
      {pickCategory && (
        <CategoryPicker
          store={store}
          products={products}
          selected={category}
          onSelect={selectCategory}
          onClose={() => setPickCategory(false)}
          onChanged={onChanged}
        />
      )}
      {form !== undefined && (
        <ProductForm
          store={store}
          product={form}
          initialCategory={category ?? undefined}
          onClose={() => setForm(undefined)}
          onSaved={onChanged}
        />
      )}
    </View>
  );
}
