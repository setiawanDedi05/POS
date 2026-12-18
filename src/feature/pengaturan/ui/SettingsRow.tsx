import { Pressable, Text, View } from 'react-native';
import { Icon, type IconName } from '../../../shared/ui/Icon';
import { useTheme } from '../../../shared/ui/ThemeProvider';

type SettingsRowProps = { title: string; description: string; icon: IconName; onPress: () => void };

export function SettingsRow({ title, description, icon, onPress }: SettingsRowProps) {
  const { colors, ui } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 68,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          padding: 14,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 16,
          backgroundColor: colors.paper,
        },
        pressed && ui.pressed,
      ]}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          backgroundColor: colors.lavender,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={21} />
      </View>
      <View style={[ui.fill, { gap: 3 }]}>
        <Text style={[ui.productName, { fontSize: 14 }]}>{title}</Text>
        <Text style={{ fontSize: 12, lineHeight: 17, color: colors.muted }}>{description}</Text>
      </View>
      <Icon name="forward" size={18} color={colors.muted} />
    </Pressable>
  );
}
