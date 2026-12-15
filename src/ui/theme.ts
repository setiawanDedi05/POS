import type {ViewStyle} from 'react-native';
export const colors={
  primary:'#17624F',primaryInk:'#124B3D',ink:'#242B28',muted:'#626B65',border:'#D6DCD6',
  background:'#F5F5F0',paper:'#FFFFFF',lavender:'#E6EFE9',mint:'#E4F2E9',mintInk:'#23623E',
  peach:'#FFF0D6',peachInk:'#805015',red:'#A52D39',pink:'#FCE8EA',white:'#FFFFFF',
};
// Shared surface tokens retain existing callers without decorative elevation.
export const clay:ViewStyle={borderWidth:1,borderColor:colors.border,borderRadius:14};
export const recessed:ViewStyle={borderWidth:1,borderColor:colors.border,borderRadius:10,backgroundColor:colors.paper};
