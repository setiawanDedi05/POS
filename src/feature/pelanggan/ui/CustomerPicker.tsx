import { DeferredSheet } from '../../../shared/ui/DeferredSheet';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { Button } from '../../../shared/ui/Button';
import { Empty } from '../../../shared/ui/Empty';
import { Field } from '../../../shared/ui/Field';
import { Sheet } from '../../../shared/ui/Sheet';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { CustomerRow } from './CustomerRow';
import { NewCustomer } from './NewCustomer';

type CustomerPickerProps = {
  store: Store;
  onSelect: (id: string) => void;
  onClose: () => void;
  onChanged: () => void;
};

export function CustomerPicker(props: CustomerPickerProps) {
  return (
    <DeferredSheet title="Pilih pelanggan" onClose={props.onClose}>
      <CustomerPickerContent {...props} />
    </DeferredSheet>
  );
}

function CustomerPickerContent({ store, onSelect, onClose, onChanged }: CustomerPickerProps) {
  const { ui } = useTheme();

  const [search, setSearch] = useState('');
  const [add, setAdd] = useState(false);
  const customers = store
    .customers()
    .filter(
      (c) =>
        c.active && c.name.toLocaleLowerCase('id-ID').includes(search.toLocaleLowerCase('id-ID')),
    );
  return (
    <Sheet title="Pilih pelanggan" onClose={onClose}>
      <FlatList
        data={customers}
        keyExtractor={(c) => c.id}
        contentContainerStyle={[ui.page, ui.compactList]}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            <Field
              label="Cari pelanggan"
              value={search}
              onChangeText={setSearch}
              placeholder="Nama pelanggan"
            />
            <Button icon="plus" title="Tambah pelanggan" onPress={() => setAdd(true)} />
          </View>
        }
        ListEmptyComponent={
          <Empty
            icon="users"
            title="Pelanggan tidak ditemukan"
            body="Tambahkan pelanggan untuk mencatat kasbon."
          />
        }
        renderItem={({ item }) => <CustomerRow customer={item} onPress={() => onSelect(item.id)} />}
      />
      {add && (
        <NewCustomer
          store={store}
          onClose={() => setAdd(false)}
          onSaved={(id) => {
            onChanged();
            onSelect(id);
          }}
        />
      )}
    </Sheet>
  );
}
