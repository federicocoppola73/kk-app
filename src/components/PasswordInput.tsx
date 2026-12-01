import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type TextStyle } from 'react-native';

type Props = Omit<TextInputProps, 'secureTextEntry' | 'style'> & {
  style?: StyleProp<TextStyle>;
  iconColor?: string;
};

/** Campo password con occhio per mostrare o nascondere il testo (icona disegnata con View, nessuna libreria). */
export default function PasswordInput({ style, iconColor = '#8FB0D6', ...rest }: Props) {
  const [visible, setVisible] = useState(false);
  const flat = StyleSheet.flatten(style) ?? {};
  return (
    <View style={{ justifyContent: 'center' }}>
      <TextInput
        {...rest}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        style={[flat, { paddingRight: 46 }]}
      />
      <Pressable
        onPress={() => setVisible((v) => !v)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={visible ? 'Hide password' : 'Show password'}
        style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 46, alignItems: 'center', justifyContent: 'center' }}
      >
        <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 22, height: 14, borderRadius: 8, borderWidth: 2, borderColor: iconColor, alignItems: 'center', justifyContent: 'center', opacity: visible ? 1 : 0.8 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: iconColor }} />
          </View>
          {!visible ? <View style={{ position: 'absolute', width: 26, height: 2.5, borderRadius: 2, backgroundColor: iconColor, transform: [{ rotate: '-40deg' }] }} /> : null}
        </View>
      </Pressable>
    </View>
  );
}
