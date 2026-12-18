import { Text, View } from 'react-native';
import { rupiah } from '../domain/money';
import { useTheme } from './ThemeProvider';

type MoneyLineProps = { label: string; value: number; strong?: boolean };

export function MoneyLine({ label, value, strong = false }: MoneyLineProps) {
  const { ui, colors } = useTheme();

  return (
    <View style={ui.between}>
      <Text style={[strong ? ui.heading : ui.muted, ui.fill, { flexShrink: 1 }]}>{label}</Text>
      <Text
        style={[
          strong ? ui.price : ui.text,
          { fontVariant: ['tabular-nums'], flexShrink: 1, textAlign: 'right' },
          value < 0 && { color: colors.red },
        ]}
      >
        {rupiah(value)}
      </Text>
    </View>
  );
}
