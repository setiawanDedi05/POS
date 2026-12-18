import { Text, View } from 'react-native';
import { rupiah } from '../../../shared/domain/money';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import type { Report } from '../domain/reports';

type ReportSummaryProps = { report: Report };

export function ReportSummary({ report }: ReportSummaryProps) {
  const { colors, ui } = useTheme();

  const metrics = [
    { label: 'Penjualan tercatat', value: report.gross },
    { label: 'Uang diterima', value: report.received },
    { label: 'Penjualan dibatalkan', value: report.cancelled },
    { label: 'Uang dikembalikan', value: report.returned },
  ];
  return (
    <View style={{ gap: 10 }}>
      <View
        style={{
          padding: 14,
          gap: 12,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.paper,
        }}
      >
        <View style={{ gap: 4 }}>
          <Text style={ui.muted}>Penerimaan bersih</Text>
          <Text style={[ui.price, { fontSize: 28, lineHeight: 34 }]}>
            {rupiah(report.received - report.returned)}
          </Text>
        </View>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingTop: 8,
          }}
        >
          {metrics.map((metric) => (
            <View
              key={metric.label}
              style={{ width: '50%', paddingRight: 8, paddingVertical: 6, gap: 3 }}
            >
              <Text style={{ fontSize: 11, lineHeight: 15, color: colors.muted }}>
                {metric.label}
              </Text>
              <Text style={[ui.text, { fontWeight: '700', fontSize: 14 }]}>
                {rupiah(metric.value)}
              </Text>
            </View>
          ))}
        </View>
        <View style={{ gap: 4, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border }}>
          <View style={ui.between}>
            <Text style={[ui.text, { fontSize: 13, flex: 1 }]}>Sisa kasbon saat ini</Text>
            <Text style={ui.productPrice}>{rupiah(report.debt)}</Text>
          </View>
          <Text style={{ fontSize: 11, lineHeight: 15, color: colors.muted }}>
            Semua tanggal, bukan saldo historis akhir periode.
          </Text>
        </View>
      </View>
      <Text style={{ fontSize: 11, lineHeight: 16, color: colors.muted }}>
        Tanggal mengikuti kejadian. Pelunasan kasbon menambah penerimaan, bukan penjualan.
        Pembatalan bisa berasal dari periode sebelumnya.
      </Text>
    </View>
  );
}
