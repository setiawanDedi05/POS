import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable } from 'react-native';

export const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function useButtonFeedback(disabled: boolean) {
  const [pressed, setPressed] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const reduceMotion = useRef(true);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (live) {
          reduceMotion.current = value;
        }
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      reduceMotion.current = value;
      progress.stopAnimation();
      progress.setValue(0);
    });
    return () => {
      live = false;
      subscription.remove();
      progress.stopAnimation();
    };
  }, [progress]);
  useEffect(() => {
    if (disabled) {
      progress.stopAnimation();
      progress.setValue(0);
    }
  }, [disabled, progress]);
  function animate(pressed: boolean) {
    setPressed(pressed);
    if (disabled || reduceMotion.current) {
      return;
    }
    Animated.timing(progress, {
      toValue: pressed ? 1 : 0,
      duration: pressed ? 90 : 160,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }
  return {
    pressed,
    onPressIn: () => animate(true),
    onPressOut: () => animate(false),
    style: {
      transform: [
        { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.98] }) },
        { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }) },
      ],
    },
  };
}
