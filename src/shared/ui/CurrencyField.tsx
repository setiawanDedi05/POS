import { useState, type ComponentRef, type RefObject } from 'react';
import { Text, TextInput, View } from 'react-native';
import { currencyInputText, currencyInputValue, nominal } from '../domain/money';
import { useTheme } from './ThemeProvider';

type CurrencyFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  editable?: boolean;
  placeholder?: string;
  allowZero?: boolean;
  payment?: boolean;
  inputRef?: RefObject<ComponentRef<typeof TextInput> | null>;
};

export function CurrencyField({
  label,
  value,
  onChangeText,
  editable = true,
  placeholder = '0',
  allowZero = false,
  payment = false,
  inputRef,
}: CurrencyFieldProps) {
  const { ui, colors } = useTheme();

  const [focused, setFocused] = useState(false);
  let error = '';
  if (value) {
    try {
      nominal(value, allowZero);
    } catch (e) {
      error = /^\d+$/.test(value)
        ? (e as Error).message
        : 'Masukkan Rupiah bulat. Titik hanya untuk pemisah ribuan; desimal dan angka negatif tidak diterima.';
    }
  }
  return (
    <View style={{ gap: 8 }}>
      {!payment && <Text style={ui.label}>{label}</Text>}
      <View
        style={[
          ui.row,
          ui.input,
          payment && { borderRadius: 16, backgroundColor: colors.paper, minHeight: 56 },
          focused && ui.inputFocus,
          !editable && { opacity: 0.6 },
        ]}
      >
        <Text
          style={[
            { color: colors.primary, fontWeight: '800', fontSize: 16 },
            payment && {
              fontSize: 20,
              backgroundColor: colors.lavender,
              borderRadius: 10,
              padding: 8,
            },
          ]}
        >
          Rp
        </Text>
        <View style={{ height: 22, width: 1, backgroundColor: colors.border }} />
        <TextInput
          underlineColorAndroid="transparent"
          selectionColor={colors.primary}
          ref={inputRef}
          accessibilityLabel={label}
          value={currencyInputText(value)}
          onChangeText={(text) => onChangeText(currencyInputValue(text, value))}
          editable={editable}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType="number-pad"
          selectTextOnFocus
          maxLength={32}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          style={[
            ui.fill,
            {
              minWidth: 0,
              fontSize: payment ? 26 : 20,
              fontWeight: '700',
              fontVariant: ['tabular-nums'],
              color: colors.ink,
              minHeight: 54,
              paddingVertical: 10,
            },
          ]}
        />
      </View>
      {!!error && <Text style={ui.error}>{error}</Text>}
    </View>
  );
}
