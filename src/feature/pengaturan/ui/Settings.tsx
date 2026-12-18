import { useState } from 'react';
import { Text, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { Icon } from '../../../shared/ui/Icon';
import { Page } from '../../../shared/ui/Page';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { Backup } from '../../backup/ui/Backup';
import { AppearanceForm } from './AppearanceForm';
import { SettingsRow } from './SettingsRow';
import { StoreProfileForm } from './StoreProfileForm';

type SettingsProps = {
  store: Store;
  onChanged: () => void;
  onRestored: () => void;
  onClose: () => void;
  onLock?: () => void;
};

export function Settings({ store, onChanged, onRestored, onClose, onLock }: SettingsProps) {
  const { ui, colors } = useTheme();

  const [profile, setProfile] = useState(false);
  const [appearance, setAppearance] = useState(false);
  const [backup, setBackup] = useState(false);
  const [message, setMessage] = useState('');
  const lastBackup = store.setting('lastBackupAt');
  const lastRestore = store.setting('lastRestoreAt');
  return (
    <View style={ui.fill}>
      <Page>
        <View style={{ gap: 4, marginBottom: 4 }}>
          <Text accessibilityRole="header" style={ui.title}>
            Pengaturan
          </Text>
          <Text style={ui.muted}>Kelola profil toko, struk, dan keamanan data.</Text>
        </View>
        <View style={{ padding: 16, gap: 10, borderRadius: 18, backgroundColor: colors.lavender }}>
          <View style={ui.row}>
            <Icon name="store" size={28} />
            <View style={[ui.fill, { gap: 3 }]}>
              <Text numberOfLines={2} style={ui.heading}>
                {store.setting('storeName') || 'Toko saya'}
              </Text>
              <Text style={{ fontSize: 12, lineHeight: 17, color: colors.muted }}>
                Satu toko · data tersimpan di perangkat
              </Text>
            </View>
          </View>
          {!!store.setting('storeAddress') && (
            <Text numberOfLines={2} style={ui.muted}>
              {store.setting('storeAddress')}
            </Text>
          )}
        </View>
        {!!message && (
          <Text
            accessibilityLiveRegion="polite"
            style={{ fontSize: 13, lineHeight: 19, color: colors.mintInk }}
          >
            {message}
          </Text>
        )}
        <Text accessibilityRole="header" style={[ui.label, { marginTop: 8 }]}>
          TOKO
        </Text>
        <SettingsRow
          icon="receipt"
          title="Profil toko & struk"
          description="Nama, alamat, telepon, dan pesan akhir struk"
          onPress={() => setProfile(true)}
        />
        <Text accessibilityRole="header" style={[ui.label, { marginTop: 8 }]}>
          TAMPILAN
        </Text>
        <SettingsRow
          icon="monitor"
          title="Warna aplikasi"
          description="Warna utama dengan primary-ink otomatis"
          onPress={() => setAppearance(true)}
        />
        <Text accessibilityRole="header" style={[ui.label, { marginTop: 8 }]}>
          KEAMANAN DATA
        </Text>
        <SettingsRow
          icon="backup"
          title="Backup & restore"
          description={
            lastBackup
              ? `Backup terakhir: ${new Date(lastBackup).toLocaleString('id-ID')}`
              : 'Belum ada backup. Simpan salinan data toko.'
          }
          onPress={() => setBackup(true)}
        />
        {!!lastRestore && (
          <Text style={{ fontSize: 11, lineHeight: 16, color: colors.muted }}>
            Restore terakhir: {new Date(lastRestore).toLocaleString('id-ID')}
          </Text>
        )}
        {onLock && (
          <SettingsRow
            icon="lock"
            title="Kunci aplikasi"
            description="Kembali ke layar PIN"
            onPress={onLock}
          />
        )}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 8,
            paddingHorizontal: 2,
            paddingTop: 4,
          }}
        >
          <Icon name="shield" size={17} color={colors.muted} />
          <Text style={[ui.fill, { fontSize: 11, lineHeight: 17, color: colors.muted }]}>
            PIN hanya membuka aplikasi. Tidak tersedia fitur lupa PIN. Backup tidak menyimpan atau
            mengganti PIN.
          </Text>
        </View>
      </Page>
      {profile && (
        <StoreProfileForm
          store={store}
          onSaved={() => {
            onChanged();
            setMessage('Profil toko disimpan.');
          }}
          onClose={() => setProfile(false)}
        />
      )}
      {appearance && (
        <AppearanceForm
          store={store}
          onClose={() => setAppearance(false)}
          onSaved={() => {
            onChanged();
            setMessage('Warna aplikasi disimpan.');
          }}
        />
      )}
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
