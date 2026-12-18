import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { Button } from '../../../shared/ui/Button';
import { Empty } from '../../../shared/ui/Empty';
import { Field } from '../../../shared/ui/Field';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { CustomerDetails } from './CustomerDetails';
import { CustomerRow } from './CustomerRow';
import { NewCustomer } from './NewCustomer';

type CustomersProps = {
  store: Store;
  onChanged: () => void;
  onSale: (id: string) => void;
  debtOnly?: boolean;
};

export function Customers({ store, onChanged, onSale, debtOnly = false }: CustomersProps) {
  const { ui } = useTheme();

  const [search, setSearch] = useState('');
  const [add, setAdd] = useState(false);
  const [selected, setSelected] = useState<string>();
  const customers = store
    .customers()
    .filter(
      (c) =>
        (!debtOnly || c.balance > 0) &&
        c.name.toLocaleLowerCase('id-ID').includes(search.trim().toLocaleLowerCase('id-ID')),
    );
  const customer = store.customers().find((c) => c.id === selected);
  return (
    <View style={ui.fill}>
      <FlatList
        data={customers}
        keyExtractor={(c) => c.id}
        contentContainerStyle={[ui.page, ui.compactList]}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            <View style={ui.between}>
              <Text style={ui.title}>{debtOnly ? 'Kasbon pelanggan' : 'Pelanggan'}</Text>
              {!debtOnly && (
                <Button icon="plus" title="Tambah pelanggan" onPress={() => setAdd(true)} />
              )}
            </View>
            <Field
              label="Cari pelanggan"
              value={search}
              onChangeText={setSearch}
              placeholder="Nama pelanggan"
            />
          </View>
        }
        ListEmptyComponent={
          <Empty
            icon="users"
            title={
              search.trim()
                ? 'Pelanggan tidak ditemukan'
                : debtOnly
                  ? 'Tidak ada kasbon tersisa'
                  : 'Belum ada pelanggan'
            }
            body={
              search.trim()
                ? 'Coba nama pelanggan lain.'
                : debtOnly
                  ? 'Pelanggan dengan sisa utang akan tampil di sini.'
                  : 'Penjualan lunas tidak memerlukan pelanggan. Kasbon wajib memilih pelanggan.'
            }
          />
        }
        renderItem={({ item }) => (
          <CustomerRow customer={item} onPress={() => setSelected(item.id)} />
        )}
      />
      {add && (
        <NewCustomer store={store} onClose={() => setAdd(false)} onSaved={() => onChanged()} />
      )}
      {customer && (
        <CustomerDetails
          store={store}
          id={customer.id}
          onClose={() => setSelected(undefined)}
          onChanged={onChanged}
          onSale={onSale}
        />
      )}
    </View>
  );
}
