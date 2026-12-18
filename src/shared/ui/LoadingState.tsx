import { ActivityIndicator, Text, View } from 'react-native';
import { useTheme } from './ThemeProvider';

type LoadingStateProps = {
  label?: string;
};

export function LoadingState({ label = 'Menyiapkan layar…' }: LoadingStateProps) {
  const { colors, ui } = useTheme();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      style={{ padding: 24, gap: 20 }}
    >
      <View style={[ui.row, { padding: 16, borderRadius: 12, backgroundColor: colors.lavender }]}>
        <ActivityIndicator color={colors.primary} />
        <Text accessibilityLiveRegion="polite" style={[ui.text, { flexShrink: 1 }]}>
          {label}
        </Text>
      </View>
      <View importantForAccessibility="no-hide-descendants" style={{ gap: 16 }}>
        {[0, 1, 2].map((row) => (
          <View
            key={row}
            style={{
              height: 52,
              borderRadius: 12,
              backgroundColor: colors.paper,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          />
        ))}
      </View>
    </View>
  );
}
