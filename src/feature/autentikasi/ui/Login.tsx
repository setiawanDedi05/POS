import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { PosApp } from '../../../app/PosApp';
import Device from '../../../shared/adapters/PosDevice';
import { database } from '../../../shared/data/database';
import type { Store } from '../../../shared/data/store';
import { AppAlert as Alert } from '../../../shared/ui/AppAlert';
import { Icon } from '../../../shared/ui/Icon';
import { ShopIllustration } from '../../../shared/ui/ShopIllustration';
import { colors } from '../../../shared/ui/theme';

type LoginFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  pin?: boolean;
  disabled?: boolean;
};

function LoginField({
  label,
  value,
  onChangeText,
  placeholder,
  pin = false,
  disabled = false,
}: LoginFieldProps) {
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <View style={[s.input, focused && s.inputFocused, disabled && { opacity: 0.5 }]}>
        <Icon
          name={pin ? 'lock' : 'store'}
          size={21}
          color={focused ? colors.primary : colors.muted}
        />
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          editable={!disabled}
          maxLength={pin ? 6 : 160}
          keyboardType={pin ? 'number-pad' : 'default'}
          secureTextEntry={pin && !visible}
          autoComplete="off"
          autoCorrect={false}
          selectionColor={colors.primary}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={s.textInput}
        />
        {pin && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={() => setVisible(!visible)}
            hitSlop={4}
            style={s.visibility}
          >
            <Icon name={visible ? 'eyeOff' : 'eye'} size={21} color={colors.muted} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

export function Login() {
  const [store, setStore] = useState<Store>();
  const [hasPin, setHasPin] = useState<boolean>();
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    Promise.resolve()
      .then(() => Device.hasPin())
      .then((exists) => {
        if (live) {
          setStore(database());
          setHasPin(exists);
        }
      })
      .catch(() => {
        if (live) {
          setError('Data aplikasi belum dapat dibuka. Tutup lalu buka kembali aplikasi.');
        }
      });
    return () => {
      live = false;
    };
  }, []);
  async function enter() {
    if (busy || !store) {
      return;
    }
    setBusy(true);
    try {
      if (!/^\d{6}$/.test(pin)) {
        throw new Error('PIN harus 6 angka.');
      }
      if (!hasPin) {
        if (!name.trim()) {
          throw new Error('Isi nama toko.');
        }
        if (pin !== confirm) {
          throw new Error('Konfirmasi PIN tidak sama.');
        }
        store.setSetting('storeName', name.trim());
        await Device.setPin(pin);
        setHasPin(true);
      } else if (!(await Device.verifyPin(pin))) {
        throw new Error('PIN salah.');
      }
      setPin('');
      setConfirm('');
      setUnlocked(true);
    } catch (e) {
      Alert.alert('Belum berhasil', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (error) {
    return (
      <View style={s.center}>
        <Text style={s.title}>Data belum tersedia</Text>
        <Text style={s.body}>{error}</Text>
      </View>
    );
  }
  if (!store || hasPin === undefined) {
    return (
      <View style={s.center}>
        <ActivityIndicator color={colors.primary} accessibilityLabel="Membuka aplikasi" />
      </View>
    );
  }
  if (unlocked) {
    return <PosApp store={store} onLock={() => setUnlocked(false)} />;
  }
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
        <View pointerEvents="none" accessible={false} style={s.illustration}>
          <ShopIllustration size={290} />
        </View>
        <View style={s.intro}>
          <View style={s.brand}>
            <Icon name="store" size={31} color={colors.primary} />
          </View>
          <Text accessibilityRole="header" style={s.title}>
            {hasPin ? 'Buka Toko' : 'Buat Toko'}
          </Text>
          <Text style={s.body}>
            {hasPin
              ? `Selamat datang kembali di ${store.setting('storeName') || 'toko Anda'}. Masukkan PIN untuk mulai.`
              : 'Silakan isi data toko Anda.'}
          </Text>
        </View>
        <View style={s.card}>
          {!hasPin && (
            <LoginField
              label="Nama Toko"
              value={name}
              onChangeText={setName}
              placeholder="Masukkan nama toko"
              disabled={busy}
            />
          )}
          <LoginField
            label="PIN"
            value={pin}
            onChangeText={setPin}
            placeholder="Masukkan PIN 6 angka"
            pin
            disabled={busy}
          />
          {!hasPin && (
            <LoginField
              label="Ulangi PIN"
              value={confirm}
              onChangeText={setConfirm}
              placeholder="Ulangi PIN 6 angka"
              pin
              disabled={busy}
            />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: busy, busy }}
            disabled={busy}
            onPress={enter}
            style={({ pressed }) => [
              s.submit,
              pressed && { opacity: 0.8 },
              busy && { opacity: 0.5 },
            ]}
          >
            {busy ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Icon name="arrow" size={22} color={colors.white} />
            )}
            <Text style={s.submitText}>
              {busy ? 'Memproses…' : hasPin ? 'Buka toko' : 'Simpan dan mulai'}
            </Text>
          </Pressable>
        </View>
        <View style={s.footer}>
          <Icon name="shield" size={18} color={colors.muted} />
          <Text style={s.footerText}>Data tersimpan di perangkat Anda</Text>
        </View>
        {!hasPin && (
          <Text style={s.hint}>Simpan PIN baik-baik. Tidak tersedia fitur lupa PIN.</Text>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
export const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  page: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    paddingTop: 56,
    paddingBottom: 36,
    gap: 24,
    overflow: 'hidden',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 12,
    backgroundColor: colors.background,
  },
  illustration: {
    position: 'absolute',
    top: 0,
    right: -84,
    opacity: 0.1,
    transform: [{ rotate: '-8deg' }],
  },
  intro: { gap: 14 },
  brand: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: colors.ink,
  },
  body: { fontSize: 16, lineHeight: 24, color: colors.muted },
  card: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.paper,
    gap: 18,
  },
  field: { gap: 9 },
  label: { fontSize: 14, fontWeight: '700', color: colors.ink },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    paddingLeft: 13,
    paddingRight: 4,
    backgroundColor: colors.background,
    minHeight: 48,
  },
  inputFocused: { borderColor: colors.primary },
  textInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.ink,
  },
  visibility: { minWidth: 40, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  submit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    minHeight: 50,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.primary,
    marginTop: 6,
  },
  submitText: { fontSize: 16, fontWeight: '700', color: colors.white },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  footerText: { fontSize: 12, color: colors.muted, flexShrink: 1 },
  hint: { fontSize: 11, lineHeight: 17, textAlign: 'center', color: colors.muted, marginTop: -12 },
});
