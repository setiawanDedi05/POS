import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { rupiah } from '../../../shared/domain/money';
import type { Product } from '../../../shared/domain/types';
import { useTheme } from '../../../shared/ui/ThemeProvider';
import { useProductRowStyles } from './ProductRow.styles';

type ProductRowProps = {
  product: Product;
  selected: boolean;
  onSelect: (product: Product) => void;
};

export const ProductRow = memo(function ProductRow({
  product,
  selected,
  onSelect,
}: ProductRowProps) {
  const { ui } = useTheme();
  const styles = useProductRowStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${product.name}, ${product.code}, ${rupiah(product.price)} per ${product.unit}${product.active ? '' : ', Nonaktif'}`}
      accessibilityHint="Ketuk untuk membuka menu aksi produk."
      onPress={() => onSelect(product)}
      style={({ pressed }) => [styles.row, selected && styles.selected, pressed && ui.pressed]}
    >
      <Text numberOfLines={2} style={styles.name}>
        {product.name}
      </Text>
      <View style={styles.details}>
        <Text numberOfLines={1} style={[styles.code, selected && styles.selectedSecondary]}>
          {product.code}
        </Text>
        <Text style={styles.price}>
          {rupiah(product.price)}
          <Text style={[styles.unit, selected && styles.selectedSecondary]}> / {product.unit}</Text>
        </Text>
      </View>
      {!product.active && <Text style={styles.inactive}>Nonaktif</Text>}
    </Pressable>
  );
});
