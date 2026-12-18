import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { localDay, rupiah } from '../../../shared/domain/money';
import { Icon } from '../../../shared/ui/Icon';
import { ShopIllustration } from '../../../shared/ui/ShopIllustration';
import { ui } from '../../../shared/ui/styles';
import { colors } from '../../../shared/ui/theme';
import { RecentSales } from './RecentSales';

const compactMoney = (amount: number) => rupiah(amount).replace(/^Rp\s+/, 'Rp');
type DashboardProps = {
  store: Store;
  cartCount: number;
  onCashier: () => void;
  onCatalog: () => void;
  onSettings: () => void;
  onCustomers: () => void;
  onReports: () => void;
  onHistory: () => void;
  onSale: (id: string) => void;
};

export function Dashboard({
  store,
  cartCount,
  onCashier,
  onCatalog,
  onSettings,
  onCustomers,
  onReports,
  onHistory,
  onSale,
}: DashboardProps) {
  const day = localDay();
  const sales = store.sales();
  const customers = store.customers();
  const today = sales.filter((s) => s.local_day === day);
  const month = sales.filter((s) => s.local_day.startsWith(day.slice(0, 7)));
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={home.page}>
      <View style={home.summary}>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={home.heading}>Ringkasan toko</Text>
          <Text style={home.date}>
            {new Date().toLocaleDateString('id-ID', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pengaturan"
          onPress={onSettings}
          style={({ pressed }) => [
            { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
            pressed && ui.pressed,
          ]}
        >
          <Icon name="settings" size={21} color={colors.primary} />
        </Pressable>
      </View>
      <View style={home.hero}>
        <View style={ui.between}>
          <Text style={home.heroLabel}>Pendapatan hari ini</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#148449' }} />
            <Text style={{ fontSize: 11, color: '#148449', includeFontPadding: false }}>
              Offline
            </Text>
          </View>
        </View>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={home.total}>
          {compactMoney(today.reduce((sum, s) => sum + s.total, 0))}
        </Text>
        <View pointerEvents="none" style={home.shop}>
          <ShopIllustration />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={cartCount ? `Lanjutkan keranjang (${cartCount})` : 'Mulai transaksi'}
          onPress={onCashier}
          style={({ pressed }) => [home.start, pressed && ui.pressed]}
        >
          <Icon name="monitor" size={21} color="#FFFFFF" />
          <Text numberOfLines={1} adjustsFontSizeToFit style={home.startText}>
            {cartCount ? `Lanjutkan (${cartCount})` : 'Mulai transaksi'}
          </Text>
          <Icon name="forward" size={20} color="#FFFFFF" />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 4 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pelanggan, kelola data"
          onPress={onCustomers}
          style={({ pressed }) => [home.shortcut, pressed && ui.pressed]}
        >
          <Icon name="users" size={20} color={colors.primary} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={home.serviceTitle}>Pelanggan</Text>
            <Text style={home.small}>Kelola data</Text>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Kasbon pelanggan, ${compactMoney(customers.reduce((sum, c) => sum + c.balance, 0))}`}
          onPress={onCustomers}
          style={({ pressed }) => [home.shortcut, pressed && ui.pressed]}
        >
          <Icon name="wallet" size={20} color="#AD720C" />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={home.serviceTitle}>Kasbon</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={home.debt}>
              {compactMoney(customers.reduce((sum, c) => sum + c.balance, 0))}
            </Text>
          </View>
        </Pressable>
      </View>
      <View style={[ui.between, { marginBottom: 2 }]}>
        <Text style={[home.statisticsTitle, { marginBottom: 0 }]}>Statistik toko</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Buka laporan"
          onPress={onReports}
          style={({ pressed }) => [
            { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12 },
            pressed && ui.pressed,
          ]}
        >
          <Text style={[home.link, { paddingHorizontal: 0 }]}>Laporan</Text>
          <Icon name="arrow" size={16} color={colors.primary} />
        </Pressable>
      </View>
      <View style={home.statistics}>
        <View style={home.statRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kelola produk"
            onPress={onCatalog}
            style={[home.stat, { flex: 1.1 }]}
          >
            <Text style={home.small}>Produk</Text>
            <Text style={home.statValue}>{store.products().length}</Text>
          </Pressable>
          <View style={home.verticalRule} />
          <View style={home.stat}>
            <Text style={home.small}>Pelanggan</Text>
            <Text style={home.statValue}>{customers.length}</Text>
          </View>
        </View>
        <View style={home.rule} />
        <View style={home.statRow}>
          <View style={[home.stat, { flex: 1.1 }]}>
            <Text style={home.small}>Transaksi bulan ini</Text>
            <Text style={home.statValue}>{month.length}</Text>
          </View>
          <View style={home.verticalRule} />
          <View style={home.stat}>
            <Text style={home.small}>Pendapatan bulan ini</Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
              style={home.statValue}
            >
              {compactMoney(month.reduce((sum, s) => sum + s.total, 0))}
            </Text>
          </View>
        </View>
      </View>
      <RecentSales sales={sales} onOpen={onSale} onAll={onHistory} />
      <View style={{ flexGrow: 1, minHeight: 10 }} />
      <View style={home.services}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Backup data"
          onPress={onSettings}
          style={({ pressed }) => [home.service, pressed && ui.pressed]}
        >
          <Icon name="upload" size={22} color={colors.primary} />
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={home.serviceTitle}>Backup data</Text>
            <Text style={home.small}>Simpan salinan data toko</Text>
          </View>
          <Text style={[home.link, { paddingHorizontal: 4 }]}>Backup</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
const home = StyleSheet.create({
  page: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  summary: { minHeight: 52, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  heading: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
    color: '#1F1B29',
    includeFontPadding: false,
  },
  date: { fontSize: 12, lineHeight: 16, color: '#817A8F', includeFontPadding: false },
  hero: {
    height: 140,
    borderRadius: 16,
    backgroundColor: '#F2ECFC',
    padding: 12,
    marginBottom: 10,
  },
  heroLabel: { fontSize: 13, lineHeight: 18, color: '#817A8F', includeFontPadding: false },
  total: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
    color: '#1F1B29',
    includeFontPadding: false,
    marginTop: 4,
    width: '60%',
    fontVariant: ['tabular-nums'],
  },
  shop: { position: 'absolute', right: 14, top: 40 },
  start: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    width: '66%',
    height: 48,
    borderRadius: 11,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#6522DB',
  },
  startText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    includeFontPadding: false,
  },
  shortcut: {
    flex: 1,
    minHeight: 72,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E7E2F0',
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  services: {
    height: 60,
    borderWidth: 1,
    borderColor: '#E7E2F0',
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    flexShrink: 0,
  },
  service: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 2 },
  serviceTitle: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    color: '#1F1B29',
    includeFontPadding: false,
  },
  small: { fontSize: 11, lineHeight: 16, color: '#817A8F', includeFontPadding: false },
  link: {
    fontSize: 12,
    lineHeight: 16,
    color: '#7028FF',
    fontWeight: '700',
    includeFontPadding: false,
    paddingHorizontal: 16,
  },
  debt: {
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '700',
    color: '#1F1B29',
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
  },
  rule: { height: 1, backgroundColor: '#E7E2F0' },
  statisticsTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: '#1F1B29',
    includeFontPadding: false,
    marginBottom: 8,
  },
  statistics: {
    height: 132,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E7E2F0',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
  },
  statRow: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, gap: 3, paddingVertical: 4 },
  verticalRule: { width: 1, height: 40, backgroundColor: '#E7E2F0', marginRight: 12 },
  statValue: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    color: '#1F1B29',
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
  },
});
