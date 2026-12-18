import { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { Icon } from '../../../shared/ui/Icon';
import { useTheme } from '../../../shared/ui/ThemeProvider';

type ProductDetailPhotoProps = { photo: string; name: string };

export function ProductDetailPhoto({ photo, name }: ProductDetailPhotoProps) {
  const { colors, ui } = useTheme();

  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [photo]);
  return (
    <View style={{ gap: 10 }}>
      <View
        style={{
          height: 220,
          borderRadius: 16,
          backgroundColor: colors.lavender,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        {photo && !failed ? (
          <Image
            source={{ uri: photo }}
            accessibilityLabel={`Foto ${name}`}
            resizeMode="contain"
            onError={() => setFailed(true)}
            style={{ width: '100%', height: '100%' }}
          />
        ) : (
          <View style={{ alignItems: 'center', gap: 12, padding: 20 }}>
            <Icon name="camera" size={40} color={colors.muted} />
            <Text style={ui.muted}>
              {failed
                ? 'Foto gagal dimuat. Silakan pilih ulang foto.'
                : 'Belum ada foto tersimpan untuk produk ini.'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
