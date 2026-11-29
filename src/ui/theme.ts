import type {ViewStyle} from 'react-native';
export const colors={
  primary:'#7052AA',primaryInk:'#54377F',ink:'#352C46',muted:'#746B80',border:'#E2D8EB',
  background:'#F2EDF6',paper:'#FCF9FF',lavender:'#E9DDF7',mint:'#DDF0E7',mintInk:'#2C6A55',
  peach:'#FBE6D8',peachInk:'#865433',red:'#A43D59',pink:'#F9E1E8',white:'#FFFFFF',
};
// Android 10+ renders inset shadows; elevation retains depth on older supported devices.
export const clay:ViewStyle={
  borderWidth:2,borderColor:'#FFFFFF',borderRadius:26,
  elevation:2,
  boxShadow:[
    {offsetX:3,offsetY:6,blurRadius:12,color:'#64517B20'},
    {offsetX:-3,offsetY:-3,blurRadius:8,color:'#FFFFFFB3'},
    {offsetX:0,offsetY:2,blurRadius:3,color:'#FFFFFFD9',inset:true},
    {offsetX:0,offsetY:-3,blurRadius:5,color:'#79658D12',inset:true},
  ],
};
export const recessed:ViewStyle={
  borderWidth:1.5,borderColor:'#FFFFFF',borderRadius:18,backgroundColor:'#EEE7F4',
  boxShadow:[{offsetX:2,offsetY:3,blurRadius:5,color:'#75618C18',inset:true},{offsetX:-2,offsetY:-2,blurRadius:4,color:'#FFFFFFCC',inset:true}],
};
