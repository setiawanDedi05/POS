import { Text, View } from 'react-native';
import { useTheme } from './ThemeProvider';

type StatusBadgeProps = { label: string; tone: 'mint' | 'peach' | 'pink' };

export function StatusBadge({ label, tone }: StatusBadgeProps) {
  const { colors } = useTheme();

  return (
    <View
      style={{
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: colors[tone],
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 6,
      }}
    >
      <View
        style={{
          width: 5,
          height: 5,
          borderRadius: 3,
          backgroundColor:
            tone === 'mint' ? colors.mintInk : tone === 'peach' ? colors.peachInk : colors.red,
        }}
      />
      <Text
        style={{
          fontSize: 12,
          fontWeight: '700',
          color: tone === 'mint' ? colors.mintInk : tone === 'peach' ? colors.peachInk : colors.red,
        }}
      >
        {label}
      </Text>
    </View>
  );
}
