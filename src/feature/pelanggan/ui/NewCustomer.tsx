import { useRef, useState } from 'react';
import { Text } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { required } from '../../../shared/domain/money';
import { Button } from '../../../shared/ui/Button';
import { Field } from '../../../shared/ui/Field';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { CustomerRow } from './CustomerRow';

type NewCustomerProps = { store: Store; onSaved: (id: string) => void; onClose: () => void };

export function NewCustomer({ store, onSaved, onClose }: NewCustomerProps) {
  const { ui } = useTheme();

  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [separate, setSeparate] = useState(false);
  const same = store
    .customers()
    .filter(
      (c) => c.name.trim().toLocaleLowerCase('id-ID') === name.trim().toLocaleLowerCase('id-ID'),
    );
  const saving = useRef(false);
  function save() {
    if (saving.current) {
      return;
    }
    try {
      required(name, 'Nama pelanggan');
      if (same.length && !separate) {
        setError(
          'Nama ini sudah ada. Pilih pelanggan lama atau konfirmasi membuat pelanggan berbeda.',
        );
        return;
      }
      saving.current = true;
      const id = store.addCustomer(name);
      onSaved(id);
      onClose();
    } catch (e) {
      saving.current = false;
      showError(e);
    }
  }
  return (
    <Sheet title="Tambah pelanggan" onClose={onClose}>
      <Page>
        <Field
          icon="users"
          label="Nama pelanggan"
          value={name}
          onChangeText={(value) => {
            setName(value);
            setSeparate(false);
            setError('');
          }}
          placeholder="Nama pelanggan"
        />
        {error ? <Text style={ui.error}>{error}</Text> : null}
        {same.length > 0 && (
          <>
            <Text style={ui.heading}>Pelanggan bernama sama</Text>
            <Text style={ui.muted}>Saldo masing-masing pelanggan tetap terpisah.</Text>
            {same.map((c) => (
              <CustomerRow
                key={c.id}
                customer={c}
                onPress={() => {
                  onSaved(c.id);
                  onClose();
                }}
              />
            ))}
            <Button
              title={separate ? 'Pelanggan berbeda dikonfirmasi' : 'Buat pelanggan berbeda'}
              variant="secondary"
              onPress={() => setSeparate(true)}
            />
          </>
        )}
        <Button icon="check" title="Simpan pelanggan" onPress={save} />
      </Page>
    </Sheet>
  );
}
