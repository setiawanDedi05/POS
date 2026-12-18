import { Pressable, Text, View } from 'react-native';
import { rupiah } from '../../../shared/domain/money';
import type { Sale } from '../../../shared/domain/types';
import { Icon } from '../../../shared/ui/Icon';
import { ui } from '../../../shared/ui/styles';
import { colors } from '../../../shared/ui/theme';

type RecentSalesProps = { sales: readonly Sale[]; onOpen: (id: string) => void; onAll: () => void };

export function RecentSales({ sales, onOpen, onAll }: RecentSalesProps) {
  const recent = sales.slice(0, 3);
  return (
    <View style={{ marginTop: 8 }}>
      <View style={ui.between}>
        <Text
          accessibilityRole="header"
          style={{ fontSize: 15, fontWeight: '700', color: colors.ink }}
        >
          Transaksi terbaru
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Lihat semua transaksi"
          onPress={onAll}
          style={({ pressed }) => [
            { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12 },
            pressed && ui.pressed,
          ]}
        >
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
            Lihat semua
          </Text>
          <Icon name="arrow" size={16} />
        </Pressable>
      </View>
      <View
        style={{
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 14,
          backgroundColor: colors.paper,
          overflow: 'hidden',
        }}
      >
        {recent.length === 0 ? (
          <View
            style={{
              minHeight: 64,
              padding: 12,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Icon name="receipt" size={22} color={colors.muted} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.ink }}>
                Belum ada transaksi
              </Text>
              <Text style={{ fontSize: 12, lineHeight: 17, color: colors.muted }}>
                Transaksi tersimpan akan tampil di sini.
              </Text>
            </View>
          </View>
        ) : (
          recent.map((sale, index) => {
            const status = sale.cancelled_at ? 'Dibatalkan' : sale.balance > 0 ? 'Kasbon' : 'Lunas';
            const ink = sale.cancelled_at
              ? colors.red
              : sale.balance > 0
                ? colors.peachInk
                : colors.mintInk;
            return (
              <Pressable
                key={sale.id}
                accessibilityRole="button"
                accessibilityLabel={`Detail transaksi ${sale.number}, ${sale.customer_name ?? 'Pelanggan umum'}, ${rupiah(sale.total)}, ${status}`}
                onPress={() => onOpen(sale.id)}
                style={({ pressed }) => [
                  {
                    minHeight: 74,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    gap: 3,
                    borderTopWidth: index ? 1 : 0,
                    borderTopColor: colors.border,
                  },
                  pressed && ui.pressed,
                ]}
              >
                <View style={ui.between}>
                  <Text
                    numberOfLines={1}
                    style={{
                      flex: 1,
                      fontSize: 13,
                      lineHeight: 18,
                      fontWeight: '600',
                      color: colors.ink,
                    }}
                  >
                    {sale.number}
                  </Text>
                  <Text
                    style={{
                      fontSize: 14,
                      lineHeight: 18,
                      fontWeight: '700',
                      color: colors.ink,
                      fontVariant: ['tabular-nums'],
                      flexShrink: 1,
                      textAlign: 'right',
                    }}
                  >
                    {rupiah(sale.total)}
                  </Text>
                </View>
                <View style={ui.between}>
                  <Text
                    numberOfLines={1}
                    style={{ flex: 1, fontSize: 12, lineHeight: 16, color: colors.muted }}
                  >
                    {sale.customer_name ?? 'Pelanggan umum'}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: ink }} />
                    <Text style={{ fontSize: 11, lineHeight: 16, fontWeight: '600', color: ink }}>
                      {status}
                    </Text>
                  </View>
                </View>
                <Text style={{ fontSize: 11, lineHeight: 15, color: colors.muted }}>
                  {new Date(sale.created_at).toLocaleString('id-ID', {
                    timeZone: sale.timezone,
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </Pressable>
            );
          })
        )}
      </View>
    </View>
  );
}
