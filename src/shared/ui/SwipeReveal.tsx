import { useEffect, useMemo, useRef, type PropsWithChildren } from 'react';
import { Animated, PanResponder, Pressable, Text, View } from 'react-native';
import { Icon } from './Icon';
import { swipeIsOpen, swipeOffset } from './swipeGesture';

export function SwipeReveal({
  open,
  onOpen,
  onClose,
  onAction,
  label,
  disabled = false,
  children,
}: PropsWithChildren<{
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onAction: () => void;
  label: string;
  disabled?: boolean;
}>) {
  const offset = useRef(new Animated.Value(open ? -88 : 0)).current;
  useEffect(() => {
    const animation = Animated.timing(offset, {
      toValue: open ? -88 : 0,
      duration: 180,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [open, offset]);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          !disabled && Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderGrant: () => offset.stopAnimation(),
        onPanResponderMove: (_, g) => offset.setValue(swipeOffset(open ? -88 : 0, g.dx, 88)),
        onPanResponderRelease: (_, g) => {
          const next = swipeIsOpen(swipeOffset(open ? -88 : 0, g.dx, 88), g.vx, 88);
          if (next) {
            onOpen();
          } else {
            onClose();
          }
          Animated.timing(offset, {
            toValue: next ? -88 : 0,
            duration: 180,
            useNativeDriver: true,
          }).start();
        },
        onPanResponderTerminate: () =>
          Animated.timing(offset, {
            toValue: open ? -88 : 0,
            duration: 180,
            useNativeDriver: true,
          }).start(),
      }),
    [disabled, offset, open, onOpen, onClose],
  );
  return (
    <View
      style={{
        borderRadius: 18,
        overflow: 'hidden',
        backgroundColor: open ? '#FF4D5D' : 'transparent',
      }}
    >
      <Animated.View
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          bottom: 0,
          width: 88,
          backgroundColor: '#FF4D5D',
          opacity: offset.interpolate({
            inputRange: [-2, 0],
            outputRange: [1, 0],
            extrapolate: 'clamp',
          }),
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          disabled={disabled || !open}
          onPress={onAction}
          style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 6 }}
        >
          <Icon name="trash" color="#FFFFFF" size={24} />
          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
            {label === 'Kosongkan keranjang' ? 'Kosongkan' : 'Hapus'}
          </Text>
        </Pressable>
      </Animated.View>
      <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: offset }] }}>
        {children}
      </Animated.View>
    </View>
  );
}
