import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { rupiah } from '../../../shared/domain/money';
import { Card } from '../../../shared/ui/Card';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import type { Report } from '../domain/reports';
import { salesTrend } from '../domain/salesInsights';

type DailySalesChartProps = { report: Report; start: string; end: string };
const dayLabel = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

export function DailySalesChart({ report, start, end }: DailySalesChartProps) {
  const { ui, colors } = useTheme();

  const [selected, setSelected] = useState<string>();
  const chart = salesTrend(report, start, end);
  const active =
    chart.bars.find((bar) => bar.key === selected) ??
    chart.bars.find((bar) => bar.amount === chart.peak);
  const label = (bar: (typeof chart.bars)[number]) =>
    bar.from === bar.to ? dayLabel(bar.from) : `${dayLabel(bar.from)} – ${dayLabel(bar.to)}`;
  return (
    <Card>
      <Text accessibilityRole="header" style={ui.heading}>
        {chart.interval === 1 ? 'Penjualan harian' : 'Tren penjualan'}
      </Text>
      <View style={ui.between}>
        <Text style={[ui.price, { fontSize: 22 }]}>{rupiah(chart.total)}</Text>
        <Text style={ui.muted}>{chart.count} transaksi</Text>
      </View>
      <Text style={ui.muted}>
        {start} – {end}
        {chart.interval > 1 ? ` · diringkas per ${chart.interval} hari` : ' · per hari'}
      </Text>
      {chart.count === 0 ? (
        <Text style={ui.muted}>Belum ada penjualan aktif pada periode ini.</Text>
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator
            contentContainerStyle={{ gap: 4, paddingVertical: 6 }}
          >
            {chart.bars.map((bar) => (
              <Pressable
                key={bar.key}
                accessibilityRole="button"
                accessibilityLabel={`${label(bar)}, ${rupiah(bar.amount)}, ${bar.count} transaksi`}
                accessibilityState={{ selected: active?.key === bar.key }}
                onPress={() => setSelected(bar.key)}
                style={({ pressed }) => [{ width: 48, gap: 8 }, pressed && ui.pressed]}
              >
                <View
                  style={{
                    height: 130,
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                  }}
                >
                  <View
                    style={{
                      width: 24,
                      height: bar.amount ? Math.max(3, (bar.amount / chart.peak) * 124) : 2,
                      borderTopLeftRadius: 6,
                      borderTopRightRadius: 6,
                      backgroundColor:
                        active?.key === bar.key
                          ? colors.primary
                          : bar.amount
                            ? colors.primaryMuted
                            : colors.border,
                    }}
                  />
                </View>
                <Text
                  numberOfLines={2}
                  style={{
                    fontSize: 10,
                    lineHeight: 14,
                    textAlign: 'center',
                    color: active?.key === bar.key ? colors.primary : colors.muted,
                  }}
                >
                  {label(bar)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          {active && (
            <Text accessibilityLiveRegion="polite" style={ui.text}>
              {label(active)}: {rupiah(active.amount)} · {active.count} transaksi
            </Text>
          )}
        </>
      )}
      <Text style={{ fontSize: 11, lineHeight: 16, color: colors.muted }}>
        Termasuk penjualan kasbon. Transaksi dibatalkan dikecualikan. Nilai penjualan berbeda dari
        uang diterima.
      </Text>
    </Card>
  );
}
