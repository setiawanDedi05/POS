import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { required } from '../../../shared/domain/money';
import { Button } from '../../../shared/ui/Button';
import { Field } from '../../../shared/ui/Field';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { Icon } from '../../../shared/ui/Icon';
import { StoreReceiptPreview } from './StoreReceiptPreview';

type StoreProfileFormProps = { store: Store; onSaved: () => void; onClose: () => void };

export function StoreProfileForm({ store, onSaved, onClose }: StoreProfileFormProps) {
  const { colors, ui } = useTheme();

  const [name, setName] = useState(store.setting('storeName'));
  const [address, setAddress] = useState(store.setting('storeAddress'));
  const [phone, setPhone] = useState(store.setting('storePhone'));
  const [footer, setFooter] = useState(store.setting('receiptFooter'));
  const [preview, setPreview] = useState(false);
  const saving = useRef(false);
  function save() {
    if (saving.current) {
      return;
    }
    try {
      const valid = required(name, 'Nama toko');
      saving.current = true;
      store.db.withTransactionSync(() => {
        store.setSetting('storeName', valid);
        store.setSetting('storeAddress', address.trim());
        store.setSetting('storePhone', phone.trim());
        store.setSetting('receiptFooter', footer.trim());
      });
      onSaved();
      onClose();
    } catch (error) {
      saving.current = false;
      showError(error);
    }
  }
  return (
    <Sheet
      title="Profil toko & struk"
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
          <Button icon="check" title="Simpan perubahan" disabled={!name.trim()} onPress={save} />
        </View>
      }
    >
      <Page>
        <View style={[ui.row, { gap: 10 }]}>
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.lavender,
            }}
          >
            <Icon name="store" size={20} />
          </View>
          <View style={ui.fill}>
            <Text style={[ui.heading, { fontSize: 16 }]}>Informasi toko</Text>
            <Text style={{ fontSize: 12, lineHeight: 18, color: colors.muted }}>
              Nama toko wajib diisi. Kontak boleh dikosongkan.
            </Text>
          </View>
        </View>
        <Field
          icon="store"
          label="Nama toko"
          value={name}
          onChangeText={setName}
          placeholder="Contoh: Toko Sumber Rezeki"
          autoCapitalize="words"
          returnKeyType="next"
          style={{ minHeight: 44, paddingVertical: 8, fontSize: 15 }}
        />
        <Field
          icon="home"
          label="Alamat (opsional)"
          value={address}
          onChangeText={setAddress}
          placeholder="Alamat yang tampil di struk"
          multiline
          style={{ minHeight: 60, paddingVertical: 10, fontSize: 15 }}
        />
        <Field
          icon="phone"
          label="Telepon (opsional)"
          value={phone}
          onChangeText={setPhone}
          placeholder="Contoh: 081234567890"
          keyboardType="phone-pad"
          style={{ minHeight: 44, paddingVertical: 8, fontSize: 15 }}
        />
        <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 4 }} />
        <View style={[ui.row, { gap: 8 }]}>
          <Icon name="receipt" size={19} />
          <Text accessibilityRole="header" style={[ui.heading, { fontSize: 16 }]}>
            Pesan pada struk
          </Text>
        </View>
        <Field
          label="Pesan penutup (opsional)"
          value={footer}
          onChangeText={setFooter}
          placeholder="Contoh: Terima kasih sudah berbelanja!"
          multiline
          style={{ minHeight: 64, paddingVertical: 10, fontSize: 15 }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: preview }}
          onPress={() => setPreview(!preview)}
          style={({ pressed }) => [
            ui.between,
            {
              minHeight: 48,
              paddingHorizontal: 12,
              borderRadius: 12,
              backgroundColor: colors.lavender,
            },
            pressed && ui.pressed,
          ]}
        >
          <Text style={{ fontSize: 13, fontWeight: '600', color: colors.primary }}>
            Pratinjau informasi struk
          </Text>
          <Icon name={preview ? 'minus' : 'plus'} size={18} />
        </Pressable>
        {preview && (
          <StoreReceiptPreview name={name} address={address} phone={phone} footer={footer} />
        )}
      </Page>
    </Sheet>
  );
}
