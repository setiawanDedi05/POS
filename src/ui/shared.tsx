import {useState, type PropsWithChildren} from 'react';
import {Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, type TextInputProps, type StyleProp, type ViewStyle, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {currencyInputText, currencyInputValue, nominal, rupiah} from '../domain/money';
import {Icon, type IconName} from './Icon';
import {clay, colors, recessed} from './theme';
export {colors} from './theme';
export const ui=StyleSheet.create({
  fill:{flex:1},page:{padding:20,paddingBottom:28,gap:18},card:{...clay,backgroundColor:colors.paper,padding:18,gap:12},
  compactList:{gap:8},compactCard:{padding:12,gap:5,borderRadius:18},productName:{fontSize:15,lineHeight:20,fontWeight:'700',color:colors.ink},productPrice:{fontSize:15,lineHeight:20,fontWeight:'800',color:colors.primary,fontVariant:['tabular-nums']},
  row:{flexDirection:'row',alignItems:'center',gap:10},between:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:12},wrap:{flexDirection:'row',flexWrap:'wrap',gap:10},
  title:{fontSize:27,fontWeight:'800',letterSpacing:-0.8,color:colors.ink},heading:{fontSize:18,fontWeight:'700',letterSpacing:-0.3,color:colors.ink},text:{fontSize:15,lineHeight:23,color:colors.ink},muted:{fontSize:13,lineHeight:20,color:colors.muted},price:{fontSize:18,fontWeight:'800',color:colors.primary,fontVariant:['tabular-nums']},
  label:{fontSize:12,fontWeight:'700',letterSpacing:0.2,color:colors.muted},input:{...recessed,minHeight:52,paddingHorizontal:15,color:colors.ink,fontSize:16},inputFocus:{borderColor:'#B49BD5',backgroundColor:'#F8F3FD'},
  button:{...clay,backgroundColor:colors.primary,borderColor:'#9276BF',borderRadius:18,minHeight:50,minWidth:48,paddingHorizontal:16,paddingVertical:13,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,flexShrink:1,boxShadow:[{offsetX:0,offsetY:4,blurRadius:8,color:'#7052AA30'},{offsetX:0,offsetY:2,blurRadius:2,color:'#FFFFFF33',inset:true},{offsetX:0,offsetY:-3,blurRadius:4,color:'#36214A24',inset:true}]},
  buttonText:{color:'#fff',fontWeight:'700',fontSize:14,flexShrink:1,textAlign:'center'},secondary:{backgroundColor:colors.lavender,borderColor:'#F9F3FF',boxShadow:clay.boxShadow},secondaryText:{color:colors.primaryInk},danger:{backgroundColor:colors.pink,borderColor:'#FFF3F6',boxShadow:clay.boxShadow},dangerText:{color:colors.red},disabled:{opacity:0.4},pressed:{transform:[{translateY:2},{scale:0.98}],elevation:0},
  chip:{...clay,borderRadius:16,minHeight:44,paddingHorizontal:14,paddingVertical:10,flexDirection:'row',alignItems:'center',gap:7,backgroundColor:colors.paper},chipActive:{borderColor:'#D6C1EB',backgroundColor:colors.lavender},
  sheetHeader:{paddingHorizontal:20,paddingVertical:12,backgroundColor:colors.background,flexDirection:'row',alignItems:'center',gap:14},notice:{padding:15,borderRadius:18,backgroundColor:colors.mint,color:colors.mintInk},error:{color:colors.red,fontSize:13,lineHeight:21},separator:{height:1,backgroundColor:colors.border},
});
export function Button({title,onPress,disabled=false,variant='primary',testID,label,icon,fitLabel=false}:{title:string;onPress:()=>void;disabled?:boolean;variant?:'primary'|'secondary'|'danger';testID?:string;label?:string;icon?:IconName;fitLabel?:boolean}) {
  const ink=variant==='primary'?'#fff':variant==='danger'?colors.red:colors.primaryInk;
  return <Pressable testID={testID} accessibilityLabel={label??title} accessibilityRole="button" accessibilityState={{disabled}} onPress={onPress} disabled={disabled} style={({pressed})=>[ui.button,variant==='secondary'&&ui.secondary,variant==='danger'&&ui.danger,pressed&&!disabled&&ui.pressed,disabled&&ui.disabled]}>{icon&&<Icon name={icon} size={19} color={ink}/>}<Text numberOfLines={fitLabel?1:undefined} adjustsFontSizeToFit={fitLabel} minimumFontScale={0.8} style={[ui.buttonText,{color:ink}]}>{title}</Text></Pressable>;
}
export function IconButton({icon,label,onPress,disabled=false}:{icon:IconName;label:string;onPress:()=>void;disabled?:boolean}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[{...clay,width:48,height:48,borderRadius:17,alignItems:'center',justifyContent:'center',backgroundColor:colors.paper},pressed&&ui.pressed,disabled&&ui.disabled]}><Icon name={icon}/></Pressable>;
}
export function IconTile({icon,tone='lavender',size=48}:{icon:IconName;tone?:'lavender'|'mint'|'peach';size?:number}) {
  return <View style={{...clay,width:size,height:size,borderRadius:size*0.33,alignItems:'center',justifyContent:'center',backgroundColor:colors[tone]}}><Icon name={icon} size={size*0.48} color={tone==='mint'?colors.mintInk:tone==='peach'?colors.peachInk:colors.primary}/></View>;
}
export function Field({label,icon,...props}:TextInputProps & {label:string;icon?:IconName}) {
  const [focused,setFocused]=useState(false),glyph=icon??(label.startsWith('Cari')?'search':undefined);
  return <View style={{gap:8}}><Text style={ui.label}>{label}</Text><View style={[ui.input,ui.row,focused&&ui.inputFocus,props.editable===false&&{opacity:0.6}]}>{glyph&&<Icon name={glyph} size={19} color={focused?colors.primary:colors.muted}/>}<TextInput underlineColorAndroid="transparent" selectionColor="#B79AD6" accessibilityLabel={label} maxLength={160} placeholderTextColor="#A59AAE" {...props} onFocus={event=>{setFocused(true);props.onFocus?.(event);}} onBlur={event=>{setFocused(false);props.onBlur?.(event);}} style={[{flex:1,minWidth:0,minHeight:50,paddingVertical:12,color:colors.ink,fontSize:16},props.multiline&&{minHeight:78,textAlignVertical:'top'},props.style]}/></View></View>;
}
export function CurrencyField({label,value,onChangeText,editable=true,placeholder='0',allowZero=false}:{label:string;value:string;onChangeText:(value:string)=>void;editable?:boolean;placeholder?:string;allowZero?:boolean}) {
  const [focused,setFocused]=useState(false);let error='';
  if(value){try{nominal(value,allowZero);}catch(e){error=/^\d+$/.test(value)?(e as Error).message:'Masukkan Rupiah bulat. Titik hanya untuk pemisah ribuan; desimal dan angka negatif tidak diterima.';}}
  return <View style={{gap:8}}><Text style={ui.label}>{label}</Text><View style={[ui.row,ui.input,focused&&ui.inputFocus,!editable&&{opacity:0.6}]}><Text style={{color:colors.primary,fontWeight:'800',fontSize:16}}>Rp</Text><View style={{height:22,width:1,backgroundColor:'#D8CBE4'}}/><TextInput underlineColorAndroid="transparent" selectionColor="#B79AD6" accessibilityLabel={label} value={currencyInputText(value)} onChangeText={text=>onChangeText(currencyInputValue(text,value))} editable={editable} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} keyboardType="number-pad" selectTextOnFocus maxLength={32} placeholder={placeholder} placeholderTextColor="#A59AAE" style={[ui.fill,{minWidth:0,fontSize:20,fontWeight:'700',fontVariant:['tabular-nums'],color:colors.ink,minHeight:54,paddingVertical:10}]}/></View>{!!error&&<Text style={ui.error}>{error}</Text>}</View>;
}
export function Chip({title,active,onPress,icon}:{title:string;active:boolean;onPress:()=>void;icon?:IconName}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{selected:active}} onPress={onPress} style={({pressed})=>[ui.chip,active&&ui.chipActive,pressed&&ui.pressed]}>{icon&&<Icon name={icon} size={17} color={active?colors.primary:colors.muted}/>}<Text style={[ui.muted,active&&{color:colors.primaryInk,fontWeight:'700'}]}>{title}</Text></Pressable>;
}
export function Card({children,tone='paper',style}:PropsWithChildren<{tone?:'paper'|'lavender'|'mint'|'peach';style?:StyleProp<ViewStyle>}>) {return <View style={[ui.card,{backgroundColor:colors[tone]},style]}>{children}</View>;}
export function StatusBadge({label,tone}:{label:string;tone:'mint'|'peach'|'pink'}) {return <View style={{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:6,backgroundColor:colors[tone],borderRadius:12,paddingHorizontal:10,paddingVertical:6}}><View style={{width:5,height:5,borderRadius:3,backgroundColor:tone==='mint'?colors.mintInk:tone==='peach'?colors.peachInk:colors.red}}/><Text style={{fontSize:12,fontWeight:'700',color:tone==='mint'?colors.mintInk:tone==='peach'?colors.peachInk:colors.red}}>{label}</Text></View>;}
export function MoneyLine({label,value,strong=false}:{label:string;value:number;strong?:boolean}) {return <View style={ui.between}><Text style={[strong?ui.heading:ui.muted,ui.fill,{flexShrink:1}]}>{label}</Text><Text style={[strong?ui.price:ui.text,{fontVariant:['tabular-nums'],flexShrink:1,textAlign:'right'},value<0&&{color:colors.red}]}>{rupiah(value)}</Text></View>;}
export function Empty({title,body,icon='package'}:{title:string;body:string;icon?:IconName}) {return <Card style={{paddingVertical:30,alignItems:'center',gap:16}}><IconTile icon={icon} size={76}/><Text style={[ui.heading,{textAlign:'center'}]}>{title}</Text><Text style={[ui.muted,{textAlign:'center',maxWidth:280}]}>{body}</Text></Card>;}
export function Page({children}:PropsWithChildren) {return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.page}>{children}</ScrollView>;}
export function Sheet({title,onClose,children,busy=false}:{title:string;onClose:()=>void;children:React.ReactNode;busy?:boolean}) {
  return <Modal animationType="slide" onRequestClose={()=>{if(!busy)onClose();}}><SafeAreaView style={[ui.fill,{backgroundColor:colors.background}]}><View style={ui.sheetHeader}><IconButton icon="back" label="Tutup" disabled={busy} onPress={onClose}/><Text accessibilityRole="header" style={[ui.heading,ui.fill]}>{title}</Text></View><KeyboardAvoidingView style={ui.fill} behavior={Platform.OS==='ios'?'padding':undefined}>{children}</KeyboardAvoidingView></SafeAreaView></Modal>;
}
export function showError(error:unknown) {
  const message=error instanceof Error ? error.message : 'Terjadi kesalahan. Coba lagi.';
  if(/UNIQUE constraint failed: products.code/.test(message)) Alert.alert('Kode sudah digunakan','Gunakan kode produk yang berbeda.');
  else if(/UNIQUE constraint failed: products.barcode/.test(message)) Alert.alert('Barcode sudah digunakan','Barcode harus menunjuk satu produk saja.');
  else if(/SQLITE|constraint|database|disk|readonly/i.test(message)) Alert.alert('Data belum tersimpan','Penyimpanan gagal. Periksa ruang perangkat lalu coba lagi; data lama tetap dipertahankan.');
  else Alert.alert('Belum berhasil',message);
}
