import { useMemo, useState } from 'react';
import { PixelRatio, ScrollView, Text, View } from 'react-native';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import { barcodeBits } from '../domain/barcode';
type BarcodeProps = { value: string };

export function Barcode({ value }: BarcodeProps) {
  const { ui } = useTheme();

  const [width, setWidth] = useState(280);
  const result = useMemo(() => {
    try {
      return { bits: barcodeBits(value), error: '' };
    } catch (e) {
      return { bits: '', error: (e as Error).message };
    }
  }, [value]);
  const unit =
    Math.max(2, Math.floor((width * PixelRatio.get()) / (result.bits.length + 20))) /
    PixelRatio.get();
  const runs = result.bits.match(/1+|0+/g) ?? [];
  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ alignSelf: 'stretch' }}
    >
      {result.error ? (
        <Text style={ui.muted}>{result.error}</Text>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
        >
          <View
            accessible
            accessibilityLabel={`Barcode CODE128 ${value}`}
            style={{ backgroundColor: '#fff', paddingHorizontal: unit * 10, paddingVertical: 10 }}
          >
            <View style={{ flexDirection: 'row', height: 64 }}>
              {runs.map((run, i) => (
                <View
                  key={i}
                  style={{
                    width: run.length * unit,
                    height: 64,
                    backgroundColor: run[0] === '1' ? '#000' : '#fff',
                  }}
                />
              ))}
            </View>
            <Text
              style={{
                fontFamily: 'monospace',
                fontSize: 13,
                color: '#000',
                textAlign: 'center',
                marginTop: 8,
              }}
            >
              {value}
            </Text>
          </View>
        </ScrollView>
      )}
    </View>
  );
}
