import {Text, View} from 'react-native';
import {colors, ui} from './shared';
import {categoryTone} from '../domain/productGroups';
import {Icon} from './Icon';

export function CategoryHeader({name,count,colored=false}:{name:string;count:number;colored?:boolean}) {
  const tone=colored?categoryTone(name):{backgroundColor:colors.background,borderColor:colors.border,color:colors.ink};
  if(colored)return <View style={[ui.between,{padding:12,backgroundColor:tone.backgroundColor,borderWidth:1,borderColor:colors.border,borderTopLeftRadius:12,borderTopRightRadius:12}]}>
    <View style={[ui.row,ui.fill]}>
      <View style={{padding:6,borderRadius:8,backgroundColor:tone.backgroundColor}}><Icon name="tag" size={16} color={tone.color}/></View>
      <Text accessibilityRole="header" style={[ui.productName,ui.fill]}>{name}</Text>
    </View>
    <Text style={[ui.label,{color:tone.color,backgroundColor:tone.backgroundColor,paddingHorizontal:8,paddingVertical:4,borderRadius:8,fontVariant:['tabular-nums'],flexShrink:0}]}>{count} produk</Text>
  </View>;
  return <View style={[ui.between,{marginTop:10,padding:12,borderRadius:12,borderWidth:1,backgroundColor:tone.backgroundColor,borderColor:tone.borderColor}]}><Text accessibilityRole="header" style={[ui.productName,ui.fill,{color:tone.color}]}>{name}</Text><Text style={[ui.muted,{color:tone.color}]}>{count} produk</Text></View>;
}
