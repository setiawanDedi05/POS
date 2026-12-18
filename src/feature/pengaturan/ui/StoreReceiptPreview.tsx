import { Text, View } from 'react-native';
import { useTheme } from '../../../shared/ui/ThemeProvider';

type StoreReceiptPreviewProps = { name: string; address: string; phone: string; footer: string };

export function StoreReceiptPreview({ name, address, phone, footer }: StoreReceiptPreviewProps) {
  const { colors } = useTheme();

  return (
    <View
      style={{
        padding: 16,
        gap: 6,
        borderRadius: 14,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: colors.border,
        backgroundColor: colors.paper,
      }}
    >
      <Text
        style={{
          fontFamily: 'monospace',
          fontSize: 15,
          lineHeight: 21,
          fontWeight: '700',
          textAlign: 'center',
          color: colors.ink,
        }}
      >
        {name.trim() || 'Nama toko'}
      </Text>
      {!!address.trim() && (
        <Text
          style={{
            fontFamily: 'monospace',
            fontSize: 12,
            lineHeight: 18,
            textAlign: 'center',
            color: colors.muted,
          }}
        >
          {address.trim()}
        </Text>
      )}
      {!!phone.trim() && (
        <Text
          style={{
            fontFamily: 'monospace',
            fontSize: 12,
            lineHeight: 18,
            textAlign: 'center',
            color: colors.muted,
          }}
        >
          {phone.trim()}
        </Text>
      )}
      <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
      <Text
        style={{
          fontFamily: 'monospace',
          fontSize: 12,
          lineHeight: 18,
          textAlign: 'center',
          color: colors.muted,
        }}
      >
        {footer.trim() || 'Pesan akhir struk ditampilkan di sini'}
      </Text>
    </View>
  );
}
