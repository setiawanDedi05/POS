import {useState} from 'react';
import {FlatList, View} from 'react-native';
import {Button, Empty, Field, IconButton, Sheet, ui} from './shared';
export function OptionField({label,value,onChange,options}:{label:string;value:string;onChange:(value:string)=>void;options:readonly {name:string}[]}) {
  const [open,setOpen]=useState(false),[search,setSearch]=useState('');
  const filtered=options.filter(option=>option.name.toLocaleLowerCase('id-ID').includes(search.toLocaleLowerCase('id-ID')));
  return <View style={{gap:8}}><View style={ui.row}><View style={ui.fill}><Field icon={label==='Satuan'?'package':'tag'} label={label} value={value} onChangeText={onChange}/></View><View style={{paddingTop:23}}><IconButton icon="chevron" label={`Pilih ${label.toLocaleLowerCase('id-ID')}`} onPress={()=>{setSearch('');setOpen(true);}}/></View></View>
    {open && <Sheet title={`Pilih ${label.toLocaleLowerCase('id-ID')}`} onClose={()=>setOpen(false)}><FlatList data={filtered} keyExtractor={item=>item.name} keyboardShouldPersistTaps="handled" contentContainerStyle={ui.page} ListHeaderComponent={<Field label={`Cari ${label.toLocaleLowerCase('id-ID')}`} value={search} onChangeText={setSearch} placeholder="Cari pilihan" />} ListEmptyComponent={<Empty icon="search" title="Pilihan tidak ditemukan" body="Tutup daftar lalu ketik pilihan sendiri pada form." />} renderItem={({item})=><Button title={item.name} variant={item.name===value ? 'primary' : 'secondary'} onPress={()=>{onChange(item.name);setOpen(false);}} />} /></Sheet>}
  </View>;
}
