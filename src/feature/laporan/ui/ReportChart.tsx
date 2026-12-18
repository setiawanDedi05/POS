import { Text, View } from 'react-native';
import { rupiah } from '../../../shared/domain/money';
import { Card } from '../../../shared/ui/Card';
import { MoneyLine } from '../../../shared/ui/MoneyLine';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { reportChart } from '../domain/reportChart';
import type { Report, ReportKind } from '../domain/reports';

type ReportChartProps = { report: Report; kind: ReportKind; start: string; end: string };

export function ReportChart({ report, kind, start, end }: ReportChartProps) {
  const { colors, ui } = useTheme();

  const chart = reportChart(report, kind, start, end);
  const debt = kind === 'Kasbon saat ini';
  const color =
    kind === 'Pembatalan' || kind === 'Pengembalian'
      ? colors.red
      : debt
        ? colors.peachInk
        : colors.primary;
  return (
    <Card>
      <Text accessibilityRole="header" style={ui.heading}>
        {debt ? 'Kasbon per pelanggan' : `Tren ${kind.toLowerCase()}`}
      </Text>
      <Text style={ui.muted}>
        {debt
          ? '5 saldo terbesar · semua tanggal'
          : `${start} sampai ${end} · ${chart.interval === 1 ? 'per hari' : `per ${chart.interval} hari`}`}
      </Text>
      <MoneyLine
        label={debt ? 'Total kasbon semua pelanggan' : 'Total dalam periode'}
        value={chart.total}
        strong
      />
      <Text style={ui.muted}>
        {chart.count} {debt ? 'pelanggan dengan kasbon' : 'catatan'}
      </Text>
      {chart.count === 0 ? (
        <Text style={ui.muted}>Belum ada data untuk grafik ini.</Text>
      ) : (
        chart.bars.map((bar) => (
          <View
            key={bar.key}
            accessible
            accessibilityLabel={`${bar.label}, ${rupiah(bar.amount)}${debt ? '' : `, ${bar.count} catatan`}`}
            style={{ gap: 5 }}
          >
            <View style={ui.between}>
              <Text style={[ui.muted, ui.fill]}>{bar.label}</Text>
              <Text style={ui.productName}>{rupiah(bar.amount)}</Text>
            </View>
            <View
              style={{
                height: 12,
                borderRadius: 6,
                backgroundColor: colors.lavender,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: 12,
                  borderRadius: 6,
                  width: `${chart.peak ? (bar.amount / chart.peak.amount) * 100 : 0}%`,
                  backgroundColor: color,
                }}
              />
            </View>
          </View>
        ))
      )}
      {chart.peak && (
        <Text style={ui.text}>
          {debt ? 'Saldo terbesar' : 'Periode tertinggi'}: {chart.peak.label},{' '}
          {rupiah(chart.peak.amount)}
          {debt
            ? '.'
            : ` dari ${chart.peak.count} catatan. Jika sama, periode paling awal ditampilkan.`}
        </Text>
      )}
      {debt && chart.count > 5 && (
        <Text style={ui.muted}>
          {chart.count - 5} pelanggan lainnya tersedia pada daftar di bawah. Total mencakup semua
          pelanggan.
        </Text>
      )}
      <Text style={ui.muted}>{chart.description}</Text>
    </Card>
  );
}
