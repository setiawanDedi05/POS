import { useState } from 'react';
import { Text, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { required } from '../../../shared/domain/money';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { Field } from '../../../shared/ui/Field';
import { Page } from '../../../shared/ui/Page';
import { showError } from '../../../shared/ui/showError';
import { ui } from '../../../shared/ui/styles';
import { Backup } from '../../backup/ui/Backup';
type SettingsProps = {
  store: Store;
  onChanged: () => void;
  onRestored: () => void;
  onClose: () => void;
  onLock?: () => void;
};

export function Settings({ store, onChanged, onRestored, onClose, onLock }: SettingsProps) {
  const [name, setName] = useState(store.setting('storeName'));
  const [address, setAddress] = useState(store.setting('storeAddress'));
  const [phone, setPhone] = useState(store.setting('storePhone'));
  const [footer, setFooter] = useState(store.setting('receiptFooter'));
  const [backup, setBackup] = useState(false);
  const [message, setMessage] = useState('');
  function save() {
    try {
      const valid = required(name, 'Nama toko');
      store.db.withTransactionSync(() => {
        store.setSetting('storeName', valid);
        store.setSetting('storeAddress', address.trim());
        store.setSetting('storePhone', phone.trim());
        store.setSetting('receiptFooter', footer.trim());
      });
      onChanged();
      setMessage('Profil toko disimpan.');
    } catch (e) {
      showError(e);
    }
  }
  return (
    <View style={ui.fill}>
      <Page>
        <Text accessibilityRole="header" style={ui.title}>
          Pengaturan
        </Text>
        <Field icon="store" label="Nama toko" value={name} onChangeText={setName} />
        <Field
          icon="home"
          label="Alamat toko (opsional)"
          value={address}
          onChangeText={setAddress}
          multiline
        />
        <Field
          icon="phone"
          label="Telepon toko (opsional)"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <Field
          icon="receipt"
          label="Pesan akhir struk (opsional)"
          value={footer}
          onChangeText={setFooter}
          multiline
        />
        <Button icon="check" title="Simpan profil toko" onPress={save} />
        {!!message && <Text style={ui.muted}>{message}</Text>}
        <Card>
          <Text style={ui.heading}>Keamanan data</Text>
          <Text style={ui.muted}>
            Backup terakhir:{' '}
            {store.setting('lastBackupAt')
              ? new Date(store.setting('lastBackupAt')).toLocaleString('id-ID')
              : 'Belum pernah'}
          </Text>
          {!!store.setting('lastRestoreAt') && (
            <Text style={ui.muted}>
              Restore terakhir: {new Date(store.setting('lastRestoreAt')).toLocaleString('id-ID')}
            </Text>
          )}
          <Button icon="backup" title="Backup & restore" onPress={() => setBackup(true)} />
          <Text style={ui.muted}>
            PIN hanya membuka aplikasi. Tidak tersedia fitur lupa PIN. Backup tidak menyimpan atau
            mengganti PIN.
          </Text>
        </Card>
        {onLock && (
          <Button icon="lock" title="Kunci aplikasi" variant="secondary" onPress={onLock} />
        )}
      </Page>
      {backup && (
        <Backup
          store={store}
          onChanged={onChanged}
          onRestored={() => {
            onRestored();
            onClose();
          }}
          onClose={() => setBackup(false)}
        />
      )}
    </View>
  );
}
