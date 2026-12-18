import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import Device from '../../../shared/adapters/PosDevice';
import type { Store } from '../../../shared/data/store';
import { localDay, rupiah } from '../../../shared/domain/money';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { Chip } from '../../../shared/ui/Chip';
import { Empty } from '../../../shared/ui/Empty';
import { Field } from '../../../shared/ui/Field';
import { MoneyLine } from '../../../shared/ui/MoneyLine';
import { showError } from '../../../shared/ui/showError';
import { ui } from '../../../shared/ui/styles';
import { reportCsv, reportKinds, type Report, type ReportKind } from '../domain/reports';
import { summaryRange, type SummaryPeriod } from '../domain/salesSummary';
import { ReportChart } from './ReportChart';
import { SalesDonut } from './SalesDonut';
type ReportsProps = { store: Store; onSale: (id: string) => void };

export function Reports({ store, onSale }: ReportsProps) {
  const today = localDay();
  const [start, setStart] = useState(today.slice(0, 7) + '-01');
  const [end, setEnd] = useState(today);
  const [kind, setKind] = useState<ReportKind>('Penjualan');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [charts, setCharts] = useState(false);
  const [period, setPeriod] = useState<SummaryPeriod | undefined>('month');
  let report: Report | undefined;
  let error = '';
  try {
    report = store.report(start, end);
  } catch (e) {
    error = (e as Error).message;
  }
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
  const rows = report
    ? kind === 'Penjualan'
      ? report.sales.map((s) => ({
          id: s.id,
          title: s.number,
          body: `${s.local_day} · ${s.customer_name ?? 'Umum'} · ${s.cancelled_at ? 'Dibatalkan' : s.balance ? 'Kasbon' : 'Lunas'}`,
          amount: s.total,
          sale: s.id,
        }))
      : kind === 'Pembatalan'
        ? report.cancellations.map((s) => ({
            id: s.id,
            title: s.number,
            body: `${s.cancel_day} · ${s.cancel_reason}`,
            amount: s.total,
            sale: s.id,
          }))
        : kind === 'Pembayaran'
          ? report.payments.map((p) => ({
              id: p.id,
              title: p.sale_id ? 'Pembayaran penjualan' : 'Pelunasan kasbon',
              body: `${p.local_day} · ${p.method}${p.cancelled_at ? ' · Dibatalkan' : ''}`,
              amount: p.amount,
              sale: p.sale_id,
            }))
          : kind === 'Pengembalian'
            ? report.refunds.map((r) => ({
                id: r.id,
                title: 'Pengembalian dana',
                body: `${r.local_day} · ${r.method} · ${r.reason}`,
                amount: r.amount,
                sale: r.sale_id,
              }))
            : report.customers
                .filter((c) => c.balance > 0)
                .map((c) => ({
                  id: c.id,
                  title: c.name,
                  body: `ID ${c.id}`,
                  amount: c.balance,
                  sale: null,
                }))
    : [];
  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r.id}
      contentContainerStyle={[ui.page, ui.compactList]}
      ListHeaderComponent={
        <View style={{ gap: 14 }}>
          <Text style={ui.title}>Laporan</Text>
          <View style={[ui.row, { alignItems: 'flex-start' }]}>
            <View style={ui.fill}>
              <Field
                label="Dari (YYYY-MM-DD)"
                value={start}
                onChangeText={(value) => {
                  setStart(value);
                  setPeriod(undefined);
                }}
                maxLength={10}
              />
            </View>
            <View style={ui.fill}>
              <Field
                label="Sampai (YYYY-MM-DD)"
                value={end}
                onChangeText={(value) => {
                  setEnd(value);
                  setPeriod(undefined);
                }}
                maxLength={10}
              />
            </View>
          </View>
          <View style={ui.wrap}>
            {(
              [
                ['day', 'Hari ini'],
                ['week', 'Minggu ini'],
                ['month', 'Bulan ini'],
              ] as const
            ).map(([preset, title]) => {
              const range = summaryRange(preset, today);
              return (
                <Chip
                  key={preset}
                  title={title}
                  icon="calendar"
                  active={period === preset && start === range.start && end === range.end}
                  onPress={() => {
                    setPeriod(preset);
                    setStart(range.start);
                    setEnd(range.end);
                  }}
                />
              );
            })}
          </View>
          {!!error && <Text style={ui.muted}>{error}</Text>}
          {report && (
            <>
              <Card>
                <MoneyLine label="Penjualan tercatat" value={report.gross} />
                <MoneyLine label="Penjualan dibatalkan dalam periode" value={report.cancelled} />
                <MoneyLine label="Uang diterima" value={report.received} />
                <MoneyLine label="Uang dikembalikan" value={report.returned} />
                <MoneyLine
                  label="Penerimaan bersih"
                  value={report.received - report.returned}
                  strong
                />
                <Text style={ui.muted}>
                  Tanggal mengikuti kejadian. Pelunasan kasbon menambah penerimaan, bukan penjualan.
                  Pembatalan bisa berasal dari periode sebelumnya.
                </Text>
              </Card>
              <Card>
                <MoneyLine
                  label="Sisa kasbon saat ini (semua tanggal)"
                  value={report.debt}
                  strong
                />
                <Text style={ui.muted}>
                  Saldo terkini, bukan saldo historis pada akhir periode.
                </Text>
              </Card>
            </>
          )}
          <Text style={ui.heading}>Jenis laporan</Text>
          <View style={ui.wrap}>
            {reportKinds.map((k) => (
              <Chip
                key={k}
                title={k}
                icon={
                  k === 'Penjualan'
                    ? 'chart'
                    : k === 'Kasbon saat ini'
                      ? 'users'
                      : k === 'Pembayaran'
                        ? 'wallet'
                        : 'receipt'
                }
                active={k === kind}
                onPress={() => setKind(k)}
              />
            ))}
          </View>
          <Button
            title={charts ? 'Sembunyikan grafik' : 'Lihat grafik & ringkasan'}
            variant="secondary"
            onPress={() => setCharts(!charts)}
          />
          {report && charts && (
            <>
              <SalesDonut sales={report.sales} start={start} end={end} />
              <ReportChart report={report} kind={kind} start={start} end={end} />
            </>
          )}
          <Text style={ui.heading}>Rincian {kind.toLowerCase()}</Text>
          <Button
            icon="download"
            title={busy ? 'Menyimpan…' : `Export CSV ${kind}`}
            disabled={!report || busy}
            onPress={save}
          />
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
          body="Pilih jenis laporan atau ubah periode tanggal."
        />
      }
      renderItem={({ item }) => (
        <Card style={ui.compactCard}>
          <Text style={ui.heading}>{item.title}</Text>
          <Text style={ui.muted}>{item.body}</Text>
          <Text style={ui.price}>{rupiah(item.amount)}</Text>
          {item.sale && (
            <Button
              icon="receipt"
              title="Detail transaksi"
              variant="secondary"
              onPress={() => onSale(item.sale!)}
            />
          )}
        </Card>
      )}
    />
  );
}
