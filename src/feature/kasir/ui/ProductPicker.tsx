import { useState } from 'react';
import { Image, Pressable, SectionList, Text, View, useWindowDimensions } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { rupiah } from '../../../shared/domain/money';
import type { Product } from '../../../shared/domain/types';
import { Empty } from '../../../shared/ui/Empty';
import { Field } from '../../../shared/ui/Field';
import { Icon } from '../../../shared/ui/Icon';
import { Sheet } from '../../../shared/ui/Sheet';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { groupProducts } from '../../produk/domain/productGroups';

type ProductPickerProps = { store: Store; onChoose: (p: Product) => void; onClose: () => void };

export function ProductPicker({ store, onChoose, onClose }: ProductPickerProps) {
  const { colors, ui } = useTheme();

  const [search, setSearch] = useState('');
  const [listHeight, setListHeight] = useState(120);
  const { height } = useWindowDimensions();
  const sections = groupProducts(store.products(search.trim(), false, { includeCategory: true }));
  const sheetHeight = Math.min(height * 0.8, Math.max(280, listHeight + 200));
  return (
    <Sheet title="Pilih produk" onClose={onClose} bottomHeight={sheetHeight}>
      <View
        style={{
          paddingHorizontal: 20,
          paddingTop: 8,
          paddingBottom: 14,
          backgroundColor: colors.paper,
        }}
      >
        <Field
          label="Cari produk"
          value={search}
          onChangeText={setSearch}
          placeholder="Nama, kategori, kode, atau barcode"
        />
      </View>
      <SectionList
        sections={sections}
        stickySectionHeadersEnabled={false}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={(_, contentHeight) => setListHeight(contentHeight)}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 16, gap: 8 }}
        ListEmptyComponent={
          <Empty
            title="Produk tidak ditemukan"
            body="Tambahkan dari menu Produk atau gunakan produk custom di kasir."
          />
        }
        renderSectionHeader={({ section }) => (
          <View style={[ui.between, { paddingHorizontal: 4, paddingTop: 8, paddingBottom: 2 }]}>
            <Text accessibilityRole="header" style={[ui.productName, { flex: 1 }]}>
              {section.title}
            </Text>
            <Text style={ui.muted}>{section.data.length} produk</Text>
          </View>
        )}
        renderItem={({ item: p }) => {
          const photo = store.setting(`productPhoto:${p.id}`);
          return (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                padding: 10,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 14,
                backgroundColor: colors.paper,
              }}
            >
              <View
                style={{
                  width: 50,
                  height: 58,
                  borderRadius: 10,
                  backgroundColor: colors.lavender,
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                {photo ? (
                  <Image
                    source={{ uri: photo }}
                    accessibilityLabel={`Foto ${p.name}`}
                    resizeMode="contain"
                    style={{ width: '100%', height: '100%' }}
                  />
                ) : (
                  <Icon name="package" size={26} />
                )}
              </View>
              <View style={[ui.fill, { gap: 3 }]}>
                <Text numberOfLines={2} style={ui.productName}>
                  {p.name}
                </Text>
                <Text style={ui.productPrice}>
                  {rupiah(p.price)} / {p.unit}
                </Text>
                <Text numberOfLines={1} style={[ui.muted, { fontSize: 11, lineHeight: 15 }]}>
                  {p.code}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Tambah ${p.name}`}
                onPress={() => onChoose(p)}
                style={({ pressed }) => [
                  {
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    backgroundColor: colors.lavender,
                    alignItems: 'center',
                    justifyContent: 'center',
                  },
                  pressed && ui.pressed,
                ]}
              >
                <Icon name="plus" size={23} />
              </Pressable>
            </View>
          );
        }}
      />
    </Sheet>
  );
}
