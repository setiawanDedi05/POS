import { Pressable } from 'react-native';
import { Icon, type IconName } from './Icon';
import { useTheme } from './ThemeProvider';

import { clay } from './theme';

type IconButtonProps = { icon: IconName; label: string; onPress: () => void; disabled?: boolean };

export function IconButton({ icon, label, onPress, disabled = false }: IconButtonProps) {
  const { colors, ui } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          ...clay,
          width: 48,
          height: 48,
          borderRadius: 10,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.paper,
        },
        pressed && ui.pressed,
        disabled && ui.disabled,
      ]}
    >
      <Icon name={icon} />
    </Pressable>
  );
}
