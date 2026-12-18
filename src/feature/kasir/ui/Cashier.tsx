import { useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  FlatList,
  Image,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { scanProductBarcode } from '../../../shared/adapters/camera';
import type { Store } from '../../../shared/data/store';
import { rupiah } from '../../../shared/domain/money';
import type { CartItem, Product } from '../../../shared/domain/types';
import { AppAlert as Alert } from '../../../shared/ui/AppAlert';
import { ConfirmationDialog } from '../../../shared/ui/ConfirmationDialog';
import { FloatingActions, type FloatingAction } from '../../../shared/ui/FloatingActions';
import { Icon } from '../../../shared/ui/Icon';
import { Sheet } from '../../../shared/ui/Sheet';
import { SwipeReveal } from '../../../shared/ui/SwipeReveal';
import { useTheme } from '../../../shared/ui/ThemeProvider';
import { showError } from '../../../shared/ui/showError';

import { findBarcodeProduct } from '../../produk/domain/barcode';
import { addProduct, cartTotal, changeQuantity } from '../domain/cart';
import { useCashierStyles } from './Cashier.styles';
import { CustomProductForm } from './CustomProductForm';
import { PaymentForm } from './PaymentForm';
import { PhotoProductPicker } from './PhotoProductPicker';
import { ProductPicker } from './ProductPicker';
import { QuantityForm } from './QuantityForm';
import { VoiceOrderSheet, type CustomPrefill, type VoiceSelection } from './VoiceOrderSheet';

type CashierProps = {
  store: Store;
  cart: CartItem[];
  onCart: (cart: CartItem[]) => void;
  checkoutKey: () => string;
  onComplete: (id: string) => void;
  onChanged: () => void;
};

export function Cashier({ store, cart, onCart, checkoutKey, onComplete, onChanged }: CashierProps) {
  const { ui, colors } = useTheme();

  const cashierStyles = useCashierStyles();

  const [picker, setPicker] = useState(false);
  const [custom, setCustom] = useState(false);
  const [customPrefill, setCustomPrefill] = useState<CustomPrefill>();
  const [voice, setVoice] = useState(false);
  const [voiceInitial, setVoiceInitial] = useState('');
  const [voiceAutoListen, setVoiceAutoListen] = useState(true);
  const [payment, setPayment] = useState(false);
  const [edit, setEdit] = useState<CartItem>();
  const [scanning, setScanning] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [swipe, setSwipe] = useState<string>();
  const [footerHeight, setFooterHeight] = useState(96);
  const [photoPicker, setPhotoPicker] = useState(false);
  const [scanOptions, setScanOptions] = useState(false);
  const { height: screenHeight } = useWindowDimensions();
  const scanLock = useRef(false);
  useEffect(() => {
    if (!swipe) {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setSwipe(undefined);
      return true;
    });
    return () => subscription.remove();
  }, [swipe]);
  function clearCart() {
    setConfirmClear(true);
  }
  function change(item: CartItem, qty: number) {
    try {
      onCart(changeQuantity(cart, item.key, qty));
    } catch (e) {
      showError(e);
    }
  }
  const actions: FloatingAction[] = [
    { title: 'Pilih produk', icon: 'package', right: 112, bottom: 12, run: () => setPicker(true) },
    {
      title: 'Catat suara',
      icon: 'mic',
      right: 96,
      bottom: 72,
      run: () => {
        setVoiceInitial('');
        setVoiceAutoListen(true);
        setVoice(true);
      },
    },
    {
      title: 'Custom',
      icon: 'edit',
      right: 52,
      bottom: 104,
      run: () => {
        setVoiceInitial('');
        setCustomPrefill(undefined);
        setCustom(true);
      },
    },
    {
      title: scanning ? 'Membuka kamera…' : 'Scan',
      icon: 'scan',
      right: 0,
      bottom: 116,
      run: () => setScanOptions(true),
      disabled: scanning,
    },
  ];
  function add(p: Product, count = 1) {
    try {
      onCart(addProduct(cart, p, store.id(), count));
      setPicker(false);
      return true;
    } catch (e) {
      showError(e);
      return false;
    }
  }
  function addVoiceSelections(selections: VoiceSelection[], remainingText: string) {
    try {
      let next = cart;
      for (const item of selections) {
        next = addProduct(next, item.product, store.id(), item.qty);
      }
      onCart(next);
      if (!remainingText) {
        setVoice(false);
        setVoiceInitial('');
      }
      return true;
    } catch (e) {
      showError(e);
      return false;
    }
  }
  function openCustomFromVoice(prefill: CustomPrefill, remainingText: string) {
    setVoice(false);
    setVoiceInitial(remainingText);
    setVoiceAutoListen(false);
    setCustomPrefill(prefill);
    setCustom(true);
  }
  function closeCustom() {
    setCustom(false);
    setCustomPrefill(undefined);
    if (voiceInitial) {
      setVoice(true);
    }
  }
  async function scan() {
    if (scanLock.current) {
      return;
    }
    scanLock.current = true;
    setScanning(true);
    try {
      const barcode = await scanProductBarcode();
      if (!barcode) {
        return;
      }
      const p = findBarcodeProduct(store.productsForBarcode(barcode), barcode);
      if (p) {
        add(p);
      } else {
        Alert.alert(
          'Barcode belum terdaftar',
          'Gunakan produk custom untuk transaksi ini. Barcode dapat dilengkapi kemudian dari menu Produk.',
          [
            { text: 'Batal', style: 'cancel' },
            { text: 'Produk custom', onPress: () => setCustom(true) },
          ],
        );
      }
    } catch (e) {
      showError(e);
    } finally {
      scanLock.current = false;
      setScanning(false);
    }
  }
  function addCustom(item: CartItem) {
    if (cart.length >= 500) {
      throw new Error('Maksimal 500 baris per transaksi.');
    }
    const next = [...cart, item];
    cartTotal(next);
    onCart(next);
  }
  return (
    <View style={[ui.fill, { backgroundColor: colors.background }]}>
      <FlatList
        data={cart}
        keyExtractor={(item) => item.key}
        contentContainerStyle={cashierStyles.page}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        importantForAccessibility={actionsOpen ? 'no-hide-descendants' : 'auto'}
        ListHeaderComponent={
          <View style={[ui.between, { marginBottom: 2 }]}>
            <Text style={cashierStyles.title}>Kasir</Text>
            <Text style={cashierStyles.count}>{cart.length} barang</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={cashierStyles.empty}>
            <View style={cashierStyles.emptyIcon}>
              <Icon name="cart" size={42} color={colors.primaryInk} />
            </View>
            <Text style={cashierStyles.emptyTitle}>Keranjang masih kosong</Text>
            <Text style={cashierStyles.emptyBody}>
              Pilih produk katalog, catat dengan suara, atau tulis produk custom.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <SwipeReveal
            open={swipe === item.key}
            onOpen={() => setSwipe(item.key)}
            onClose={() => setSwipe(undefined)}
            label={`Hapus ${item.name}`}
            onAction={() => {
              onCart(cart.filter((i) => i.key !== item.key));
              setSwipe(undefined);
            }}
          >
            <View style={cashierStyles.product}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Aksi ${item.name}`}
                accessibilityHint="Tampilkan tombol hapus produk"
                onPress={() => setSwipe(swipe === item.key ? undefined : item.key)}
                style={cashierStyles.thumbnail}
              >
                {item.productId && store.setting(`productPhoto:${item.productId}`) ? (
                  <Image
                    source={{ uri: store.setting(`productPhoto:${item.productId}`) }}
                    accessibilityLabel={`Foto ${item.name}`}
                    resizeMode="contain"
                    style={{ width: 44, height: 52, borderRadius: 8 }}
                  />
                ) : (
                  <Icon name="package" size={30} color={colors.primary} />
                )}
              </Pressable>
              <View style={{ flex: 1, gap: 2 }}>
                <Text numberOfLines={2} style={cashierStyles.name}>
                  {item.name}
                </Text>
                <Text style={cashierStyles.description}>
                  {rupiah(item.price)}/{item.unit}
                  {item.productId ? '' : ' · Baru'}
                </Text>
                <Text style={cashierStyles.unitPrice}>{rupiah(item.price * item.qty)}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 2 }}>
                <View style={cashierStyles.quantity}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Kurangi ${item.name}`}
                    accessibilityState={{ disabled: item.qty === 1 }}
                    disabled={item.qty === 1}
                    onPress={() => change(item, item.qty - 1)}
                    style={[cashierStyles.quantityButton, item.qty === 1 && { opacity: 0.35 }]}
                  >
                    <Icon name="minus" size={22} color={colors.primary} />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Ubah jumlah ${item.name}, ${item.qty} ${item.unit}`}
                    onPress={() => setEdit(item)}
                    style={cashierStyles.quantityButton}
                  >
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.55}
                      style={cashierStyles.quantityText}
                    >
                      {item.qty}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Tambah jumlah ${item.name}`}
                    onPress={() => change(item, item.qty + 1)}
                    style={cashierStyles.quantityButton}
                  >
                    <Icon name="plus" size={22} color={colors.primary} />
                  </Pressable>
                </View>
              </View>
            </View>
          </SwipeReveal>
        )}
      />
      <View
        onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
        style={cashierStyles.footer}
        importantForAccessibility={actionsOpen ? 'no-hide-descendants' : 'auto'}
      >
        <SwipeReveal
          open={swipe === 'payment'}
          disabled={!cart.length}
          onOpen={() => setSwipe('payment')}
          onClose={() => setSwipe(undefined)}
          label="Kosongkan keranjang"
          onAction={clearCart}
        >
          <View style={cashierStyles.payment}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Total pembayaran ${rupiah(cartTotal(cart))}, tampilkan Kosongkan keranjang`}
              accessibilityHint="Geser panel ke kiri atau ketuk untuk menampilkan aksi Kosongkan"
              disabled={!cart.length}
              onPress={() => setSwipe(swipe === 'payment' ? undefined : 'payment')}
              style={{ flex: 1, gap: 3, minHeight: 48, justifyContent: 'center' }}
            >
              <Text style={cashierStyles.paymentLabel}>Total pembayaran</Text>
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                minimumFontScale={0.5}
                style={cashierStyles.total}
              >
                {rupiah(cartTotal(cart))}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Lanjut bayar"
              accessibilityState={{ disabled: !cart.length }}
              disabled={!cart.length}
              onPress={() => {
                setSwipe(undefined);
                setPayment(true);
              }}
              style={[cashierStyles.payButton, !cart.length && { opacity: 0.4 }]}
            >
              <Icon name="wallet" size={23} color="#FFFFFF" />
              <Text style={cashierStyles.payText}>Lanjut bayar</Text>
            </Pressable>
          </View>
        </SwipeReveal>
      </View>
      <FloatingActions
        open={actionsOpen}
        label="aksi kasir"
        bottom={footerHeight + 24}
        actions={actions}
        onClose={() => setActionsOpen(false)}
        onToggle={() => {
          setSwipe(undefined);
          setActionsOpen(!actionsOpen);
        }}
      />
      {confirmClear && (
        <ConfirmationDialog
          title="Kosongkan keranjang?"
          message="Semua barang akan dikeluarkan dari keranjang. Produk custom yang belum dibayar belum tersimpan ke katalog."
          summary={`${cart.length} jenis produk · ${cart.reduce((sum, item) => sum + item.qty, 0)} barang\nTotal ${rupiah(cartTotal(cart))}`}
          confirmLabel="Ya, kosongkan"
          destructive
          onCancel={() => setConfirmClear(false)}
          onConfirm={() => {
            onCart([]);
            setSwipe(undefined);
            setConfirmClear(false);
          }}
        />
      )}
      {scanOptions && (
        <Sheet
          title="Scan produk"
          onClose={() => setScanOptions(false)}
          bottomHeight={Math.min(screenHeight * 0.8, 260)}
        >
          <View style={{ paddingHorizontal: 20, paddingBottom: 16, gap: 8 }}>
            <Text style={ui.muted}>Pilih cara mencari produk.</Text>
            {(
              [
                {
                  title: 'Foto kemasan',
                  description: 'Cari kandidat dari foto produk katalog.',
                  icon: 'camera',
                  run: () => {
                    setScanOptions(false);
                    setPhotoPicker(true);
                  },
                },
                {
                  title: 'Barcode',
                  description: 'Pindai barcode untuk memilih produk.',
                  icon: 'scan',
                  run: () => {
                    setScanOptions(false);
                    void scan();
                  },
                },
              ] as const
            ).map((option) => (
              <Pressable
                key={option.title}
                accessibilityRole="button"
                onPress={option.run}
                style={({ pressed }) => [
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    minHeight: 62,
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.paper,
                  },
                  pressed && ui.pressed,
                ]}
              >
                <Icon name={option.icon} size={22} />
                <View style={[ui.fill, { gap: 2 }]}>
                  <Text style={[ui.productName, { fontSize: 14 }]}>{option.title}</Text>
                  <Text style={{ fontSize: 12, lineHeight: 17, color: colors.muted }}>
                    {option.description}
                  </Text>
                </View>
                <Icon name="forward" size={18} />
              </Pressable>
            ))}
          </View>
        </Sheet>
      )}
      {photoPicker && (
        <PhotoProductPicker
          store={store}
          onChoose={add}
          onClose={() => setPhotoPicker(false)}
          onManual={() => {
            setPhotoPicker(false);
            setPicker(true);
          }}
        />
      )}
      {picker && <ProductPicker store={store} onChoose={add} onClose={() => setPicker(false)} />}
      {voice && (
        <VoiceOrderSheet
          store={store}
          initialText={voiceInitial}
          autoListen={voiceAutoListen}
          onAddItems={addVoiceSelections}
          onCustom={openCustomFromVoice}
          onClose={() => {
            setVoice(false);
            setVoiceInitial('');
          }}
        />
      )}
      {custom && (
        <CustomProductForm
          store={store}
          initial={customPrefill}
          onAdd={addCustom}
          onUse={add}
          onClose={closeCustom}
        />
      )}
      {edit && (
        <QuantityForm
          item={edit}
          onClose={() => setEdit(undefined)}
          onSave={(qty) => onCart(changeQuantity(cart, edit.key, qty))}
        />
      )}
      {payment && (
        <PaymentForm
          store={store}
          cart={cart}
          checkoutKey={checkoutKey}
          onChanged={onChanged}
          onClose={() => setPayment(false)}
          onComplete={(id) => {
            setPayment(false);
            onComplete(id);
          }}
        />
      )}
    </View>
  );
}
