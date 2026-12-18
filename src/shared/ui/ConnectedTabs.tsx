import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Icon } from './Icon';
import { useTheme } from './ThemeProvider';

export type ConnectedTab = { id: string; label: string; count: number; backgroundColor?: string };
type TabProps = {
  name: string;
  count: number;
  backgroundColor: string;
  compact: boolean;
  active: boolean;
  first: boolean;
  last: boolean;
  divider: boolean;
  onPress: () => void;
  onMeasure: (x: number, width: number) => void;
};

function Tab({
  name,
  count,
  backgroundColor,
  compact,
  active,
  first,
  last,
  divider,
  onPress,
  onMeasure,
}: TabProps) {
  const { ui, colors } = useTheme();

  const [tabWidth, setTabWidth] = useState(100);
  const scale = compact ? 0.75 : 1;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={`${name}, ${count}`}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onLayout={(event) => {
        setTabWidth(event.nativeEvent.layout.width);
        onMeasure(event.nativeEvent.layout.x, event.nativeEvent.layout.width);
      }}
      style={({ pressed }) => [
        {
          minWidth: compact ? 88 : 100,
          height: 72 * scale,
          justifyContent: 'flex-end',
          zIndex: active ? 1 : 0,
        },
        pressed && ui.pressed,
      ]}
    >
      {active && (
        <Svg
          pointerEvents="none"
          width={tabWidth + 28}
          height={68 * scale}
          viewBox={`0 0 ${tabWidth + 28} 68`}
          preserveAspectRatio="none"
          style={{ position: 'absolute', left: -14, bottom: 0 }}
          accessible={false}
        >
          <Path
            d={`M0.75 67 Q14 67 14 49 V21 Q14 2 34 2 H${tabWidth - 6} Q${tabWidth + 14} 2 ${tabWidth + 14} 21 V49 Q${tabWidth + 14} 67 ${tabWidth + 27.25} 67 L${tabWidth + 27.25} 68 H0.75 Z`}
            fill={backgroundColor}
          />
        </Svg>
      )}
      <View
        pointerEvents="none"
        style={{
          height: (active ? 66 : 58) * scale,
          justifyContent: 'center',
          borderTopLeftRadius: first ? 18 : 0,
          borderBottomLeftRadius: first ? 18 : 0,
          borderTopRightRadius: last ? 18 : 0,
          borderBottomRightRadius: last ? 18 : 0,
          backgroundColor: active ? 'transparent' : backgroundColor,
        }}
      >
        {!active && (
          <View
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: 0,
              right: 0,
              borderTopLeftRadius: first ? 18 : 0,
              borderBottomLeftRadius: first ? 18 : 0,
              borderTopRightRadius: last ? 18 : 0,
              borderBottomRightRadius: last ? 18 : 0,
              backgroundColor: colors.paper,
              opacity: 0.55,
            }}
          />
        )}
        {divider && !active && (
          <View
            style={{
              position: 'absolute',
              right: 0,
              top: 19 * scale,
              width: 1,
              height: 20 * scale,
              backgroundColor: colors.border,
            }}
          />
        )}
        <Text
          numberOfLines={1}
          style={{
            fontSize: compact ? 13 : 14,
            lineHeight: 18,
            fontWeight: '700',
            textAlign: 'center',
            color: active ? colors.primary : colors.muted,
            includeFontPadding: false,
            paddingHorizontal: compact ? 14 : 18,
          }}
        >
          {name} ({count})
        </Text>
      </View>
    </Pressable>
  );
}

type ConnectedTabsProps = {
  tabs: readonly ConnectedTab[];
  value: string;
  onChange: (id: string) => void;
  compact?: boolean;
};

export function ConnectedTabs({ tabs, value, onChange, compact = false }: ConnectedTabsProps) {
  const { colors, ui } = useTheme();

  const { width } = useWindowDimensions();
  const scale = compact ? 0.75 : 1;
  const activeColor = tabs.find((tab) => tab.id === value)?.backgroundColor ?? colors.background;
  const reduceMotion = useRef(true);
  const categoryTabs = useRef<ComponentRef<typeof ScrollView>>(null);
  const categoryOffsets = useRef(new Map<string, number>());
  const categoryWidths = useRef(new Map<string, number>());
  const [outlineGap, setOutlineGap] = useState<{ left: number; right: number } | null>(null);
  const categoryScroll = useRef({ offset: 0, viewport: 0, content: 0 });
  const [canScrollCategories, setCanScrollCategories] = useState(false);
  const [canScrollCategoriesBack, setCanScrollCategoriesBack] = useState(false);
  function updateCategoryOverflow() {
    const { offset, viewport, content } = categoryScroll.current;
    setCanScrollCategories(viewport > 0 && content - offset - viewport > 2);
    setCanScrollCategoriesBack(offset > 2);
    const x = categoryOffsets.current.get(value);
    const tabWidth = categoryWidths.current.get(value);
    if (x !== undefined && tabWidth !== undefined) {
      const left = x - offset - 13.25;
      const right = x - offset + tabWidth + 13.25;
      setOutlineGap((previous) =>
        previous?.left === left && previous.right === right ? previous : { left, right },
      );
    }
  }
  useEffect(() => {
    const x = categoryOffsets.current.get(value);
    if (x !== undefined) {
      categoryTabs.current?.scrollTo({ x: Math.max(0, x - 16), animated: !reduceMotion.current });
    }
    updateCategoryOverflow();
  }, [value, width]);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (live) {
          reduceMotion.current = reduce;
        }
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (reduce) => {
      reduceMotion.current = reduce;
    });
    return () => {
      live = false;
      subscription.remove();
    };
  }, []);
  return (
    <View style={{ height: 72 * scale, zIndex: 1 }}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 14,
          right: 14,
          bottom: 0,
          height: 58 * scale,
          borderRadius: 18,
          backgroundColor: colors.background,
        }}
      />
      <ScrollView
        ref={categoryTabs}
        horizontal
        accessibilityRole="tablist"
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onLayout={(event) => {
          categoryScroll.current.viewport = event.nativeEvent.layout.width;
          updateCategoryOverflow();
        }}
        onContentSizeChange={(contentWidth) => {
          categoryScroll.current.content = contentWidth;
          updateCategoryOverflow();
        }}
        onScroll={(event) => {
          categoryScroll.current.offset = event.nativeEvent.contentOffset.x;
          updateCategoryOverflow();
        }}
        contentContainerStyle={{ alignItems: 'flex-end', paddingHorizontal: 16 }}
      >
        {tabs.map((tab, index) => (
          <Tab
            compact={compact}
            key={tab.id}
            name={tab.label}
            count={tab.count}
            backgroundColor={tab.backgroundColor ?? colors.background}
            active={value === tab.id}
            first={index === 0}
            last={index === tabs.length - 1}
            divider={index < tabs.length - 1 && tabs[index + 1]?.id !== value}
            onPress={() => onChange(tab.id)}
            onMeasure={(x, tabWidth) => {
              categoryOffsets.current.set(tab.id, x);
              categoryWidths.current.set(tab.id, tabWidth);
              if (value === tab.id) {
                updateCategoryOverflow();
                categoryTabs.current?.scrollTo({
                  x: Math.max(0, x - 16),
                  animated: !reduceMotion.current,
                });
              }
            }}
          />
        ))}
      </ScrollView>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 1,
          backgroundColor: activeColor,
        }}
      />
      <Svg
        pointerEvents="none"
        width={width}
        height={72 * scale}
        viewBox={`0 0 ${width} 72`}
        preserveAspectRatio="none"
        style={{ position: 'absolute', left: 0, bottom: 0 }}
        accessible={false}
      >
        <Path
          d={
            outlineGap
              ? `M0 71 H${outlineGap.left} Q${outlineGap.left + 13.25} 71 ${outlineGap.left + 13.25} 53 V25 Q${outlineGap.left + 13.25} 6 ${outlineGap.left + 33.25} 6 H${outlineGap.right - 33.25} Q${outlineGap.right - 13.25} 6 ${outlineGap.right - 13.25} 25 V53 Q${outlineGap.right - 13.25} 71 ${outlineGap.right} 71 H${width}`
              : `M0 71 H${width}`
          }
          stroke={colors.primary}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
      {canScrollCategoriesBack && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Geser ke tab sebelumnya"
          hitSlop={8}
          onPress={() => {
            const { offset, viewport } = categoryScroll.current;
            categoryTabs.current?.scrollTo({
              x: Math.max(0, offset - viewport * 0.65),
              animated: !reduceMotion.current,
            });
          }}
          style={({ pressed }) => [
            {
              position: 'absolute',
              left: 4,
              bottom: 5,
              width: 32,
              height: 48,
              borderRadius: 12,
              backgroundColor: colors.paper,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: colors.border,
            },
            pressed && ui.pressed,
          ]}
        >
          <Icon name="backSmall" size={18} />
        </Pressable>
      )}
      {canScrollCategories && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Geser ke tab berikutnya"
          hitSlop={8}
          onPress={() => {
            const { offset, viewport, content } = categoryScroll.current;
            categoryTabs.current?.scrollTo({
              x: Math.min(content - viewport, offset + viewport * 0.65),
              animated: !reduceMotion.current,
            });
          }}
          style={({ pressed }) => [
            {
              position: 'absolute',
              right: 4,
              bottom: 5,
              width: 32,
              height: 48,
              borderRadius: 12,
              backgroundColor: colors.paper,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: colors.border,
            },
            pressed && ui.pressed,
          ]}
        >
          <Icon name="forward" size={18} />
        </Pressable>
      )}
    </View>
  );
}
