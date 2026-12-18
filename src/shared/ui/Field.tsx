import { useState } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { Icon, type IconName } from './Icon';
import { useTheme } from './ThemeProvider';

export function Field({
  label,
  icon,
  ...props
}: TextInputProps & { label: string; icon?: IconName }) {
  const { ui, colors } = useTheme();

  const [focused, setFocused] = useState(false);
  const glyph = icon ?? (label.startsWith('Cari') ? 'search' : undefined);
  return (
    <View style={{ gap: 8 }}>
      <Text style={ui.label}>{label}</Text>
      <View
        style={[
          ui.input,
          ui.row,
          focused && ui.inputFocus,
          props.editable === false && { opacity: 0.6 },
        ]}
      >
        {glyph && <Icon name={glyph} size={19} color={focused ? colors.primary : colors.muted} />}
        <TextInput
          underlineColorAndroid="transparent"
          selectionColor={colors.primary}
          accessibilityLabel={label}
          maxLength={160}
          placeholderTextColor={colors.muted}
          {...props}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={[
            {
              flex: 1,
              minWidth: 0,
              minHeight: 50,
              paddingVertical: 12,
              color: colors.ink,
              fontSize: 16,
            },
            props.multiline && { minHeight: 78, textAlignVertical: 'top' },
            props.style,
          ]}
        />
      </View>
    </View>
  );
}
