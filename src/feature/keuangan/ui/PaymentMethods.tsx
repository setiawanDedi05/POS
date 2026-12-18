import { View } from 'react-native';
import type { Method } from '../../../shared/domain/types';
import { Chip } from '../../../shared/ui/Chip';
import { useTheme } from '../../../shared/ui/ThemeProvider';

type PaymentMethodsProps = { value: Method; onChange: (method: Method) => void };

export function PaymentMethods({ value, onChange }: PaymentMethodsProps) {
  const { ui } = useTheme();

  return (
    <View style={ui.wrap}>
      {(['Tunai', 'Transfer', 'QRIS'] as const).map((method) => (
        <Chip
          key={method}
          title={method}
          icon={method === 'Tunai' ? 'wallet' : method === 'Transfer' ? 'card' : 'qr'}
          active={value === method}
          onPress={() => onChange(method)}
        />
      ))}
    </View>
  );
}
