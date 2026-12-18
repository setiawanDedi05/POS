import { useState } from 'react';
import { Text } from 'react-native';
import { nominal, quantity } from '../../../shared/domain/money';
import type { CartItem } from '../../../shared/domain/types';
import { Button } from '../../../shared/ui/Button';
import { Field } from '../../../shared/ui/Field';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

type QuantityFormProps = { item: CartItem; onSave: (qty: number) => void; onClose: () => void };

export function QuantityForm({ item, onSave, onClose }: QuantityFormProps) {
  const { ui } = useTheme();

  const [qty, setQty] = useState(String(item.qty));
  return (
    <Sheet title="Ubah jumlah" onClose={onClose}>
      <Page>
        <Text style={ui.heading}>{item.name}</Text>
        <Field
          label="Jumlah barang"
          value={qty}
          onChangeText={setQty}
          keyboardType="number-pad"
          maxLength={7}
        />
        <Button
          icon="check"
          title="Simpan jumlah"
          onPress={() => {
            try {
              onSave(quantity(nominal(qty)));
              onClose();
            } catch (e) {
              showError(e);
            }
          }}
        />
      </Page>
    </Sheet>
  );
}
