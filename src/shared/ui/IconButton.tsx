import { ActivityIndicator } from 'react-native';
import { Icon, type IconName } from './Icon';
import { useTheme } from './ThemeProvider';

import { AnimatedPressable, useButtonFeedback } from './useButtonFeedback';

type IconButtonProps = {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
};

export function IconButton({
  icon,
  label,
  onPress,
  disabled = false,
  loading = false,
}: IconButtonProps) {
  const { colors, ui } = useTheme();

  const blocked = disabled || loading;
  const feedback = useButtonFeedback(blocked);
  const pressed = feedback.pressed;
  return (
    <AnimatedPressable
      onPressIn={feedback.onPressIn}
      onPressOut={feedback.onPressOut}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        {
          borderWidth: 1.5,
          borderColor: colors.primaryMuted,
          width: 48,
          height: 48,
          borderRadius: 12,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.paper,
        },
        pressed && !blocked && { backgroundColor: colors.lavender, borderColor: colors.primaryInk },
        feedback.style,
        disabled && ui.disabled,
      ]}
    >
      {loading ? <ActivityIndicator color={colors.primary} /> : <Icon name={icon} />}
    </AnimatedPressable>
  );
}
