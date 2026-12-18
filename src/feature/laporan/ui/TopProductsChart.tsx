import { Text, View } from 'react-native';
import { rupiah } from '../../../shared/domain/money';
import { Card } from '../../../shared/ui/Card';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import type { Report } from '../domain/reports';
import { topProducts } from '../domain/salesInsights';

type TopProductsChartProps = { report: Report };

export function TopProductsChart({ report }: TopProductsChartProps) {
  const { ui, colors } = useTheme();

  const products = topProducts(report);
  const maximum = products[0]?.quantity ?? 0;
  return (
    <Card>
      <Text accessibilityRole="header" style={ui.heading}>
        5 produk terlaris
      </Text>
      <Text style={ui.muted}>Berdasarkan jumlah terjual pada periode terpilih.</Text>
      {products.length === 0 ? (
        <Text style={ui.muted}>Belum ada produk terjual pada periode ini.</Text>
      ) : (
        products.map((product, index) => (
          <View
            key={product.id}
            accessible
            accessibilityLabel={`${index + 1}. ${product.name}, ${product.quantity} ${product.unit}, penjualan ${rupiah(product.amount)}`}
            style={{ gap: 5 }}
          >
            <View style={ui.between}>
              <Text numberOfLines={2} style={[ui.productName, ui.fill]}>
                {index + 1}. {product.name}
              </Text>
              <Text style={ui.productPrice}>
                {product.quantity.toLocaleString('id-ID')} {product.unit}
              </Text>
            </View>
            <View
              style={{
                height: 10,
                borderRadius: 5,
                backgroundColor: colors.lavender,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: 10,
                  borderRadius: 5,
                  width: `${maximum ? (product.quantity / maximum) * 100 : 0}%`,
                  backgroundColor: colors.primary,
                }}
              />
            </View>
            <Text style={{ fontSize: 11, lineHeight: 16, color: colors.muted }}>
              Penjualan {rupiah(product.amount)}
            </Text>
          </View>
        ))
      )}
      <Text style={{ fontSize: 11, lineHeight: 16, color: colors.muted }}>
        Transaksi dibatalkan dikecualikan. Nama dan satuan memakai catatan transaksi; satuan berbeda
        ditampilkan terpisah.
      </Text>
    </Card>
  );
}
