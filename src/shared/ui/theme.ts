import type { ViewStyle } from 'react-native';
import { DEFAULT_PRIMARY, primaryTokens } from '../domain/appTheme';
export const colors = {
  primary: '#7028FF',
  primaryInk: '#6020DA',
  primaryMuted: '#B995FC',
  ink: '#201C2B',
  muted: '#797387',
  border: '#E7E3F0',
  background: '#FAF9FD',
  paper: '#FFFFFF',
  lavender: '#F1EBFC',
  mint: '#E4F2E9',
  mintInk: '#23623E',
  peach: '#FFF0D6',
  peachInk: '#805015',
  red: '#A52D39',
  pink: '#FCE8EA',
  white: '#FFFFFF',
};
// Shared surface tokens retain existing callers without decorative elevation.
export const clay: ViewStyle = { borderWidth: 1, borderColor: colors.border, borderRadius: 14 };
export const recessed: ViewStyle = {
  borderWidth: 1,
  borderColor: colors.border,
  borderRadius: 10,
  backgroundColor: colors.paper,
};

export type ThemeColors = typeof colors;
export function createColors(primary: string): ThemeColors {
  try {
    return { ...colors, ...primaryTokens(primary) };
  } catch {
    return { ...colors, ...primaryTokens(DEFAULT_PRIMARY) };
  }
}
