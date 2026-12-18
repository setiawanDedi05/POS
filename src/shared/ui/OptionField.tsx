import { useState } from 'react';
import { FlatList, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { required } from '../domain/money';
import { Button } from './Button';
import { Empty } from './Empty';
import { Field } from './Field';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { Sheet } from './Sheet';
import { showError } from './showError';
import { useTheme } from './ThemeProvider';

type Option = { name: string; count?: number };
type OptionFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly Option[];
};

export function OptionField({ label, value, onChange, options }: OptionFieldProps) {
  const { ui, colors } = useTheme();

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [added, setAdded] = useState<Option[]>([]);
  const [listHeight, setListHeight] = useState(180);
  const { height } = useWindowDimensions();
  const icon = label === 'Satuan' ? 'package' : 'tag';
  const lowerLabel = label.toLocaleLowerCase('id-ID');
  const normalize = (name: string) => name.trim().toLocaleLowerCase('id-ID');
  const all = [
    ...options,
    ...added.filter(
      (item) => !options.some((option) => normalize(option.name) === normalize(item.name)),
    ),
  ];
  if (value.trim() && !all.some((option) => normalize(option.name) === normalize(value))) {
    all.push({ name: value.trim(), count: label === 'Kategori' ? 0 : undefined });
  }
  const filtered = all
    .filter((option) => normalize(option.name).includes(normalize(search)))
    .sort(
      (a, b) =>
        Number(normalize(b.name) === normalize(value)) -
          Number(normalize(a.name) === normalize(value)) || a.name.localeCompare(b.name, 'id'),
    );
  const canAdd =
    !!search.trim() && !all.some((option) => normalize(option.name) === normalize(search));
  function add() {
    try {
      const name = required(search, label, label === 'Satuan' ? 40 : 160);
      if (!canAdd) {
        return;
      }
      setAdded((current) => [...current, { name, count: label === 'Kategori' ? 0 : undefined }]);
      onChange(name);
      setOpen(false);
    } catch (e) {
      showError(e);
    }
  }
  return (
    <View style={{ gap: 8 }}>
      <View style={ui.row}>
        <View style={ui.fill}>
          <Field icon={icon} label={label} value={value} onChangeText={onChange} />
        </View>
        <View style={{ paddingTop: 23 }}>
          <IconButton
            icon="chevron"
            label={`Pilih ${lowerLabel}`}
            onPress={() => {
              setSearch('');
              setOpen(true);
            }}
          />
        </View>
      </View>
      {open && (
        <Sheet
          title={`Pilih ${lowerLabel}`}
          onClose={() => setOpen(false)}
          bottomHeight={Math.min(height * 0.85, Math.max(300, listHeight + 240))}
        >
          <View
            style={{
              paddingHorizontal: 20,
              paddingTop: 6,
              paddingBottom: 12,
              backgroundColor: colors.paper,
            }}
          >
            <Field
              label={`Cari ${lowerLabel}`}
              value={search}
              onChangeText={setSearch}
              placeholder={`Cari atau ketik ${lowerLabel} baru`}
              maxLength={label === 'Satuan' ? 40 : 160}
            />
          </View>
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.name}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={(_, size) => setListHeight(size)}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12, gap: 6 }}
            ListEmptyComponent={
              <Empty
                icon="search"
                title={`${label} belum tersedia`}
                body="Tambahkan pilihan dari nama yang sudah diketik."
              />
            }
            renderItem={({ item }) => {
              const active = normalize(item.name) === normalize(value);
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name}${item.count === undefined ? '' : `, ${item.count} produk`}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    onChange(item.name);
                    setOpen(false);
                  }}
                  style={({ pressed }) => [
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      minHeight: 56,
                      padding: 12,
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.lavender : colors.paper,
                    },
                    pressed && ui.pressed,
                  ]}
                >
                  <Icon name={icon} size={19} color={active ? colors.primary : colors.muted} />
                  <Text
                    style={[
                      ui.text,
                      {
                        flex: 1,
                        fontWeight: active ? '700' : '500',
                        color: active ? colors.primary : colors.ink,
                      },
                    ]}
                  >
                    {item.name}
                  </Text>
                  {item.count !== undefined && <Text style={ui.muted}>{item.count} produk</Text>}
                  {active && <Icon name="check" size={19} />}
                </Pressable>
              );
            }}
          />
          <View
            style={{
              paddingHorizontal: 20,
              paddingVertical: 12,
              gap: 6,
              backgroundColor: colors.paper,
              borderTopWidth: 1,
              borderTopColor: colors.border,
            }}
          >
            <Button
              icon="plus"
              title={canAdd ? `Tambah ${lowerLabel} “${search.trim()}”` : `Tambah ${lowerLabel}`}
              variant="secondary"
              disabled={!canAdd}
              onPress={add}
            />
            <Text style={{ fontSize: 11, lineHeight: 16, color: colors.muted }}>
              Ketik nama baru di pencarian. Pilihan disimpan bersama produk.
            </Text>
          </View>
        </Sheet>
      )}
    </View>
  );
}
