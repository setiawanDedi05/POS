import { type PropsWithChildren } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { ui } from './styles';
import { colors } from './theme';

export function Card({
  children,
  tone = 'paper',
  style,
}: PropsWithChildren<{
  tone?: 'paper' | 'lavender' | 'mint' | 'peach';
  style?: StyleProp<ViewStyle>;
}>) {
  return <View style={[ui.card, { backgroundColor: colors[tone] }, style]}>{children}</View>;
}
