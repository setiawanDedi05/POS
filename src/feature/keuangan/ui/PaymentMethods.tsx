import { View } from 'react-native';
import type { Method } from '../../../shared/domain/types';
import { Chip } from '../../../shared/ui/Chip';
import { ui } from '../../../shared/ui/styles';

type PaymentMethodsProps = { value: Method; onChange: (method: Method) => void };

export function PaymentMethods({ value, onChange }: PaymentMethodsProps) {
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
