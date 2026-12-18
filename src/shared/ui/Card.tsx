import { type PropsWithChildren } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from './ThemeProvider';

export function Card({
  children,
  tone = 'paper',
  style,
}: PropsWithChildren<{
  tone?: 'paper' | 'lavender' | 'mint' | 'peach';
  style?: StyleProp<ViewStyle>;
}>) {
  const { ui, colors } = useTheme();

  return <View style={[ui.card, { backgroundColor: colors[tone] }, style]}>{children}</View>;
}
