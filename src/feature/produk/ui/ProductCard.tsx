import { memo } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { rupiah } from '../../../shared/domain/money';
import type { Product } from '../../../shared/domain/types';
import { useTheme } from '../../../shared/ui/ThemeProvider';

type ProductCardProps = {
  product: Product;
  index: number;
  photo: string;
  width: number;
  selected: boolean;
  onSelect: (product: Product) => void;
};
export const ProductCard = memo(function ProductCard({
  product,
  index,
  photo,
  width,
  selected,
  onSelect,
}: ProductCardProps) {
  const { colors, ui } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${rupiah(product.price)} per ${product.unit}${product.active ? '' : ', Nonaktif'}`}
      accessibilityHint="Ketuk untuk membuka menu aksi produk."
      onPress={() => onSelect(product)}
      style={({ pressed }) => [
        {
          width: width,
          padding: 7,
          height: 155,
          borderWidth: 1.5,
          borderRadius: 16,
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: '#FFFFFF',
        },
        pressed && ui.pressed,
      ]}
    >
      {photo ? (
        <Image
          source={{ uri: photo }}
          accessibilityLabel={`Foto ${product.name}`}
          resizeMode="contain"
          style={{
            width: 76,
            maxWidth: '100%',
            height: 78,
            borderRadius: 5,
            alignSelf: 'center',
          }}
        />
      ) : (
        <View
          style={{
            width: 76,
            maxWidth: '100%',
            height: 78,
            borderRadius: 3,
            padding: 5,
            alignSelf: 'center',
            justifyContent: 'center',
            backgroundColor: [
              '#F6D747',
              '#EFA732',
              '#F3BD51',
              '#AF87EF',
              '#DF443F',
              '#8D4931',
              '#8BC650',
              '#DC9141',
              '#E3B444',
            ][index % 9],
          }}
        >
          <Text
            numberOfLines={2}
            style={{
              fontSize: 10,
              lineHeight: 13,
              fontWeight: '700',
              color: '#FFFFFF',
              includeFontPadding: false,
            }}
          >
            {product.name.split(/\s+/)[0]}
          </Text>
        </View>
      )}
      <Text
        numberOfLines={2}
        style={{
          fontSize: 12,
          lineHeight: 15,
          fontWeight: '700',
          color: '#201C2B',
          includeFontPadding: false,
          marginTop: 8,
          height: 30,
        }}
      >
        {product.name}
        {product.active ? '' : ' · Nonaktif'}
      </Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.65}
        style={{
          fontSize: 14,
          lineHeight: 18,
          fontWeight: '700',
          color: '#FF1530',
          includeFontPadding: false,
          marginTop: 4,
          fontVariant: ['tabular-nums'],
        }}
      >
        {rupiah(product.price).replace(/^Rp\s+/, 'Rp')}
      </Text>
    </Pressable>
  );
});
