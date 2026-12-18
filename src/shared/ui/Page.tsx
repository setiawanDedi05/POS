import { type PropsWithChildren } from 'react';
import { ScrollView } from 'react-native';
import { ui } from './styles';

export function Page({
  children,
  onContentSizeChange,
}: PropsWithChildren<{ onContentSizeChange?: (width: number, height: number) => void }>) {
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
