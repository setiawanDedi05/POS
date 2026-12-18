import { Text } from 'react-native';
import { Card } from './Card';
import { type IconName } from './Icon';
import { IconTile } from './IconTile';
import { useTheme } from './ThemeProvider';

type EmptyProps = { title: string; body: string; icon?: IconName };

export function Empty({ title, body, icon = 'package' }: EmptyProps) {
  const { ui } = useTheme();

  return (
    <Card style={{ paddingVertical: 20, alignItems: 'center', gap: 16 }}>
      <IconTile icon={icon} size={48} />
      <Text style={[ui.heading, { textAlign: 'center' }]}>{title}</Text>
      <Text style={[ui.muted, { textAlign: 'center', maxWidth: 280 }]}>{body}</Text>
    </Card>
  );
}
