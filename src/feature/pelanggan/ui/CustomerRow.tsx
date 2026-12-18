import { Pressable, Text, View } from 'react-native';
import { rupiah } from '../../../shared/domain/money';
import type { Customer } from '../../../shared/domain/types';
import { Card } from '../../../shared/ui/Card';
import { Icon } from '../../../shared/ui/Icon';
import { useTheme } from '../../../shared/ui/ThemeProvider';

type CustomerRowProps = { customer: Customer; onPress: () => void };

export function CustomerRow({ customer, onPress }: CustomerRowProps) {
  const { ui, colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${customer.name}, pelanggan ${customer.id.slice(-6)}, kasbon ${rupiah(customer.balance)}`}
      onPress={onPress}
    >
      <Card style={ui.compactCard}>
        <View style={ui.between}>
          <View style={[ui.row, ui.fill]}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 16,
                backgroundColor: customer.balance ? colors.peach : colors.mint,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 0,
              }}
            >
              <Text
                style={{
                  fontSize: 21,
                  fontWeight: '800',
                  color: customer.balance ? colors.peachInk : colors.mintInk,
                }}
              >
                {Array.from(customer.name.trim())[0]?.toLocaleUpperCase('id-ID')}
              </Text>
            </View>
            <Text style={[ui.productName, ui.fill]}>{customer.name}</Text>
          </View>
          <Text style={[ui.productPrice, { flexShrink: 1, textAlign: 'right' }]}>
            {rupiah(customer.balance)}
          </Text>
          <Icon name="arrow" size={16} color={colors.muted} />
        </View>
        <Text style={ui.muted}>Pelanggan #{customer.id.slice(-6).toUpperCase()}</Text>
      </Card>
    </Pressable>
  );
}
