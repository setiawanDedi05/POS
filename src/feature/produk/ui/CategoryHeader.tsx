import { Text, View } from 'react-native';
import { Icon } from '../../../shared/ui/Icon';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { categoryTone } from '../domain/productGroups';

type CategoryHeaderProps = { name: string; count: number; colored?: boolean };

export function CategoryHeader({ name, count, colored = false }: CategoryHeaderProps) {
  const { colors, ui } = useTheme();

  const tone = colored
    ? categoryTone(name)
    : { backgroundColor: colors.background, borderColor: colors.border, color: colors.ink };
  if (colored) {
    return (
      <View>
        <View style={[ui.row, { alignItems: 'flex-end', gap: 0 }]}>
          <View
            style={[
              ui.row,
              {
                maxWidth: '78%',
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderTopLeftRadius: 12,
                borderTopRightRadius: 12,
                backgroundColor: tone.backgroundColor,
                borderWidth: 1,
                borderBottomWidth: 0,
                borderColor: tone.borderColor,
              },
            ]}
          >
            <Icon name="tag" size={16} color={tone.color} />
            <Text
              accessibilityRole="header"
              style={[ui.productName, { flexShrink: 1, color: tone.color }]}
            >
              {name}
            </Text>
          </View>
          <Text
            style={[
              ui.muted,
              {
                flex: 1,
                textAlign: 'right',
                paddingBottom: 8,
                paddingLeft: 8,
                fontVariant: ['tabular-nums'],
              },
            ]}
          >
            {count} produk
          </Text>
        </View>
        <View
          style={{
            height: 10,
            backgroundColor: tone.backgroundColor,
            borderWidth: 1,
            borderBottomWidth: 0,
            borderColor: tone.borderColor,
            borderTopRightRadius: 12,
          }}
        />
      </View>
    );
  }
  return (
    <View
      style={[
        ui.between,
        {
          marginTop: 10,
          padding: 12,
          borderRadius: 12,
          borderWidth: 1,
          backgroundColor: tone.backgroundColor,
          borderColor: tone.borderColor,
        },
      ]}
    >
      <Text accessibilityRole="header" style={[ui.productName, ui.fill, { color: tone.color }]}>
        {name}
      </Text>
      <Text style={[ui.muted, { color: tone.color }]}>{count} produk</Text>
    </View>
  );
}
