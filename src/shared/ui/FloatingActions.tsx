import { useEffect } from 'react';
import { BackHandler, Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { ui } from './styles';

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
              <Icon name={action.icon} size={25} color="#7500ED" />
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
const styles = StyleSheet.create({
  main: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#7500ED',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#6111C7',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
  },
  action: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#6111C7',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
  },
});
