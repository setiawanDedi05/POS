import { ActivityIndicator, Text, View } from 'react-native';
import { Page } from '../../../shared/ui/Page';
import { useTheme } from '../../../shared/ui/ThemeProvider';

export function ProductFormLoading() {
  const { colors, ui } = useTheme();
  return (
    <Page>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel="Memuat formulir produk"
        accessibilityState={{ busy: true }}
        style={{ gap: 24 }}
      >
        <View style={[ui.row, { padding: 14, borderRadius: 12, backgroundColor: colors.lavender }]}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: colors.paper,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ActivityIndicator color={colors.primary} />
          </View>
          <Text
            accessibilityLiveRegion="polite"
            style={[ui.text, { color: colors.primaryInk, fontWeight: '600', flexShrink: 1 }]}
          >
            Memuat formulir produk…
          </Text>
        </View>
        <View importantForAccessibility="no-hide-descendants" style={{ gap: 24 }}>
          <View
            style={{
              alignItems: 'center',
              paddingVertical: 20,
              gap: 12,
              backgroundColor: colors.paper,
              borderRadius: 16,
            }}
          >
            <View
              style={{
                width: 100,
                height: 100,
                borderRadius: 16,
                backgroundColor: colors.lavender,
              }}
            />
            <View
              style={{ width: 120, height: 12, borderRadius: 6, backgroundColor: colors.border }}
            />
          </View>
          {[0, 1, 2].map((field) => (
            <View key={field} style={{ gap: 10 }}>
              <View
                style={{
                  width: field === 1 ? 72 : 104,
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: colors.border,
                }}
              />
              <View
                style={{
                  height: 52,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.paper,
                  padding: 16,
                  justifyContent: 'center',
                }}
              >
                <View
                  style={{
                    width: field === 1 ? '40%' : '65%',
                    height: 12,
                    borderRadius: 6,
                    backgroundColor: colors.lavender,
                  }}
                />
              </View>
            </View>
          ))}
        </View>
      </View>
    </Page>
  );
}
