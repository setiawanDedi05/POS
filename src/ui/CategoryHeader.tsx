import {Text, View} from 'react-native';
import {categoryTone} from '../domain/productGroups';
import {ui} from './shared';

export function CategoryHeader({name,count}:{name:string;count:number}) {
  const tone=categoryTone(name);
  return <View style={[ui.between,{marginTop:10,padding:12,borderRadius:12,borderLeftWidth:4,backgroundColor:tone.backgroundColor,borderColor:tone.borderColor}]}><Text accessibilityRole="header" style={[ui.productName,ui.fill,{color:tone.color}]}>{name}</Text><Text style={[ui.muted,{color:tone.color}]}>{count} produk</Text></View>;
}
