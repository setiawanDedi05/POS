import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import {
  DEFAULT_PRIMARY,
  PRIMARY_COLOR_SETTING,
  primaryPresets,
  primaryTokens,
  validatePrimary,
} from '../../../shared/domain/appTheme';
import { Button } from '../../../shared/ui/Button';
import { Field } from '../../../shared/ui/Field';
import { Icon } from '../../../shared/ui/Icon';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

type AppearanceFormProps = { store: Store; onSaved: () => void; onClose: () => void };

export function AppearanceForm({ store, onSaved, onClose }: AppearanceFormProps) {
  const { colors, ui, setPrimary } = useTheme();
  const [draft, setDraft] = useState(colors.primary);
  let preview = colors;
  let error = '';
  try {
    preview = { ...colors, ...primaryTokens(draft) };
  } catch (cause) {
    error = (cause as Error).message;
  }
  function save() {
    if (error) {
      return;
    }
    try {
      const primary = validatePrimary(draft);
      store.setSetting(PRIMARY_COLOR_SETTING, primary);
      setPrimary(primary);
      onSaved();
      onClose();
    } catch (cause) {
      showError(cause);
    }
  }
  return (
    <Sheet
      title="Warna aplikasi"
      onClose={onClose}
      footer={
        <View
          style={{
            paddingHorizontal: 20,
            paddingVertical: 12,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.paper,
          }}
        >
          <Button title="Simpan warna" icon="check" disabled={!!error} onPress={save} />
        </View>
      }
    >
      <Page>
        <Text style={ui.muted}>
          Pilih warna utama. Primary-ink dan latar aksen menyesuaikan otomatis. Perubahan diterapkan
          setelah disimpan.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {primaryPresets.map((preset) => {
            const selected = !error && preview.primary === preset.color;
            return (
              <Pressable
                key={preset.color}
                accessibilityRole="button"
                accessibilityLabel={`Warna ${preset.label}, ${preset.color}`}
                accessibilityState={{ selected }}
                onPress={() => setDraft(preset.color)}
                style={({ pressed }) => [
                  {
                    width: 80,
                    minHeight: 72,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: colors.paper,
                  },
                  pressed && ui.pressed,
                ]}
              >
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: preset.color,
                  }}
                >
                  {selected && <Icon name="check" size={18} color={colors.white} />}
                </View>
                <Text
                  style={{
                    fontSize: 11,
                    lineHeight: 16,
                    color: selected ? colors.primary : colors.muted,
                  }}
                >
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Field
          label="Kode warna HEX"
          value={draft}
          onChangeText={setDraft}
          placeholder="#7028FF"
          maxLength={7}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        {!!error && (
          <Text accessibilityLiveRegion="polite" style={ui.error}>
            {error}
          </Text>
        )}
        <Text style={{ fontSize: 11, lineHeight: 16, color: colors.muted }}>
          Gunakan warna cukup gelap agar tulisan putih pada tombol tetap jelas.
        </Text>
        <Text accessibilityRole="header" style={ui.heading}>
          Pratinjau
        </Text>
        <View
          style={{
            padding: 16,
            gap: 12,
            borderRadius: 16,
            backgroundColor: preview.lavender,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={{ fontSize: 16, fontWeight: '700', color: preview.primaryInk }}>
            Warna toko Anda
          </Text>
          <View
            style={{
              minHeight: 48,
              borderRadius: 12,
              backgroundColor: preview.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.white }}>
              Contoh tombol
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: 7,
                backgroundColor: preview.primaryInk,
              }}
            />
            <View>
              <Text style={{ fontSize: 12, fontWeight: '600', color: preview.primaryInk }}>
                Primary-ink · otomatis
              </Text>
              <Text style={{ fontSize: 12, color: preview.primaryInk }}>{preview.primaryInk}</Text>
            </View>
          </View>
        </View>
        <Button
          title="Kembalikan ungu default"
          variant="secondary"
          onPress={() => setDraft(DEFAULT_PRIMARY)}
        />
      </Page>
    </Sheet>
  );
}
