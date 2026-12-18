import { Pressable, Text } from 'react-native';
import { Icon, type IconName } from './Icon';
import { ui } from './styles';
import { colors } from './theme';

type ButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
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
  variant = 'primary',
  testID,
  label,
  icon,
  fitLabel = false,
}: ButtonProps) {
  const ink =
    variant === 'primary' ? '#fff' : variant === 'danger' ? colors.red : colors.primaryInk;
  return (
    <Pressable
      testID={testID}
      accessibilityLabel={label ?? title}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        ui.button,
        variant === 'secondary' && ui.secondary,
        variant === 'danger' && ui.danger,
        pressed && !disabled && ui.pressed,
        disabled && ui.disabled,
      ]}
    >
      {icon && <Icon name={icon} size={19} color={ink} />}
      <Text
        numberOfLines={fitLabel ? 1 : undefined}
        adjustsFontSizeToFit={fitLabel}
        minimumFontScale={0.8}
        style={[ui.buttonText, { color: ink }]}
      >
        {title}
      </Text>
    </Pressable>
  );
}
