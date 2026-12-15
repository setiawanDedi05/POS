import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import Device from './src/adapters/PosDevice';
import { database } from './src/data/database';
import type { Store } from './src/data/store';
import {PosApp} from './src/ui/PosApp';
import {Button, Field} from './src/ui/shared';
import {Icon} from './src/ui/Icon';
import {clay, colors} from './src/ui/theme';

export function Home() {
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
    Promise.resolve().then(() => Device.hasPin()).then(exists => { if (live) { setStore(database()); setHasPin(exists); } }).catch(() => { if (live) setError('Data aplikasi belum dapat dibuka. Tutup lalu buka kembali aplikasi.'); });
    return () => { live = false; };
  }, []);
  async function enter() {
    if (busy || !store) return;
    setBusy(true);
    try {
      if (!/^\d{6}$/.test(pin)) throw new Error('PIN harus 6 angka.');
      if (!hasPin) {
        if (!name.trim()) throw new Error('Isi nama toko.');
        if (pin !== confirm) throw new Error('Konfirmasi PIN tidak sama.');
        store.setSetting('storeName', name.trim());
        await Device.setPin(pin);
        setHasPin(true);
      } else if (!await Device.verifyPin(pin)) throw new Error('PIN salah.');
      setPin(''); setConfirm(''); setUnlocked(true);
    } catch (e) { Alert.alert('Belum berhasil', (e as Error).message); }
    finally { setBusy(false); }
  }
  if (error) return <View style={s.center}><Text style={s.title}>Data belum tersedia</Text><Text style={s.body}>{error}</Text></View>;
  if (!store || hasPin === undefined) return <View style={s.center}><ActivityIndicator color={colors.primary} accessibilityLabel="Membuka aplikasi" /></View>;
  if (unlocked) return <PosApp store={store} onLock={()=>setUnlocked(false)} />;
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
    <View style={s.brand}><Icon name="store" size={32} color={colors.primary}/></View>
    {hasPin&&<Text style={s.storeName}>{store.setting('storeName')||'Toko saya'}</Text>}
    <Text style={s.title}>{hasPin?'Selamat datang kembali':'Siapkan toko Anda'}</Text>
    <Text style={s.body}>{hasPin?'Masukkan PIN untuk membuka toko.':'Buat PIN 6 angka. Simpan baik-baik; tidak tersedia fitur lupa PIN.'}</Text>
    <View style={s.card}>
      {!hasPin&&<Field label="Nama toko" icon="store" value={name} onChangeText={setName} maxLength={160} placeholder="Nama toko"/>}
      <Field label={hasPin?'PIN':'Buat PIN'} accessibilityLabel="PIN" icon="lock" value={pin} onChangeText={setPin} maxLength={6} keyboardType="number-pad" secureTextEntry placeholder="6 angka" autoComplete="off"/>
      {!hasPin&&<Field label="Ulangi PIN" accessibilityLabel="Konfirmasi PIN" icon="lock" value={confirm} onChangeText={setConfirm} maxLength={6} keyboardType="number-pad" secureTextEntry placeholder="Ulangi 6 angka" autoComplete="off"/>}
      <Button icon="arrow" title={busy?'Memproses…':hasPin?'Buka toko':'Simpan dan mulai'} disabled={busy} onPress={enter}/>
    </View>
    <View style={{flexDirection:'row',justifyContent:'center',alignItems:'center',gap:7,marginTop:8}}><Icon name="shield" size={15} color={colors.muted}/><Text style={{fontSize:12,color:colors.muted}}>Data tersimpan di perangkat Anda</Text></View>
  </ScrollView>;
}
export default function App() {
  return <SafeAreaProvider><StatusBar barStyle="dark-content" /><SafeAreaView style={s.safe}><Home /></SafeAreaView></SafeAreaProvider>;
}
export const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.background},page:{flexGrow:1,justifyContent:'center',padding:20,paddingBottom:36,gap:15},center:{flex:1,justifyContent:'center',padding:24,gap:12,backgroundColor:colors.background},
  brand:{width:56,height:56,borderRadius:12,backgroundColor:colors.lavender,alignItems:'center',justifyContent:'center'},
  storeName:{fontSize:18,fontWeight:'700',color:colors.ink},title:{fontSize:28,lineHeight:34,fontWeight:'800',letterSpacing:-0.6,color:colors.ink},body:{fontSize:14,lineHeight:22,color:colors.muted},
  card:{...clay,padding:16,borderRadius:14,backgroundColor:colors.paper,gap:20},
});
