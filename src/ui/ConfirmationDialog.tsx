import {Modal, Pressable, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ui} from './shared';

export function ConfirmationDialog({title,message,summary,confirmLabel,onConfirm,onCancel,destructive=false}:{title:string;message:string;summary?:string;confirmLabel:string;onConfirm:()=>void;onCancel:()=>void;destructive?:boolean}) {
  const accent=destructive?'#D82D45':'#7500ED';
  return <Modal transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
    <SafeAreaView style={{flex:1,justifyContent:'center',alignItems:'center',padding:24}}>
      <Pressable accessibilityRole="button" accessibilityLabel="Batalkan konfirmasi" onPress={onCancel} style={{position:'absolute',top:0,bottom:0,left:0,right:0,backgroundColor:'#20122B66'}}/>
      <View accessibilityViewIsModal style={{width:'100%',maxWidth:360,borderRadius:24,padding:24,backgroundColor:'#FFFFFF',gap:16}}>
        <Text accessibilityRole="header" style={{fontSize:22,lineHeight:28,fontWeight:'700',color:'#20172D'}}>{title}</Text>
        <Text style={{fontSize:14,lineHeight:22,color:'#777080'}}>{message}</Text>
        {!!summary&&<View style={{padding:14,borderRadius:14,backgroundColor:'#F8F4FF'}}><Text style={{fontSize:14,lineHeight:22,fontWeight:'600',color:'#5E457A',fontVariant:['tabular-nums']}}>{summary}</Text></View>}
        <View style={{flexDirection:'row',gap:10,marginTop:4}}>
          <Pressable accessibilityRole="button" onPress={onCancel} style={({pressed})=>[{flex:1,minHeight:48,paddingHorizontal:10,paddingVertical:12,borderRadius:14,borderWidth:1,borderColor:'#E6DDF2',alignItems:'center',justifyContent:'center'},pressed&&ui.pressed]}><Text style={{fontSize:14,fontWeight:'700',color:'#62576F',textAlign:'center'}}>Batal</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={confirmLabel} onPress={onConfirm} style={({pressed})=>[{flex:1,minHeight:48,paddingHorizontal:10,paddingVertical:12,borderRadius:14,backgroundColor:accent,alignItems:'center',justifyContent:'center'},pressed&&ui.pressed]}><Text style={{fontSize:14,fontWeight:'700',color:'#FFFFFF',textAlign:'center'}}>{confirmLabel}</Text></Pressable>
        </View>
      </View>
    </SafeAreaView>
  </Modal>;
}
