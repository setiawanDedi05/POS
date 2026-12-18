import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useTheme } from '../../../shared/ui/ThemeProvider';

export function useLoginStyles() {
  const { colors } = useTheme();
  return useMemo(
    () =>
      StyleSheet.create({
        safe: { flex: 1, backgroundColor: colors.background },
        page: {
          flexGrow: 1,
          justifyContent: 'center',
          padding: 24,
          paddingTop: 56,
          paddingBottom: 36,
          gap: 24,
          overflow: 'hidden',
        },
        center: {
          flex: 1,
          justifyContent: 'center',
          padding: 24,
          gap: 12,
          backgroundColor: colors.background,
        },
        illustration: {
          position: 'absolute',
          top: 0,
          right: -84,
          opacity: 0.1,
          transform: [{ rotate: '-8deg' }],
        },
        intro: { gap: 14 },
        brand: {
          width: 60,
          height: 60,
          borderRadius: 16,
          backgroundColor: colors.lavender,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 4,
        },
        title: {
          fontSize: 32,
          lineHeight: 40,
          fontWeight: '800',
          letterSpacing: -0.8,
          color: colors.ink,
        },
        body: { fontSize: 16, lineHeight: 24, color: colors.muted },
        card: {
          padding: 16,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.paper,
          gap: 18,
        },
        field: { gap: 9 },
        label: { fontSize: 14, fontWeight: '700', color: colors.ink },
        input: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 13,
          paddingLeft: 13,
          paddingRight: 4,
          backgroundColor: colors.background,
          minHeight: 48,
        },
        inputFocused: { borderColor: colors.primary },
        textInput: {
          flex: 1,
          minWidth: 0,
          minHeight: 48,
          paddingVertical: 10,
          fontSize: 15,
          color: colors.ink,
        },
        visibility: { minWidth: 40, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
        submit: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          minHeight: 50,
          padding: 12,
          borderRadius: 12,
          backgroundColor: colors.primary,
          marginTop: 6,
        },
        submitText: { fontSize: 16, fontWeight: '700', color: colors.white },
        footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
        footerText: { fontSize: 12, color: colors.muted, flexShrink: 1 },
        hint: {
          fontSize: 11,
          lineHeight: 17,
          textAlign: 'center',
          color: colors.muted,
          marginTop: -12,
        },
      }),
    [colors],
  );
}
