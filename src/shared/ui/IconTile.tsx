import { View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { useTheme } from './ThemeProvider';

type IconTileProps = { icon: IconName; tone?: 'lavender' | 'mint' | 'peach'; size?: number };

export function IconTile({ icon, tone = 'lavender', size = 48 }: IconTileProps) {
  const { colors } = useTheme();

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors[tone],
      }}
    >
      <Icon
        name={icon}
        size={size * 0.48}
        color={
          tone === 'mint' ? colors.mintInk : tone === 'peach' ? colors.peachInk : colors.primary
        }
      />
    </View>
  );
}
