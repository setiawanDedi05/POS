import { useEffect } from 'react';
import { BackHandler, Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { useFloatingActionsStyles } from './FloatingActions.styles';
import { Icon, type IconName } from './Icon';
import { useTheme } from './ThemeProvider';

export type FloatingAction = {
  title: string;
  icon: IconName;
  right: number;
  bottom: number;
  run: () => void;
  disabled?: boolean;
};
type FloatingActionsProps = {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  actions: readonly FloatingAction[];
  label: string;
  icon?: IconName;
  bottom?: number;
};

export function FloatingActions({
  open,
  onToggle,
  onClose,
  actions,
  label,
  icon = 'plus',
  bottom = 24,
}: FloatingActionsProps) {
  const { ui, colors } = useTheme();

  const styles = useFloatingActionsStyles();

  useEffect(() => {
    if (!open) {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [open, onClose]);
  return (
    <>
      {open && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Tutup menu ${label}`}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View
        accessibilityViewIsModal={open}
        style={{ position: 'absolute', right: 24, bottom, width: 60, height: 60 }}
      >
        {open &&
          actions.map((action) => (
            <Pressable
              key={action.title}
              accessibilityRole="button"
              accessibilityLabel={action.title}
              accessibilityState={{ disabled: !!action.disabled }}
              disabled={action.disabled}
              onPress={() => {
                onClose();
                action.run();
              }}
              style={({ pressed }) => [
                styles.action,
                { right: action.right, bottom: action.bottom },
                pressed && ui.pressed,
                action.disabled && ui.disabled,
              ]}
            >
              <Icon name={action.icon} size={25} color={colors.primary} />
            </Pressable>
          ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${open ? 'Tutup' : 'Buka'} ${label}`}
          accessibilityState={{ expanded: open }}
          onPress={() => {
            Keyboard.dismiss();
            onToggle();
          }}
          style={({ pressed }) => [styles.main, pressed && ui.pressed]}
        >
          <Icon name={open ? 'close' : icon} size={32} color="#FFFFFF" />
        </Pressable>
      </View>
    </>
  );
}
