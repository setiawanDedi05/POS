import { type PropsWithChildren } from 'react';
import { ScrollView } from 'react-native';
import { useTheme } from './ThemeProvider';

export function Page({
  children,
  onContentSizeChange,
}: PropsWithChildren<{ onContentSizeChange?: (width: number, height: number) => void }>) {
  const { ui } = useTheme();

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      onContentSizeChange={onContentSizeChange}
      contentContainerStyle={ui.page}
    >
      {children}
    </ScrollView>
  );
}
