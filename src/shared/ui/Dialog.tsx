import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from './theme';
import { useTheme } from './ThemeProvider';

export type DialogAction = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
};
export const modalStyle = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#20122B66',
  },
  card: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '90%',
    borderRadius: 24,
    backgroundColor: colors.paper,
    overflow: 'hidden',
  },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700', color: colors.ink },
});
type DialogProps = {
  title: string;
  message?: string;
  summary?: string;
  actions: DialogAction[];
  onDismiss?: () => void;
};

export function Dialog({ title, message, summary, actions, onDismiss }: DialogProps) {
  const { colors } = useTheme();

  return (
    <Modal
      transparent
      animationType="fade"
      onRequestClose={() => onDismiss?.()}
      statusBarTranslucent
    >
      <SafeAreaView
        style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}
      >
        <Pressable
          accessible={!!onDismiss}
          accessibilityRole={onDismiss ? 'button' : undefined}
          accessibilityLabel={onDismiss ? 'Tutup dialog' : undefined}
          onPress={onDismiss}
          style={modalStyle.backdrop}
        />
        <View accessibilityViewIsModal style={modalStyle.card}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            bounces={false}
            contentContainerStyle={{ padding: 24, gap: 16 }}
          >
            <Text accessibilityRole="header" style={modalStyle.title}>
              {title}
            </Text>
            {!!message && (
              <Text style={{ fontSize: 14, lineHeight: 22, color: colors.muted }}>{message}</Text>
            )}
            {!!summary && (
              <View style={{ padding: 14, borderRadius: 14, backgroundColor: colors.lavender }}>
                <Text
                  style={{
                    fontSize: 14,
                    lineHeight: 22,
                    fontWeight: '600',
                    color: colors.primaryInk,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {summary}
                </Text>
              </View>
            )}
            <View
              style={{
                flexDirection: actions.length > 2 ? 'column' : 'row',
                gap: 10,
                marginTop: 4,
              }}
            >
              {actions.map((action, index) => {
                const secondary = action.variant === 'secondary';
                const danger = action.variant === 'danger';
                return (
                  <Pressable
                    key={index}
                    accessibilityRole="button"
                    onPress={action.onPress}
                    style={({ pressed }) => [
                      {
                        flex: actions.length > 2 ? undefined : 1,
                        minHeight: 48,
                        paddingHorizontal: 12,
                        paddingVertical: 12,
                        borderRadius: 14,
                        borderWidth: 1,
                        borderColor: secondary ? colors.border : 'transparent',
                        backgroundColor: secondary
                          ? colors.paper
                          : danger
                            ? '#D82D45'
                            : colors.primary,
                        alignItems: 'center',
                        justifyContent: 'center',
                      },
                      pressed && { opacity: 0.75 },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        lineHeight: 20,
                        fontWeight: '700',
                        color: secondary ? colors.muted : colors.white,
                        textAlign: 'center',
                      }}
                    >
                      {action.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
