import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Store } from '../data/store';
import type { CartItem } from '../domain/types';
import { localDay, rupiah } from '../domain/money';
import { Settings } from './Settings';
import { Reports } from './Reports';
import { Cashier } from './Cashier';
import { Catalog } from './Catalog';
import { Customers } from './Customers';
import { History, SaleDetails } from './History';
import { Icon, type IconName } from './Icon';
import { colors, ui } from './shared';
import Svg, { Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const tabs = ['Beranda', 'Kasir', 'Produk', 'Pelanggan', 'Riwayat', 'Laporan'] as const;
type Tab = typeof tabs[number];
const tabIcons: Record<Tab, IconName> = { Beranda: 'home', Kasir: 'calculator', Produk: 'package', Pelanggan: 'users', Riwayat: 'receipt', Laporan: 'trend' };

export function PosApp({ store, onLock }: { store: Store; onLock: () => void }) {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('Beranda'), [cart, setCart] = useState<CartItem[]>([]), [selectedSale, setSelectedSale] = useState<string>();
  const [settings, setSettings] = useState(false), [original, setOriginal] = useState(false);
  const [, setRevision] = useState(0);
  const orderKey = useRef<string | null>(null);
  const refresh = () => setRevision(value => value + 1);
  function lock() {
    if (cart.length) Alert.alert('Kunci aplikasi?', 'Keranjang yang belum dibayar akan dibuang. Produk custom belum disimpan ke katalog.', [{ text: 'Batal', style: 'cancel' }, { text: 'Kunci aplikasi', onPress: onLock }]);
    else onLock();
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tab !== 'Beranda') { setTab('Beranda'); return true; }
      if (cart.length) { Alert.alert('Transaksi belum selesai', 'Keranjang tetap tersimpan selama aplikasi terbuka. Selesaikan transaksi atau kosongkan keranjang sebelum keluar.'); return true; }
      return false;
    }); return () => sub.remove();
  }, [tab, cart.length]);
  useEffect(() => { const sub = AppState.addEventListener('change', state => { if (state === 'active') refresh(); }); const timer = setInterval(refresh, 60000); return () => { sub.remove(); clearInterval(timer); }; }, []);
  function restored() { setCart([]); orderKey.current = null; setSelectedSale(undefined); setOriginal(false); refresh(); setTab('Beranda'); }
  function openSale(id: string) { setOriginal(false); setSelectedSale(id); }
  function checkoutKey() { if (!orderKey.current) orderKey.current = store.id(); return orderKey.current; }
  function complete(id: string) { setCart([]); orderKey.current = null; refresh(); setOriginal(true); setSelectedSale(id); setTab('Riwayat'); }
  return <View style={[ui.fill, tab === 'Kasir' && { backgroundColor: '#FAF7FF' }]}>
    {tab === 'Kasir' && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -insets.top, height: insets.top, backgroundColor: '#FAF7FF' }} />}
    <View style={[ui.between, { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 6 }, tab === 'Kasir' && { minHeight: 72 }]}>
      <View style={[ui.row, ui.fill]}><View style={ui.fill}><Text numberOfLines={1} style={[ui.heading, { marginTop: 0 }, tab === 'Kasir' && { fontSize: 20, color: '#141026' }]}>{store.setting('storeName') || 'Toko saya'}</Text></View></View>
      {tab === 'Kasir' ? <>{([['settings', 'Pengaturan', () => setSettings(true)], ['lock', 'Kunci', lock]] as const).map(([icon, label, run]) => <Pressable key={icon} accessibilityRole="button" accessibilityLabel={label} onPress={run} style={{ width: 48, height: 48, borderRadius: 16, borderWidth: 1, borderColor: '#EDE5FA', backgroundColor: '#FDFBFF', alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} color="#7500ED" size={24} /></Pressable>)}</> : <><IconButton icon="settings" label="Pengaturan" onPress={() => setSettings(true)} /><IconButton icon="lock" label="Kunci" onPress={lock} /></>}
    </View>
    <View style={ui.fill}>
      {tab === 'Beranda' && <Dashboard store={store} cartCount={cart.length} onCashier={() => setTab('Kasir')} onCatalog={() => setTab('Produk')} onSettings={() => setSettings(true)} onCustomers={() => setTab('Pelanggan')} />}
      {tab === 'Kasir' && <Cashier store={store} cart={cart} onCart={setCart} checkoutKey={checkoutKey} onComplete={complete} onChanged={refresh} />}
      {tab === 'Produk' && <Catalog store={store} onChanged={refresh} onBack={() => setTab('Beranda')} onCashier={() => setTab('Kasir')} />}
      {tab === 'Pelanggan' && <Customers store={store} onChanged={refresh} onSale={openSale} />}
      {tab === 'Laporan' && <Reports store={store} onSale={openSale} />}
      {tab === 'Riwayat' && <History store={store} onOpen={openSale} />}
    </View>
    <View accessibilityRole="tablist" style={{ backgroundColor: colors.paper, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 0, paddingTop: 5, paddingBottom: 5, flexDirection: 'row' }}>
      {tabs.map(t => <Pressable key={t} accessibilityRole="tab" accessibilityLabel={t} accessibilityState={{ selected: tab === t }} accessibilityHint={t === 'Kasir' ? `${cart.length} baris di keranjang` : undefined} onPress={() => setTab(t)} style={({ pressed }) => [{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 8, backgroundColor: 'transparent' }, pressed && ui.pressed]}>
        <View><Icon name={tabIcons[t]} size={21} color={tab === t ? '#7028FF' : '#625C70'} />{t === 'Kasir' && cart.length > 0 && <View style={{ position: 'absolute', right: -9, top: -6, backgroundColor: colors.primary, borderRadius: 8, minWidth: 16, paddingHorizontal: 3, alignItems: 'center' }}><Text style={{ fontSize: 9, color: '#fff', fontWeight: '800' }}>{cart.length > 99 ? '99+' : cart.length}</Text></View>}</View>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ maxWidth: '100%', fontSize: 10, fontWeight: tab === t ? '700' : '400', color: tab === t ? '#7028FF' : '#625C70' }}>{t}</Text>
      </Pressable>)}
    </View>
    {settings && <Settings store={store} onChanged={refresh} onRestored={restored} onClose={() => setSettings(false)} onLock={lock} />}
    {selectedSale && <SaleDetails store={store} id={selectedSale} original={original} onChanged={refresh} onClose={() => setSelectedSale(undefined)} />}
  </View>;
}

function ShopIllustration() {
  return <Svg width={112} height={112} viewBox="0 0 112 112" accessible={false}>
    <Rect x="7" y="37" width="98" height="66" rx="8" fill="#BA95FF" />
    <Rect x="18" y="48" width="36" height="31" rx="4" fill="#F7F2FF" />
    <Rect x="65" y="51" width="27" height="52" rx="5" fill="#7425F5" />
    <Path d="M1 35 16 9h80l15 26Z" fill="#A879FF" />
    <Path d="m33 9-6 26h19l5-26ZM67 9v26h18L84 9Z" fill="#7425F5" />
    <Path d="M1 35h110v6a7 7 0 0 1-7 7H8a7 7 0 0 1-7-7Z" fill="#8D49FA" />
  </Svg>;
}
const compactMoney = (amount: number) => rupiah(amount).replace(/^Rp\s+/, 'Rp');
function Dashboard({ store, cartCount, onCashier, onCatalog, onSettings, onCustomers }: { store: Store; cartCount: number; onCashier: () => void; onCatalog: () => void; onSettings: () => void; onCustomers: () => void }) {
  const day = localDay(), sales = store.sales(), customers = store.customers();
  const today = sales.filter(s => s.local_day === day), month = sales.filter(s => s.local_day.startsWith(day.slice(0, 7)));
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={home.page}>
    <View style={home.summary}><View style={ui.between}><Text style={home.heading}>Ringkasan toko</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingRight: 22 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#148449' }} /><Text style={{ fontSize: 12, color: '#148449', includeFontPadding: false }}>Offline</Text></View></View><Text style={home.date}>{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</Text></View>
    <View style={home.hero}>
      <Text style={home.heroLabel}>Pendapatan hari ini</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={home.total}>{compactMoney(today.reduce((sum, s) => sum + s.total, 0))}</Text>
      <View pointerEvents="none" style={home.shop}><ShopIllustration /></View>
      <Pressable accessibilityRole="button" accessibilityLabel={cartCount ? `Lanjutkan keranjang (${cartCount})` : 'Mulai transaksi'} onPress={onCashier} style={({ pressed }) => [home.start, pressed && ui.pressed]}><Icon name="monitor" size={21} color="#FFFFFF" /><Text numberOfLines={1} adjustsFontSizeToFit style={home.startText}>{cartCount ? `Lanjutkan (${cartCount})` : 'Mulai transaksi'}</Text><Icon name="forward" size={20} color="#FFFFFF" /></Pressable>
    </View>
    <View style={home.services}>
      <Pressable accessibilityRole="button" onPress={onSettings} style={({ pressed }) => [home.service, pressed && ui.pressed]}><Icon name="upload" size={22} color="#7028FF" /><View style={{ flex: 1, gap: 5 }}><Text style={home.serviceTitle}>Backup data</Text><Text style={home.small}>Simpan salinan data toko</Text></View><Text style={home.link}>Backup</Text></Pressable>
      <View style={home.rule} />
      <Pressable accessibilityRole="button" accessibilityLabel="Lihat kasbon pelanggan" onPress={onCustomers} style={({ pressed }) => [home.service, pressed && ui.pressed]}><Icon name="wallet" size={22} color="#AD720C" /><View style={{ flex: 1, gap: 5 }}><Text style={home.serviceTitle}>Kasbon pelanggan</Text><Text style={home.small}>Total belum dibayar</Text></View><View style={{ alignItems: 'center', gap: 4, width: 104 }}><Text numberOfLines={1} adjustsFontSizeToFit style={home.debt}>{compactMoney(customers.reduce((sum, c) => sum + c.balance, 0))}</Text><Text style={home.link}>Lihat detail</Text></View></Pressable>
    </View>
    <Text style={home.statisticsTitle}>Statistik toko</Text>
    <View style={home.statistics}>
      <View style={home.statRow}><Pressable accessibilityRole="button" accessibilityLabel="Kelola produk" onPress={onCatalog} style={[home.stat, { flex: 1.1 }]}><Text style={home.small}>Produk</Text><Text style={home.statValue}>{store.products().length}</Text></Pressable><View style={home.verticalRule} /><View style={home.stat}><Text style={home.small}>Pelanggan</Text><Text style={home.statValue}>{customers.length}</Text></View></View>
      <View style={home.rule} />
      <View style={home.statRow}><View style={[home.stat, { flex: 1.1 }]}><Text style={home.small}>Transaksi bulan ini</Text><Text style={home.statValue}>{month.length}</Text></View><View style={home.verticalRule} /><View style={home.stat}><Text style={home.small}>Pendapatan bulan ini</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={home.statValue}>{compactMoney(month.reduce((sum, s) => sum + s.total, 0))}</Text></View></View>
    </View>
  </ScrollView>;
}
const home = StyleSheet.create({
  header: { height: 50, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  store: { flex: 1, fontSize: 22, lineHeight: 28, fontWeight: '700', color: '#1F1B29', includeFontPadding: false },
  settings: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  page: { paddingHorizontal: 20, paddingTop: 13, paddingBottom: 24 },
  summary: { height: 44, marginBottom: 12, gap: 6 }, heading: { fontSize: 18, lineHeight: 22, fontWeight: '700', color: '#1F1B29', includeFontPadding: false },
  date: { fontSize: 12, lineHeight: 16, color: '#817A8F', includeFontPadding: false },
  hero: { height: 168, borderRadius: 20, backgroundColor: '#F2ECFC', padding: 16, marginBottom: 14 },
  heroLabel: { fontSize: 14, lineHeight: 18, color: '#817A8F', includeFontPadding: false, marginTop: 4 },
  total: { fontSize: 34, lineHeight: 42, fontWeight: '700', color: '#1F1B29', includeFontPadding: false, marginTop: 8, width: '60%', fontVariant: ['tabular-nums'] },
  shop: { position: 'absolute', right: 25, top: 31 },
  start: { position: 'absolute', left: 16, bottom: 16, width: '62.3%', height: 44, borderRadius: 11, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#6522DB' },
  startText: { flex: 1, color: '#FFFFFF', fontSize: 14, fontWeight: '700', includeFontPadding: false },
  services: { height: 148, borderWidth: 1, borderColor: '#E7E2F0', borderRadius: 15, backgroundColor: '#FFFFFF', paddingHorizontal: 12, marginBottom: 18 },
  service: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 4 },
  serviceTitle: { fontSize: 14, lineHeight: 18, fontWeight: '700', color: '#1F1B29', includeFontPadding: false },
  small: { fontSize: 11, lineHeight: 16, color: '#817A8F', includeFontPadding: false },
  link: { fontSize: 12, lineHeight: 16, color: '#7028FF', fontWeight: '700', includeFontPadding: false, paddingHorizontal: 16 },
  debt: { fontSize: 20, lineHeight: 24, fontWeight: '700', color: '#1F1B29', includeFontPadding: false, fontVariant: ['tabular-nums'] },
  rule: { height: 1, backgroundColor: '#E7E2F0' },
  statisticsTitle: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: '#1F1B29', includeFontPadding: false, marginBottom: 8 },
  statistics: { height: 180, borderRadius: 16, borderWidth: 1, borderColor: '#E7E2F0', backgroundColor: '#FFFFFF', paddingHorizontal: 15 },
  statRow: { flex: 1, flexDirection: 'row', alignItems: 'center' }, stat: { flex: 1, gap: 7, paddingVertical: 4 },
  verticalRule: { width: 1, height: 58, backgroundColor: '#E7E2F0', marginRight: 15 },
  statValue: { fontSize: 26, lineHeight: 32, fontWeight: '700', color: '#1F1B29', includeFontPadding: false, fontVariant: ['tabular-nums'] },
});
