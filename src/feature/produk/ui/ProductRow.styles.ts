import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useTheme } from '../../../shared/ui/ThemeProvider';

export function useProductRowStyles() {
  const { colors } = useTheme();
  return useMemo(
    () =>
      StyleSheet.create({
        row: {
          minHeight: 84,
          paddingHorizontal: 16,
          paddingVertical: 14,
          gap: 6,
          backgroundColor: colors.paper,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
        selected: { backgroundColor: colors.lavender },
        selectedSecondary: { color: colors.primaryInk },
        name: {
          fontSize: 15,
          lineHeight: 21,
          fontWeight: '600',
          color: colors.ink,
        },
        details: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          columnGap: 16,
          rowGap: 4,
        },
        code: {
          minWidth: 80,
          flexGrow: 1,
          flexShrink: 1,
          fontSize: 12,
          lineHeight: 18,
          color: colors.muted,
        },
        price: {
          maxWidth: '100%',
          fontSize: 15,
          lineHeight: 21,
          fontWeight: '700',
          color: colors.primaryInk,
          fontVariant: ['tabular-nums'],
        },
        unit: { fontSize: 12, fontWeight: '400', color: colors.muted },
        inactive: { fontSize: 12, lineHeight: 18, color: colors.red },
      }),
    [colors],
  );
}
