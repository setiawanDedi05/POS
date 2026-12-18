import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { rupiah } from '../../../shared/domain/money';
import type { Sale } from '../../../shared/domain/types';
import { Card } from '../../../shared/ui/Card';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { salesSummary } from '../domain/salesSummary';

const circumference = 2 * Math.PI * 76;
type SalesDonutProps = { sales: Sale[]; start: string; end: string };

export function SalesDonut({ sales, start, end }: SalesDonutProps) {
  const { colors, ui } = useTheme();

  const palette = [colors.primary, colors.mintInk, '#376CA2', colors.peachInk];
  const summary = salesSummary(sales);
  return (
    <Card>
      <Text accessibilityRole="header" style={ui.heading}>
        Ringkasan penjualan
      </Text>
      <Text style={ui.muted}>
        {start} sampai {end} · transaksi aktif
      </Text>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: 200, height: 200 }}>
          <Svg width={200} height={200} viewBox="0 0 200 200" accessible={false}>
            <Circle
              cx={100}
              cy={100}
              r={76}
              stroke={colors.lavender}
              strokeWidth={22}
              fill="none"
            />
            {summary.segments
              .filter((s) => s.amount > 0)
              .map((s) => (
                <Circle
                  key={s.key}
                  cx={100}
                  cy={100}
                  r={76}
                  stroke={palette[summary.segments.indexOf(s)]}
                  strokeWidth={22}
                  fill="none"
                  strokeDasharray={[s.fraction * circumference, circumference]}
                  strokeDashoffset={-s.offset * circumference}
                  rotation={-90}
                  origin="100, 100"
                />
              ))}
          </Svg>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 60,
              bottom: 60,
              left: 48,
              right: 48,
              gap: 2,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ fontSize: 11, lineHeight: 16, color: colors.muted, textAlign: 'center' }}
            >
              Total penjualan
            </Text>
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              minimumFontScale={0.6}
              style={[
                ui.price,
                { fontSize: 20, lineHeight: 26, width: '100%', textAlign: 'center' },
              ]}
            >
              {rupiah(summary.total)}
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ fontSize: 11, lineHeight: 16, color: colors.muted, textAlign: 'center' }}
            >
              {summary.count} transaksi
            </Text>
          </View>
        </View>
      </View>
      {summary.count === 0 ? (
        <Text style={ui.muted}>Belum ada penjualan dalam periode ini.</Text>
      ) : (
        summary.segments.map((segment, index) => (
          <View
            key={segment.key}
            accessible
            accessibilityLabel={`${segment.label}, ${rupiah(segment.amount)}, ${(segment.fraction * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })} persen`}
            style={{ gap: 3 }}
          >
            <View style={ui.row}>
              <View
                style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: palette[index] }}
              />
              <Text style={[ui.muted, ui.fill]}>{segment.label}</Text>
              <Text style={ui.productName}>
                {(segment.fraction * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%
              </Text>
            </View>
            <Text style={[ui.productPrice, { paddingLeft: 20 }]}>{rupiah(segment.amount)}</Text>
          </View>
        ))
      )}
      <Text style={ui.muted}>
        Pembagian nilai belanja berdasarkan pembayaran dan kasbon saat transaksi dibuat. Pelunasan
        berikutnya tidak menambah penjualan. Transaksi dibatalkan dikecualikan. Kasbon awal adalah
        piutang, bukan metode pembayaran. Transfer/QRIS dikonfirmasi manual oleh kasir.
      </Text>
    </Card>
  );
}
