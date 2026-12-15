import Svg, {Path} from 'react-native-svg';
import {colors} from './theme';
const paths={
  home:'m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  cart:'M3 3h2l2.4 12h11.8L22 7H6 M10 20h.01 M18 20h.01',
  package:'m12 3 9 5v9l-9 5-9-5V8z M3 8l9 5 9-5 M12 13v9 M7.5 5.5l9 5',
  users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
  history:'M3 11a9 9 0 1 1 2.7 7 M3 4v7h7 M12 7v5l3 2',
  chart:'M4 3v17h17 M8 15v-4 M13 15V7 M18 15v-7',
  settings:'m9 3-1 3-3 1-2 3 2 2-1 3 2 3 3-1 3 2 3-2 3 1 2-3-1-3 2-2-2-3-3-1-1-3z M15.5 11.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
  lock:'M6 10h12a2 2 0 0 1 2 2v8H4v-8a2 2 0 0 1 2-2 M8 10V7a4 4 0 0 1 8 0v3 M12 15v2',
  chevron:'m6 9 6 6 6-6',
  plus:'M12 5v14 M5 12h14',minus:'M5 12h14',close:'m6 6 12 12 M6 18 18 6',
  arrow:'M4 12h16 m-6-6 6 6-6 6',back:'M20 12H4 m6-6-6 6 6 6',
  backup:'M7 18H6a4 4 0 0 1-.7-7.94A7 7 0 0 1 19 8a5 5 0 0 1 0 10h-2 M12 21V11 m-4 4 4-4 4 4',
  qr:'M3 3h6v6H3z M15 3h6v6h-6z M3 15h6v6H3z M15 13v3h-3 M21 13v4h-4v4 M21 21h.01 M13 20h.01 M6 6h.01 M18 6h.01 M6 18h.01',
  scan:'M8 3H3v5 M16 3h5v5 M3 16v5h5 M21 16v5h-5 M7 8v8 M10 8v8 M14 8v8 M17 8v8',
  search:'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14 m5-2 5 5',
  receipt:'M5 3h14v18l-3-2-4 2-4-2-3 2z M9 7h6 M9 11h6 M9 15h3',
  wallet:'M20 8V5H5a2 2 0 0 1 0-4h13v4 M3 3v16a2 2 0 0 0 2 2h15V8H5 M20 11h-5v6h5 M16.5 14h.01',
  card:'M3 5h18v14H3z M3 9h18 M7 15h3',
  trash:'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
  check:'m5 12 4 4L19 6',
  store:'M3 10V7l2-4h14l2 4v3 M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0 M4 13v8h16v-8 M9 21v-6h6v6 M9 3v7 M15 3v7',
  download:'M12 3v12 m-5-5 5 5 5-5 M4 16v5h16v-5',
  upload:'M12 16V4 m-5 5 5-5 5 5 M4 16v5h16v-5',
  printer:'M6 8V3h12v5 M6 17H3V9h18v8h-3 M6 13h12v8H6z M17 10h.01',
  share:'M12 16V3 m-4 4 4-4 4 4 M6 10H3v11h18V10h-3',
  edit:'m15 4 5 5 M4 20l5-1L21 7l-5-5L4 14z',
  tag:'M3 3h7l11 11-7 7L3 10z M7 7h.01',
  calendar:'M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M7 14h2 M13 14h2 M7 17h2',
  file:'M6 3h8l5 5v13H6z M14 3v6h5 M9 13h7 M9 17h5',
  phone:'m7 3 3 5-3 2a14 14 0 0 0 7 7l2-3 5 3-1 4C10 22 2 14 3 4z',
  shield:'m12 3 9 4v5c0 5-9 10-9 10S3 17 3 12V7z m-4 9 3 3 5-6',
  mic:'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3 M19 10v2a7 7 0 0 1-14 0v-2 M12 19v3 M8 22h8',
} as const;
export type IconName=keyof typeof paths;
export function Icon({name,size=22,color=colors.primary}:{name:IconName;size?:number;color?:string}) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" accessible={false} focusable={false} pointerEvents="none"><Path d={paths[name]}/></Svg>;
}
