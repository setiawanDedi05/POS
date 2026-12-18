import { useRef, useState } from 'react';
import { Text } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { Button } from '../../../shared/ui/Button';
import { Field } from '../../../shared/ui/Field';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

type NewCategoryProps = { store: Store; onClose: () => void; onSaved: (name: string) => void };

export function NewCategory({ store, onClose, onSaved }: NewCategoryProps) {
  const { ui } = useTheme();

  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const saving = useRef(false);
  function save() {
    if (saving.current) {
      return;
    }
    const value = name.trim();
    if (!value) {
      setError('Isi nama kategori.');
      return;
    }
    if (store.categories().some((c) => c.name.toLowerCase() === value.toLowerCase())) {
      setError('Kategori sudah ada. Pilih kategori tersebut dari daftar.');
      return;
    }
    saving.current = true;
    try {
      store.addCategory(value);
      onSaved(value);
    } catch (e) {
      saving.current = false;
      showError(e);
    }
  }
  return (
    <Sheet title="Tambah kategori" onClose={onClose}>
      <Page>
        <Field
          label="Nama kategori"
          icon="tag"
          value={name}
          onChangeText={(value) => {
            setName(value);
            setError('');
          }}
          placeholder="Contoh: Produk Lokal"
          maxLength={160}
        />
        {!!error && (
          <Text accessibilityLiveRegion="polite" style={ui.error}>
            {error}
          </Text>
        )}
        <Button icon="check" title="Simpan kategori" onPress={save} />
      </Page>
    </Sheet>
  );
}
