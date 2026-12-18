import { useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import Device from '../../../shared/adapters/PosDevice';
import type { Store } from '../../../shared/data/store';
import { localDay } from '../../../shared/domain/money';
import { Button } from '../../../shared/ui/Button';
import { ConnectedTabs } from '../../../shared/ui/ConnectedTabs';
import { DateRangePicker } from '../../../shared/ui/DateRangePicker';
import { DeferredContent } from '../../../shared/ui/DeferredContent';
import { Empty } from '../../../shared/ui/Empty';
import { Icon } from '../../../shared/ui/Icon';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { reportRows } from '../domain/reportRows';
import { reportCsv, reportKinds, type Report, type ReportKind } from '../domain/reports';
import { summaryRange, type SummaryPeriod } from '../domain/salesSummary';
import { DailySalesChart } from './DailySalesChart';
import { ReportChart } from './ReportChart';
import { ReportRowCard } from './ReportRowCard';
import { ReportSummary } from './ReportSummary';
import { SalesDonut } from './SalesDonut';
import { TopProductsChart } from './TopProductsChart';

type ReportsProps = { store: Store; onSale: (id: string) => void };

export function Reports({ store, onSale }: ReportsProps) {
  const { ui, colors } = useTheme();

  const today = localDay();
  const [start, setStart] = useState(today.slice(0, 7) + '-01');
  const [end, setEnd] = useState(today);
  const [kind, setKind] = useState<ReportKind>('Penjualan');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [charts, setCharts] = useState(false);
  const [datePicker, setDatePicker] = useState(false);
  const [period, setPeriod] = useState<SummaryPeriod | undefined>('month');
  const presetRange = period ? summaryRange(period, today) : undefined;
  const activePeriod =
    presetRange?.start === start && presetRange?.end === end ? period : undefined;
  let report: Report | undefined;
  let error = '';
  try {
    report = store.report(start, end);
  } catch (e) {
    error = (e as Error).message;
  }
  const groups = reportKinds.map((name) => ({
    name,
    rows: report ? reportRows(report, name) : [],
  }));
  const rows = groups.find((group) => group.name === kind)?.rows ?? [];
  const formatDate = (day: string) =>
    new Date(`${day}T00:00:00Z`).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
  async function save() {
    if (!report || busy) {
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const name =
        kind === 'Kasbon saat ini'
          ? `kasbon-saat-ini-${today}`
          : `${kind.toLowerCase()}-${start}-${end}`;
      const saved = await Device.saveTextFile(name + '.csv', 'text/csv', reportCsv(report, kind));
      setMessage(saved ? 'CSV berhasil disimpan.' : 'Penyimpanan dibatalkan.');
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={ui.fill}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4, gap: 2 }}>
        <View style={ui.between}>
          <Text style={[ui.title, { fontSize: 22 }]}>Laporan</Text>
          <Button
            icon="download"
            loading={busy}
            title={busy ? 'Menyimpan…' : 'Ekspor CSV'}
            disabled={!report || busy}
            variant="secondary"
            onPress={save}
          />
        </View>
        <Text style={{ fontSize: 12, lineHeight: 18, color: colors.muted }}>
          {formatDate(start)} – {formatDate(end)}
        </Text>
      </View>
      <View style={{ height: 52 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 12, alignItems: 'center', gap: 4 }}
        >
          {(
            [
              ['day', 'Hari ini'],
              ['week', 'Minggu ini'],
              ['month', 'Bulan ini'],
            ] as const
          ).map(([preset, title]) => (
            <Pressable
              key={preset}
              accessibilityRole="button"
              accessibilityState={{ selected: activePeriod === preset, disabled: busy }}
              disabled={busy}
              onPress={() => {
                const range = summaryRange(preset, today);
                setPeriod(preset);
                setStart(range.start);
                setEnd(range.end);
              }}
              style={({ pressed }) => [
                { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
                pressed && ui.pressed,
                busy && ui.disabled,
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: activePeriod === preset ? '700' : '500',
                  color: activePeriod === preset ? colors.primary : colors.muted,
                }}
              >
                {title}
              </Text>
            </Pressable>
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: period === undefined, disabled: busy }}
            disabled={busy}
            onPress={() => setDatePicker(true)}
            style={({ pressed }) => [
              {
                minHeight: 44,
                paddingHorizontal: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
              },
              pressed && ui.pressed,
              busy && ui.disabled,
            ]}
          >
            <Icon
              name="calendar"
              size={16}
              color={period === undefined ? colors.primary : colors.muted}
            />
            <Text
              style={{
                fontSize: 12,
                fontWeight: period === undefined ? '700' : '500',
                color: period === undefined ? colors.primary : colors.muted,
              }}
            >
              Rentang tanggal
            </Text>
          </Pressable>
        </ScrollView>
      </View>
      <View pointerEvents={busy ? 'none' : 'auto'}>
        <ConnectedTabs
          compact
          tabs={groups.map((group) => ({
            id: group.name,
            label: group.name === 'Kasbon saat ini' ? 'Kasbon' : group.name,
            count: group.rows.length,
            backgroundColor: group.name === kind ? colors.lavender : colors.background,
          }))}
          value={kind}
          onChange={(value) => setKind(value as ReportKind)}
        />
      </View>
      <View style={{ flex: 1, marginTop: -1, backgroundColor: colors.lavender }}>
        <FlatList
          data={rows}
          keyExtractor={(row) => row.id}
          contentContainerStyle={{ padding: 12, paddingBottom: 24, gap: 8 }}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={{ gap: 12, paddingBottom: 4 }}>
              {!!error && <Text style={ui.error}>{error}</Text>}
              {report && <ReportSummary report={report} />}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: charts, disabled: !report }}
                disabled={!report}
                onPress={() => setCharts(!charts)}
                style={({ pressed }) => [
                  ui.between,
                  {
                    minHeight: 44,
                    paddingHorizontal: 10,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.paper,
                  },
                  pressed && ui.pressed,
                ]}
              >
                <View style={ui.row}>
                  <Icon name="chart" size={18} />
                  <Text style={[ui.text, { fontSize: 13, fontWeight: '600' }]}>
                    {charts ? 'Sembunyikan grafik' : 'Grafik & ringkasan'}
                  </Text>
                </View>
                <Icon name={charts ? 'minus' : 'plus'} size={17} />
              </Pressable>
              {report && charts && (
                <DeferredContent label="Menyiapkan grafik laporan…">
                  <DailySalesChart report={report} start={start} end={end} />
                  <TopProductsChart report={report} />
                  {kind !== 'Penjualan' && (
                    <ReportChart report={report} kind={kind} start={start} end={end} />
                  )}
                  <SalesDonut
                    sales={report.sales.filter((sale) => !sale.cancelled_at)}
                    start={start}
                    end={end}
                  />
                </DeferredContent>
              )}
              <View style={ui.between}>
                <Text style={[ui.heading, { fontSize: 15 }]}>Rincian {kind.toLowerCase()}</Text>
                <Text style={[ui.muted, { fontSize: 11 }]}>{rows.length} catatan</Text>
              </View>
              {kind === 'Kasbon saat ini' && (
                <Text style={{ fontSize: 11, lineHeight: 16, color: colors.muted }}>
                  Daftar kasbon menampilkan saldo saat ini dari semua tanggal.
                </Text>
              )}
              {!!message && (
                <Text accessibilityLiveRegion="polite" style={ui.muted}>
                  {message}
                </Text>
              )}
            </View>
          }
          ListEmptyComponent={
            <Empty
              icon="chart"
              title="Tidak ada catatan"
              body="Pilih jenis laporan atau ubah rentang tanggal."
            />
          }
          renderItem={({ item }) => <ReportRowCard row={item} kind={kind} onSale={onSale} />}
        />
      </View>
      {datePicker && (
        <DateRangePicker
          value={{ start, end }}
          onClose={() => setDatePicker(false)}
          onSelect={(range) => {
            setStart(range.start);
            setEnd(range.end);
            setPeriod(undefined);
            setDatePicker(false);
          }}
        />
      )}
    </View>
  );
}
