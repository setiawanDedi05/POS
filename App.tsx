import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import Device from './src/adapters/PosDevice';
import { database } from './src/data/database';
import type { Store } from './src/data/store';
import {PosApp} from './src/ui/PosApp';
import {Button, Field, IconTile} from './src/ui/shared';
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
    <View style={s.illustration}>
      <View style={s.halo}/><View style={s.brand}><Icon name="store" size={50} color={colors.primary}/></View>
      <View style={{position:'absolute',left:10,top:6,transform:[{rotate:'-12deg'}]}}><IconTile icon="receipt" tone="peach" size={50}/></View>
      <View style={{position:'absolute',right:4,bottom:5,transform:[{rotate:'12deg'}]}}><IconTile icon="wallet" tone="mint" size={48}/></View>
    </View>
    <Text style={s.eyebrow}>TOKO RAPI. JUALAN NYAMAN.</Text>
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
  safe:{flex:1,backgroundColor:colors.background},page:{flexGrow:1,justifyContent:'center',padding:26,paddingBottom:36,gap:15},center:{flex:1,justifyContent:'center',padding:24,gap:12,backgroundColor:colors.background},
  illustration:{alignSelf:'center',width:210,height:154,alignItems:'center',justifyContent:'center',marginTop:12,marginBottom:8},
  halo:{position:'absolute',width:150,height:150,borderRadius:75,backgroundColor:'#E9DDF4'},
  brand:{...clay,width:112,height:112,borderRadius:38,backgroundColor:colors.paper,alignItems:'center',justifyContent:'center',transform:[{rotate:'-5deg'}]},
  eyebrow:{fontSize:10,letterSpacing:1.8,fontWeight:'800',color:colors.primary},title:{fontSize:33,lineHeight:40,fontWeight:'800',letterSpacing:-1.2,color:colors.ink},body:{fontSize:14,lineHeight:22,color:colors.muted},
  card:{...clay,padding:22,borderRadius:28,backgroundColor:colors.paper,gap:20},
});
