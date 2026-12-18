import { DeferredSheet } from '../../../shared/ui/DeferredSheet';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import type { Product } from '../../../shared/domain/types';
import { Button } from '../../../shared/ui/Button';
import { Field } from '../../../shared/ui/Field';
import { Icon } from '../../../shared/ui/Icon';
import { Sheet } from '../../../shared/ui/Sheet';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { categoryTone } from '../domain/productGroups';
import { NewCategory } from './NewCategory';

type CategoryPickerProps = {
  store: Store;
  products: Product[];
  selected: string | null;
  onSelect: (name: string | null) => void;
  onClose: () => void;
  onChanged: () => void;
};

export function CategoryPicker(props: CategoryPickerProps) {
  return (
    <DeferredSheet title="Pilih kategori" onClose={props.onClose}>
      <CategoryPickerContent {...props} />
    </DeferredSheet>
  );
}

function CategoryPickerContent({
  store,
  products,
  selected,
  onSelect,
  onClose,
  onChanged,
}: CategoryPickerProps) {
  const { ui, colors } = useTheme();

  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const term = search.trim().toLowerCase();
  const categories = store.categories().filter((c) => c.name.toLowerCase().includes(term));
  const counts = new Map<string, number>();
  for (const product of products) {
    counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
  }
  return (
    <Sheet title="Pilih kategori" onClose={onClose}>
      <FlatList
        data={categories}
        keyExtractor={(c) => c.name}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[ui.page, ui.compactList]}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <Field
              label="Cari kategori"
              value={search}
              onChangeText={setSearch}
              placeholder="Nama kategori"
            />
            <Button
              title="Semua kategori"
              variant={selected === null ? 'primary' : 'secondary'}
              onPress={() => onSelect(null)}
            />
            <Button
              icon="plus"
              title="Tambah kategori"
              variant="secondary"
              onPress={() => setAdding(true)}
            />
          </View>
        }
        ListEmptyComponent={
          <Text style={ui.muted}>Kategori tidak ditemukan. Tambahkan kategori baru.</Text>
        }
        renderItem={({ item }) => {
          const tone = categoryTone(item.name);
          const active = selected === item.name;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Kategori ${item.name}, ${counts.get(item.name) ?? 0} produk`}
              accessibilityState={{ selected: active }}
              onPress={() => onSelect(item.name)}
              style={({ pressed }) => [
                ui.compactCard,
                ui.between,
                {
                  minHeight: 64,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? colors.lavender : colors.paper,
                },
                pressed && ui.pressed,
              ]}
            >
              <View style={{ padding: 8, borderRadius: 10, backgroundColor: tone.backgroundColor }}>
                <Icon name="tag" size={20} color={tone.color} />
              </View>
              <View style={[ui.fill, { gap: 2 }]}>
                <Text style={ui.productName}>{item.name}</Text>
                <Text style={ui.muted}>{counts.get(item.name) ?? 0} produk</Text>
              </View>
              <Icon
                name={active ? 'check' : 'arrow'}
                size={18}
                color={active ? colors.primary : colors.muted}
              />
            </Pressable>
          );
        }}
      />
      {adding && (
        <NewCategory
          store={store}
          onClose={() => setAdding(false)}
          onSaved={(name) => {
            onChanged();
            onSelect(name);
          }}
        />
      )}
    </Sheet>
  );
}
