import {Text, View} from 'react-native';
import {colors, ui} from './shared';

export function CategoryHeader({name,count}:{name:string;count:number}) {
  return <View style={[ui.between,{marginTop:10,padding:12,borderRadius:12,borderWidth:1,backgroundColor:colors.background,borderColor:colors.border}]}><Text accessibilityRole="header" style={[ui.productName,ui.fill,{color:colors.ink}]}>{name}</Text><Text style={[ui.muted,{color:colors.ink}]}>{count} produk</Text></View>;
}
