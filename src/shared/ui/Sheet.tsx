import { Children, cloneElement, isValidElement, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  SectionList,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { modalStyle } from './Dialog';
import { Icon } from './Icon';
import { Page } from './Page';
import { useTheme } from './ThemeProvider';

type SheetProps = {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  busy?: boolean;
  payment?: boolean;
  fullScreen?: boolean;
  bottomHeight?: number;
  footer?: React.ReactNode;
  surface?: 'background' | 'paper';
};

export function Sheet({
  title,
  onClose,
  children,
  busy = false,
  payment = false,
  fullScreen = false,
  bottomHeight,
  footer,
  surface = 'background',
}: SheetProps) {
  const { ui, colors } = useTheme();

  const { height } = useWindowDimensions();
  const [contentHeight, setContentHeight] = useState<number>();
  const [headerHeight, setHeaderHeight] = useState(68);
  const [footerHeight, setFooterHeight] = useState(0);
  const fullscreen = payment || fullScreen;
  const entrance = useRef(new Animated.Value(fullscreen ? 0 : 1)).current;
  useEffect(() => {
    let live = true;
    if (fullscreen) {
      entrance.setValue(0);
      return;
    }
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (!live) {
          return;
        }
        if (reduce) {
          entrance.setValue(0);
        } else {
          Animated.timing(entrance, { toValue: 0, duration: 220, useNativeDriver: true }).start();
        }
      })
      .catch(() => {
        if (live) {
          entrance.setValue(0);
        }
      });
    return () => {
      live = false;
      entrance.stopAnimation();
    };
  }, [entrance, fullscreen]);
  const panelHeight = fullscreen
    ? '100%'
    : Math.min(
        height * 0.85,
        bottomHeight ??
          (contentHeight === undefined
            ? height * 0.85
            : contentHeight + headerHeight + (footer ? footerHeight : 0) + 16),
      );
  function close() {
    if (!busy) {
      onClose();
    }
  }
  const content = Children.map(children, (child) => {
    if (
      !isValidElement<{ onContentSizeChange?: (width: number, height: number) => void }>(child) ||
      fullscreen ||
      bottomHeight !== undefined
    ) {
      return child;
    }
    if (
      child.type !== Page &&
      child.type !== FlatList &&
      child.type !== SectionList &&
      child.type !== ScrollView
    ) {
      return child;
    }
    return cloneElement(child, {
      onContentSizeChange: (width: number, size: number) => {
        setContentHeight(size);
        child.props.onContentSizeChange?.(width, size);
      },
    });
  });
  return (
    <Modal
      transparent
      animationType={fullscreen ? 'slide' : 'none'}
      onRequestClose={close}
      statusBarTranslucent
    >
      <View style={ui.fill}>
        {!fullscreen && (
          <Pressable
            accessible={!busy}
            accessibilityRole="button"
            accessibilityLabel="Tutup bottom sheet"
            disabled={busy}
            onPress={close}
            style={modalStyle.backdrop}
          />
        )}
        <KeyboardAvoidingView
          pointerEvents="box-none"
          style={ui.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <SafeAreaView
            pointerEvents="box-none"
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'flex-end',
              backgroundColor: fullscreen ? colors.background : undefined,
            }}
          >
            <Animated.View
              accessibilityViewIsModal
              style={{
                transform: fullscreen
                  ? undefined
                  : [
                      {
                        translateY: entrance.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, height],
                        }),
                      },
                    ],
                height: panelHeight,
                width: '100%',
                maxWidth: fullscreen ? undefined : 640,
                borderTopLeftRadius: fullscreen ? 0 : 24,
                borderTopRightRadius: fullscreen ? 0 : 24,
                backgroundColor: colors[surface],
                overflow: 'hidden',
              }}
            >
              {!fullscreen && (
                <View
                  style={{
                    height: 16,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.paper,
                  }}
                >
                  <View
                    style={{
                      width: 36,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: colors.border,
                    }}
                  />
                </View>
              )}
              <View
                onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}
                style={{
                  paddingLeft: 20,
                  paddingRight: 20,
                  paddingVertical: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  backgroundColor: colors.paper,
                  minHeight: 60,
                }}
              >
                {fullscreen && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Kembali"
                    disabled={busy}
                    onPress={close}
                    style={({ pressed }) => [
                      {
                        width: 44,
                        height: 44,
                        borderRadius: 14,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: colors.background,
                      },
                      pressed && ui.pressed,
                      busy && ui.disabled,
                    ]}
                  >
                    <Icon name="back" color={colors.ink} />
                  </Pressable>
                )}
                <Text
                  accessibilityRole="header"
                  style={[ui.fill, modalStyle.title, payment && { fontSize: 23 }]}
                >
                  {title}
                </Text>
              </View>
              <View style={ui.fill}>{content}</View>
              {footer && (
                <View onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}>
                  {footer}
                </View>
              )}
            </Animated.View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
