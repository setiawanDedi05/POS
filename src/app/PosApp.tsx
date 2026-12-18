import { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Dashboard } from '../feature/beranda/ui/Dashboard';
import { Cashier } from '../feature/kasir/ui/Cashier';
import { Reports } from '../feature/laporan/ui/Reports';
import { Customers } from '../feature/pelanggan/ui/Customers';
import { Settings } from '../feature/pengaturan/ui/Settings';
import { Catalog } from '../feature/produk/ui/Catalog';
import { History } from '../feature/riwayat/ui/History';
import { SaleDetails } from '../feature/riwayat/ui/SaleDetails';
import type { Store } from '../shared/data/store';
import { DEFAULT_PRIMARY, PRIMARY_COLOR_SETTING } from '../shared/domain/appTheme';
import type { CartItem } from '../shared/domain/types';
import { DeferredContent } from '../shared/ui/DeferredContent';
import { AppAlert as Alert } from '../shared/ui/AppAlert';
import { Icon, type IconName } from '../shared/ui/Icon';
import { useTheme } from '../shared/ui/ThemeProvider';

const tabs = ['Beranda', 'Kasir', 'Produk', 'Riwayat'] as const;
type Tab = (typeof tabs)[number];
type Screen = Tab | 'Pelanggan' | 'Kasbon' | 'Laporan' | 'Pengaturan';
const tabIcons: Record<Tab, IconName> = {
  Beranda: 'home',
  Kasir: 'calculator',
  Produk: 'package',
  Riwayat: 'receipt',
};

type PosAppProps = { store: Store; onLock: () => void };

export function PosApp({ store, onLock }: PosAppProps) {
  const { ui, colors, setPrimary } = useTheme();

  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Screen>('Beranda');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedSale, setSelectedSale] = useState<string>();
  const secondary =
    tab === 'Pelanggan' || tab === 'Kasbon' || tab === 'Laporan' || tab === 'Pengaturan';
  const activeTab: Tab = secondary ? 'Beranda' : tab;
  const [original, setOriginal] = useState(false);
  const [revision, setRevision] = useState(0);
  const orderKey = useRef<string | null>(null);
  const refresh = () => setRevision((value) => value + 1);
  function lock() {
    if (cart.length) {
      Alert.alert(
        'Kunci aplikasi?',
        'Keranjang yang belum dibayar akan dibuang. Produk custom belum disimpan ke katalog.',
        [
          { text: 'Batal', style: 'cancel' },
          { text: 'Kunci aplikasi', onPress: onLock },
        ],
      );
    } else {
      onLock();
    }
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tab !== 'Beranda') {
        setTab('Beranda');
        return true;
      }
      if (cart.length) {
        Alert.alert(
          'Transaksi belum selesai',
          'Keranjang tetap tersimpan selama aplikasi terbuka. Selesaikan transaksi atau kosongkan keranjang sebelum keluar.',
        );
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [tab, cart.length]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refresh();
      }
    });
    const timer = setInterval(refresh, 60000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);
  function restored() {
    setPrimary(store.setting(PRIMARY_COLOR_SETTING) || DEFAULT_PRIMARY);
    setCart([]);
    orderKey.current = null;
    setSelectedSale(undefined);
    setOriginal(false);
    refresh();
    setTab('Beranda');
  }
  function openSale(id: string) {
    setOriginal(false);
    setSelectedSale(id);
  }
  function checkoutKey() {
    if (!orderKey.current) {
      orderKey.current = store.id();
    }
    return orderKey.current;
  }
  function complete(id: string) {
    setCart([]);
    orderKey.current = null;
    refresh();
    setOriginal(true);
    setSelectedSale(id);
    setTab('Riwayat');
  }
  return (
    <View style={[ui.fill, tab === 'Kasir' && { backgroundColor: colors.background }]}>
      {tab === 'Kasir' && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: -insets.top,
            height: insets.top,
            backgroundColor: colors.background,
          }}
        />
      )}

      <View style={ui.fill}>
        {secondary && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali ke Beranda"
            onPress={() => setTab('Beranda')}
            style={({ pressed }) => [
              {
                minHeight: 48,
                paddingHorizontal: 20,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                alignSelf: 'flex-start',
              },
              pressed && ui.pressed,
            ]}
          >
            <Icon name="back" size={20} color={colors.primary} />
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.primary }}>Beranda</Text>
          </Pressable>
        )}
        <DeferredContent key={tab} label={`Memuat ${tab.toLowerCase()}…`}>
          {tab === 'Beranda' && (
            <Dashboard
              store={store}
              cartCount={cart.length}
              onCashier={() => setTab('Kasir')}
              onCatalog={() => setTab('Produk')}
              onSettings={() => setTab('Pengaturan')}
              onCustomers={() => setTab('Pelanggan')}
              onDebt={() => setTab('Kasbon')}
              onReports={() => setTab('Laporan')}
              onHistory={() => setTab('Riwayat')}
              onSale={openSale}
            />
          )}
          {tab === 'Kasir' && (
            <Cashier
              store={store}
              cart={cart}
              onCart={setCart}
              checkoutKey={checkoutKey}
              onComplete={complete}
              onChanged={refresh}
            />
          )}
          {tab === 'Produk' && (
            <Catalog
              revision={revision}
              store={store}
              onChanged={refresh}
              onBack={() => setTab('Beranda')}
              onCashier={() => setTab('Kasir')}
            />
          )}
          {(tab === 'Pelanggan' || tab === 'Kasbon') && (
            <Customers
              key={tab}
              store={store}
              debtOnly={tab === 'Kasbon'}
              onChanged={refresh}
              onSale={openSale}
            />
          )}
          {tab === 'Laporan' && <Reports store={store} onSale={openSale} />}
          {tab === 'Riwayat' && <History store={store} onOpen={openSale} />}
          {tab === 'Pengaturan' && (
            <Settings
              store={store}
              onChanged={refresh}
              onRestored={restored}
              onClose={() => setTab('Beranda')}
              onLock={lock}
            />
          )}
        </DeferredContent>
      </View>
      <View
        accessibilityRole="tablist"
        style={{
          backgroundColor: colors.paper,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingHorizontal: 8,
          paddingTop: 4,
          paddingBottom: 4,
          gap: 4,
          flexDirection: 'row',
        }}
      >
        {tabs.map((t) => (
          <Pressable
            key={t}
            accessibilityRole="tab"
            accessibilityLabel={t}
            accessibilityState={{ selected: activeTab === t }}
            accessibilityHint={t === 'Kasir' ? `${cart.length} baris di keranjang` : undefined}
            onPress={() => setTab(t)}
            style={({ pressed }) => [
              {
                flex: 1,
                minHeight: 48,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                borderRadius: 10,
                backgroundColor: activeTab === t ? colors.lavender : 'transparent',
              },
              pressed && ui.pressed,
            ]}
          >
            <View>
              <Icon
                name={tabIcons[t]}
                size={20}
                color={activeTab === t ? colors.primary : '#625C70'}
              />
              {t === 'Kasir' && cart.length > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    right: -9,
                    top: -6,
                    backgroundColor: colors.primary,
                    borderRadius: 8,
                    minWidth: 16,
                    paddingHorizontal: 3,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: 9, color: '#fff', fontWeight: '800' }}>
                    {cart.length > 99 ? '99+' : cart.length}
                  </Text>
                </View>
              )}
            </View>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={{
                maxWidth: '100%',
                fontSize: 11,
                fontWeight: activeTab === t ? '700' : '400',
                color: activeTab === t ? colors.primary : '#625C70',
              }}
            >
              {t}
            </Text>
          </Pressable>
        ))}
      </View>
      {selectedSale && (
        <SaleDetails
          store={store}
          id={selectedSale}
          original={original}
          onChanged={refresh}
          onClose={() => setSelectedSale(undefined)}
        />
      )}
    </View>
  );
}
