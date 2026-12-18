import { Pressable, Text } from 'react-native';
import { Icon, type IconName } from './Icon';
import { useTheme } from './ThemeProvider';

type ChipProps = { title: string; active: boolean; onPress: () => void; icon?: IconName };

export function Chip({ title, active, onPress, icon }: ChipProps) {
  const { ui, colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [ui.chip, active && ui.chipActive, pressed && ui.pressed]}
    >
      {icon && <Icon name={icon} size={17} color={active ? colors.primary : colors.muted} />}
      <Text style={[ui.muted, active && { color: colors.primaryInk, fontWeight: '700' }]}>
        {title}
      </Text>
    </Pressable>
  );
}
