import { useRef, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import Device from '../../../shared/adapters/PosDevice';
import { validateInStaging } from '../../../shared/data/database';
import type { Snapshot, Store } from '../../../shared/data/store';
import { localDay } from '../../../shared/domain/money';
import { AppAlert as Alert } from '../../../shared/ui/AppAlert';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { Field } from '../../../shared/ui/Field';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import {
  backupPassword,
  backupSummary,
  hasStoreData,
  restoreBackup,
  saveBackup,
} from '../data/backup';
type BackupProps = {
  store: Store;
  onChanged: () => void;
  onRestored: () => void;
  onClose: () => void;
};

export function Backup({ store, onChanged, onRestored, onClose }: BackupProps) {
  const { ui, colors } = useTheme();

  const [mode, setMode] = useState<'backup' | 'restore'>('backup');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [safety, setSafety] = useState('');
  const [safetyConfirm, setSafetyConfirm] = useState('');
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [message, setMessage] = useState('');
  const pending = useRef(false);
  const [needsSafety] = useState(() => hasStoreData(store));
  const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');
  async function run(task: () => Promise<void>) {
    if (pending.current) {
      return;
    }
    pending.current = true;
    setBusy(true);
    setMessage('');
    try {
      await task();
    } catch (e) {
      showError(e);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function backup() {
    await run(async () => {
      backupPassword(password, confirm);
      if (await saveBackup(store, Device, password, `pos-backup-${stamp()}.json`)) {
        store.db.withTransactionSync(() => {
          store.setSetting('lastBackupAt', new Date().toISOString());
          store.setSetting('lastBackupDay', localDay());
        });
        onChanged();
        setPassword('');
        setConfirm('');
        setMessage('Backup terenkripsi berhasil disimpan dan diverifikasi.');
      } else {
        setMessage('Backup dibatalkan.');
      }
    });
  }
  async function read() {
    await run(async () => {
      if (password.length < 8 || password.length > 128) {
        throw new Error('Isi kata sandi backup 8–128 karakter.');
      }
      const text = await Device.pickTextFile(24 * 1024 * 1024);
      if (text === null) {
        return;
      }
      const raw = await Device.decryptBackup(text, password);
      setSnapshot(validateInStaging(JSON.parse(raw)));
      setPassword('');
      setAccepted(false);
    });
  }
  function restore() {
    try {
      if (needsSafety) {
        backupPassword(safety, safetyConfirm);
      }
    } catch (e) {
      showError(e);
      return;
    }
    if (!snapshot || !accepted) {
      return;
    }
    Alert.alert(
      'Ganti seluruh data toko?',
      needsSafety
        ? 'PIN perangkat tetap. Setelah backup pengaman tersimpan dan diverifikasi, seluruh data aktif diganti dengan isi backup. Keranjang yang terbuka dibuang.'
        : 'Database belum berisi produk, pelanggan, atau transaksi. Backup pengaman tidak diperlukan. PIN perangkat tetap.',
      [
        { text: 'Periksa lagi', style: 'cancel' },
        {
          text: needsSafety ? 'Backup pengaman & restore' : 'Pulihkan data',
          style: 'destructive',
          onPress: () =>
            run(async () => {
              if (
                await restoreBackup(
                  store,
                  Device,
                  snapshot,
                  safety,
                  `pos-sebelum-restore-${stamp()}.json`,
                )
              ) {
                setSnapshot(undefined);
                setSafety('');
                setSafetyConfirm('');
                onRestored();
                onClose();
                Alert.alert(
                  'Restore selesai',
                  'Data toko berhasil dipulihkan. PIN perangkat tetap berlaku.',
                );
              } else {
                setMessage('Backup pengaman dibatalkan; data aktif tidak diubah.');
              }
            }),
        },
      ],
    );
  }
  const summary = snapshot ? backupSummary(snapshot) : null;
  return (
    <Sheet title="Backup & restore" onClose={onClose} busy={busy}>
      <Page>
        <Text style={ui.muted}>
          Backup mencakup seluruh data toko dan transaksi. Kata sandi terpisah dari PIN, minimal 8
          karakter; simpan baik-baik. PIN perangkat tidak ikut backup. Pilih penyimpanan yang tetap
          tersedia jika ponsel rusak atau hilang.
        </Text>
        <View style={ui.row}>
          <Button
            icon="backup"
            title="Buat backup"
            variant={mode === 'backup' ? 'primary' : 'secondary'}
            disabled={busy}
            onPress={() => {
              setMode('backup');
              setSnapshot(undefined);
              setPassword('');
              setConfirm('');
              setMessage('');
            }}
          />
          <Button
            icon="history"
            title="Pulihkan backup"
            variant={mode === 'restore' ? 'primary' : 'secondary'}
            disabled={busy}
            onPress={() => {
              setMode('restore');
              setPassword('');
              setConfirm('');
              setMessage('');
            }}
          />
        </View>
        {!snapshot && (
          <>
            <Field
              label="Kata sandi backup"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={128}
              editable={!busy}
            />
            {mode === 'backup' && (
              <Field
                label="Ulangi kata sandi backup"
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={128}
                editable={!busy}
              />
            )}
            <Button
              icon={mode === 'backup' ? 'backup' : 'history'}
              title={
                busy
                  ? 'Memproses…'
                  : mode === 'backup'
                    ? 'Simpan backup terenkripsi'
                    : 'Pilih & periksa backup'
              }
              disabled={busy}
              onPress={mode === 'backup' ? backup : read}
            />
          </>
        )}
        {summary && (
          <>
            <Card>
              <Text style={ui.heading}>{summary.storeName}</Text>
              <Text style={ui.muted}>
                Backup: {new Date(summary.createdAt).toLocaleString('id-ID')}
              </Text>
              <Text style={ui.text}>
                {summary.products} produk · {summary.customers} pelanggan
              </Text>
              <Text style={ui.text}>
                {summary.sales} transaksi · {summary.payments} pembayaran
              </Text>
              <Text style={ui.error}>
                Seluruh data aktif akan diganti. Tidak ada penggabungan data.
              </Text>
            </Card>
            {needsSafety && (
              <>
                <Field
                  label="Kata sandi backup pengaman"
                  value={safety}
                  onChangeText={setSafety}
                  secureTextEntry
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={128}
                  editable={!busy}
                />
                <Field
                  label="Ulangi kata sandi backup pengaman"
                  value={safetyConfirm}
                  onChangeText={setSafetyConfirm}
                  secureTextEntry
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={128}
                  editable={!busy}
                />
                <Text style={ui.muted}>
                  Data lama wajib diekspor lebih dahulu dengan kata sandi dan lokasi pilihan Anda.
                  Pembatalan atau kegagalan menyimpan menghentikan restore.
                </Text>
              </>
            )}
            <View style={ui.between}>
              <Text style={[ui.text, ui.fill]}>Saya memahami seluruh data aktif akan diganti</Text>
              <Switch
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.white}
                accessibilityLabel="Setuju mengganti seluruh data"
                value={accepted}
                onValueChange={setAccepted}
                disabled={busy}
              />
            </View>
            <Button
              loading={busy}
              title={busy ? 'Memproses…' : 'Lanjutkan restore'}
              variant="danger"
              disabled={busy || !accepted}
              onPress={restore}
            />
            <Button
              icon="file"
              title="Pilih backup lain"
              variant="secondary"
              disabled={busy}
              onPress={() => {
                setSnapshot(undefined);
                setSafety('');
                setSafetyConfirm('');
                setAccepted(false);
              }}
            />
          </>
        )}
        {!!message && (
          <Text accessibilityLiveRegion="polite" style={ui.notice}>
            {message}
          </Text>
        )}
        {busy && (
          <Text style={ui.muted}>
            Tunggu hingga selesai. Jangan menutup aplikasi saat pemrosesan.
          </Text>
        )}
      </Page>
    </Sheet>
  );
}
