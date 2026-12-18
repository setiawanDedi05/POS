import Svg, { Path, Rect } from 'react-native-svg';

type ShopIllustrationProps = { size?: number };

export function ShopIllustration({ size = 84 }: ShopIllustrationProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 112 112" accessible={false}>
      <Rect x="7" y="37" width="98" height="66" rx="8" fill="#BA95FF" />
      <Rect x="18" y="48" width="36" height="31" rx="4" fill="#F7F2FF" />
      <Rect x="65" y="51" width="27" height="52" rx="5" fill="#7425F5" />
      <Path d="M1 35 16 9h80l15 26Z" fill="#A879FF" />
      <Path d="m33 9-6 26h19l5-26ZM67 9v26h18L84 9Z" fill="#7425F5" />
      <Path d="M1 35h110v6a7 7 0 0 1-7 7H8a7 7 0 0 1-7-7Z" fill="#8D49FA" />
    </Svg>
  );
}
