import { ActivityIndicator, Text, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { AnimatedPressable, useButtonFeedback } from './useButtonFeedback';
import { useTheme } from './ThemeProvider';

type ButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
  testID?: string;
  label?: string;
  icon?: IconName;
  fitLabel?: boolean;
};

export function Button({
  title,
  onPress,
  disabled = false,
  loading = false,
  variant = 'primary',
  testID,
  label,
  icon,
  fitLabel = false,
}: ButtonProps) {
  const { colors, ui } = useTheme();

  const blocked = disabled || loading;
  const feedback = useButtonFeedback(blocked);
  const pressed = feedback.pressed;
  const ink =
    variant === 'primary' ? '#fff' : variant === 'danger' ? colors.red : colors.primaryInk;
  return (
    <AnimatedPressable
      onPressIn={feedback.onPressIn}
      onPressOut={feedback.onPressOut}
      testID={testID}
      accessibilityLabel={label ?? title}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        ui.button,
        variant === 'secondary' && ui.secondary,
        variant === 'danger' && ui.danger,
        {
          borderWidth: 1.5,
          borderColor:
            variant === 'danger'
              ? colors.red
              : variant === 'primary'
                ? colors.primaryInk
                : colors.primaryMuted,
          backgroundColor:
            variant === 'primary'
              ? colors.primary
              : variant === 'danger'
                ? colors.pink
                : colors.paper,
        },
        pressed &&
          !blocked && {
            backgroundColor:
              variant === 'primary'
                ? colors.primaryInk
                : variant === 'danger'
                  ? colors.pink
                  : colors.lavender,
            borderColor: variant === 'danger' ? colors.red : colors.primaryInk,
          },
        feedback.style,
        disabled && ui.disabled,
      ]}
    >
      {loading ? (
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: 8,
            backgroundColor: variant === 'primary' ? '#FFFFFF24' : colors.lavender,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ActivityIndicator size="small" color={ink} />
        </View>
      ) : (
        icon && <Icon name={icon} size={19} color={ink} />
      )}
      <Text
        numberOfLines={fitLabel ? 1 : undefined}
        adjustsFontSizeToFit={fitLabel}
        minimumFontScale={0.8}
        style={[ui.buttonText, { color: ink }]}
      >
        {title}
      </Text>
    </AnimatedPressable>
  );
}
