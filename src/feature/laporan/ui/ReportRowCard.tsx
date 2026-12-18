import { Pressable, Text, View } from 'react-native';
import { rupiah } from '../../../shared/domain/money';
import { Icon } from '../../../shared/ui/Icon';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import type { ReportRow } from '../domain/reportRows';
import type { ReportKind } from '../domain/reports';

type ReportRowCardProps = { row: ReportRow; kind: ReportKind; onSale: (id: string) => void };

export function ReportRowCard({ row, kind, onSale }: ReportRowCardProps) {
  const { colors, ui } = useTheme();

  const reversed = kind === 'Pembatalan' || kind === 'Pengembalian';
  return (
    <Pressable
      accessibilityRole={row.sale ? 'button' : undefined}
      accessibilityLabel={`${row.title}, ${rupiah(row.amount)}, ${row.body}`}
      disabled={!row.sale}
      onPress={() => {
        if (row.sale) {
          onSale(row.sale);
        }
      }}
      style={({ pressed }) => [
        {
          minHeight: 64,
          padding: 12,
          gap: 5,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.paper,
        },
        pressed && ui.pressed,
      ]}
    >
      <View style={[ui.between, { gap: 8 }]}>
        <Text numberOfLines={1} style={[ui.productName, ui.fill, { fontSize: 13 }]}>
          {row.title}
        </Text>
        <Text
          style={[ui.productPrice, { fontSize: 14, color: reversed ? colors.red : colors.primary }]}
        >
          {rupiah(row.amount)}
        </Text>
        {row.sale && <Icon name="forward" size={15} color={colors.muted} />}
      </View>
      <Text numberOfLines={2} style={{ fontSize: 11, lineHeight: 16, color: colors.muted }}>
        {row.body}
      </Text>
    </Pressable>
  );
}
