import { useState } from 'react';
import { Pressable, ScrollView, SectionList, Text, TextInput, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { localDay, rupiah } from '../../../shared/domain/money';
import { ConnectedTabs } from '../../../shared/ui/ConnectedTabs';
import { Empty } from '../../../shared/ui/Empty';
import { Icon } from '../../../shared/ui/Icon';
import { ui } from '../../../shared/ui/styles';
import { colors } from '../../../shared/ui/theme';
import {
  groupSales,
  historyRange,
  historyStatus,
  type HistoryRange,
  type HistoryStatus,
} from '../domain/history';
import { HistoryDatePicker } from './HistoryDatePicker';

const historyTabs = [
  { id: 'all', label: 'Semua' },
  { id: 'paid', label: 'Lunas' },
  { id: 'debt', label: 'Kasbon' },
  { id: 'cancelled', label: 'Dibatalkan' },
] as const;
type HistoryProps = { store: Store; onOpen: (id: string) => void };

export function History({ store, onOpen }: HistoryProps) {
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [status, setStatus] = useState<HistoryStatus>('all');
  const [period, setPeriod] = useState<HistoryRange>('day');
  const [customRange, setCustomRange] = useState(() => ({ start: localDay(), end: localDay() }));
  const [datePicker, setDatePicker] = useState(false);
  const term = search.trim().toLocaleLowerCase('id-ID');
  const range = historyRange(period, localDay(), customRange.start, customRange.end);
  const matchingSales = store
    .sales()
    .filter(
      (s) =>
        s.local_day >= range.start &&
        s.local_day <= range.end &&
        `${s.number} ${s.customer_name ?? ''}`.toLocaleLowerCase('id-ID').includes(term),
    );
  const sales = matchingSales.filter((s) => status === 'all' || historyStatus(s) === status);
  const formatDate = (date: string) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: '2-digit',
      timeZone: 'UTC',
    });
  const dateTitle =
    customRange.start === customRange.end
      ? formatDate(customRange.start)
      : `${formatDate(customRange.start)} – ${formatDate(customRange.end)}`;
  const periods = [
    { id: 'day', title: 'Hari ini' },
    { id: 'week', title: 'Minggu ini' },
    { id: 'month', title: 'Bulan ini' },
    { id: 'range', title: period === 'range' ? dateTitle : 'Rentang tanggal' },
  ] as const;
  return (
    <View style={ui.fill}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6, gap: 8 }}>
        <View style={ui.between}>
          <Text style={[ui.title, { fontSize: 20 }]}>Riwayat</Text>
          <Text style={[ui.muted, { fontSize: 11 }]}>{sales.length} transaksi</Text>
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            minHeight: 44,
            paddingHorizontal: 12,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: searchFocused ? colors.primary : colors.border,
            backgroundColor: colors.paper,
          }}
        >
          <Icon name="search" size={18} color={searchFocused ? colors.primary : colors.muted} />
          <TextInput
            accessibilityLabel="Cari transaksi"
            value={search}
            onChangeText={setSearch}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder="Nomor transaksi atau pelanggan"
            placeholderTextColor={colors.muted}
            selectionColor={colors.primary}
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: 44,
              paddingVertical: 8,
              fontSize: 13,
              color: colors.ink,
            }}
          />
        </View>
      </View>
      <ConnectedTabs
        compact
        tabs={historyTabs.map((tab) => ({
          ...tab,
          count:
            tab.id === 'all'
              ? matchingSales.length
              : matchingSales.filter((s) => historyStatus(s) === tab.id).length,
          backgroundColor: status === tab.id ? colors.lavender : colors.background,
        }))}
        value={status}
        onChange={(id) => setStatus(id as HistoryStatus)}
      />
      <View style={{ flex: 1, marginTop: -1, backgroundColor: colors.lavender }}>
        <View style={{ height: 52 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 12, alignItems: 'center', gap: 6 }}
          >
            {periods.map((option) => (
              <Pressable
                key={option.id}
                accessibilityRole="button"
                accessibilityState={{ selected: period === option.id }}
                onPress={() => {
                  if (option.id === 'range') {
                    setDatePicker(true);
                  } else {
                    setPeriod(option.id);
                  }
                }}
                style={({ pressed }) => [
                  { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
                  pressed && ui.pressed,
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: period === option.id ? '700' : '500',
                    color: period === option.id ? colors.primary : colors.muted,
                    textDecorationLine: period === option.id ? 'underline' : 'none',
                  }}
                >
                  {option.title}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
        <SectionList
          sections={groupSales(sales, 'day')}
          keyExtractor={(s) => s.id}
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 16, gap: 6 }}
          keyboardShouldPersistTaps="handled"
          stickySectionHeadersEnabled={false}
          ListEmptyComponent={
            <Empty
              icon="receipt"
              title="Tidak ada transaksi yang sesuai"
              body={
                search
                  ? 'Coba pencarian lain, atau ubah periode dan status.'
                  : 'Pilih periode atau status lain.'
              }
            />
          }
          renderSectionHeader={({ section }) => (
            <View style={[ui.between, { paddingTop: 6, paddingBottom: 2 }]}>
              <Text accessibilityRole="header" style={[ui.label, ui.fill, { fontSize: 11 }]}>
                {section.title}
              </Text>
              <Text style={[ui.muted, { fontSize: 11 }]}>{section.data.length}</Text>
            </View>
          )}
          renderItem={({ item: s }) => {
            const state = historyStatus(s);
            const label =
              state === 'cancelled'
                ? 'Dibatalkan'
                : state === 'debt'
                  ? `Kasbon ${rupiah(s.balance)}`
                  : 'Lunas';
            const color =
              state === 'cancelled'
                ? colors.red
                : state === 'debt'
                  ? colors.primary
                  : colors.mintInk;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Detail transaksi ${s.number}, ${s.customer_name ?? 'Pelanggan umum'}, ${rupiah(s.total)}, ${label}`}
                onPress={() => onOpen(s.id)}
                style={({ pressed }) => [
                  {
                    minHeight: 70,
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.paper,
                    gap: 3,
                  },
                  pressed && ui.pressed,
                ]}
              >
                <View style={[ui.between, { gap: 8 }]}>
                  <Text
                    numberOfLines={1}
                    style={[ui.productName, ui.fill, { fontSize: 13, lineHeight: 18 }]}
                  >
                    {s.customer_name ?? 'Pelanggan umum'}
                  </Text>
                  <Text style={[ui.productPrice, { fontSize: 14, lineHeight: 18 }]}>
                    {rupiah(s.total)}
                  </Text>
                </View>
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 11, lineHeight: 15, color: colors.muted }}
                >
                  {s.number}
                </Text>
                <View style={[ui.between, { gap: 6 }]}>
                  <Text
                    numberOfLines={1}
                    style={{ flex: 1, fontSize: 11, lineHeight: 15, color: colors.muted }}
                  >
                    {new Date(s.created_at).toLocaleTimeString('id-ID', {
                      timeZone: s.timezone,
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    · {s.method}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{
                      maxWidth: '65%',
                      fontSize: 11,
                      lineHeight: 15,
                      fontWeight: '600',
                      color,
                    }}
                  >
                    {label}
                  </Text>
                </View>
              </Pressable>
            );
          }}
        />
      </View>
      {datePicker && (
        <HistoryDatePicker
          value={customRange}
          onClose={() => setDatePicker(false)}
          onSelect={(selected) => {
            setCustomRange(selected);
            setPeriod('range');
            setDatePicker(false);
          }}
        />
      )}
    </View>
  );
}
