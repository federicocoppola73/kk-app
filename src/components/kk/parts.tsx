import React from 'react';
import { Image, Pressable, StyleSheet, Text, View, type ImageStyle, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { kk, fonts, useS } from '../../theme/kk';
import { img } from './images';

/** Picture filling its parent (works as an ImageBackground that always honours resizeMode). */
export function Art({ source, resizeMode = 'cover', style }: { source: number; resizeMode?: 'cover' | 'contain' | 'stretch'; style?: StyleProp<ImageStyle> }) {
  return <Image source={source} resizeMode={resizeMode} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }, style]} />;
}

/** Text that keeps the designed size regardless of the system font scale. */
export function KText({ style, ...rest }: React.ComponentProps<typeof Text>) {
  return <Text allowFontScaling={false} {...rest} style={style} />;
}

export function Chevron({ size = 12, color = kk.white, thickness = 3, direction = 'right' }: { size?: number; color?: string; thickness?: number; direction?: 'left' | 'right' }) {
  return (
    <View
      style={{
        width: size, height: size, borderRightWidth: thickness, borderTopWidth: thickness, borderColor: color, borderRadius: 1.5,
        transform: [{ rotate: direction === 'right' ? '45deg' : '-135deg' }, { translateX: direction === 'right' ? -size * 0.18 : -size * 0.18 }],
      }}
    />
  );
}

/** Yellow "GIOCA ORA >" pill button. */
export function PlayButton({ label, onPress, width, height = 54, fontSize = 27, style }: { label: string; onPress?: () => void; width: number; height?: number; fontSize?: number; style?: StyleProp<ViewStyle> }) {
  const s = useS();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [{ width: s(width), height: s(height), opacity: pressed ? 0.85 : 1 }, styles.shadowYellow, style]}>
      <LinearGradient colors={[kk.yellowTop, kk.yellowBottom]} style={{ flex: 1, borderRadius: s(height / 2), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,240,150,0.7)' }}>
        <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(fontSize), color: kk.navyText, letterSpacing: 0.3 }}>{label}</KText>
        <View style={{ width: s(12) }} />
        <Chevron size={s(13)} color={kk.navyText} thickness={s(3.2)} />
      </LinearGradient>
    </Pressable>
  );
}

export function Star({ size }: { size: number }) {
  return <Image source={img.iconStar} resizeMode="contain" style={{ width: size, height: size }} />;
}

/** Green "SFIDA DEL GIORNO" badge, attached to the top-left corner of the daily card. */
/** Replaces the PLAY button once the daily challenge has been completed. */
export function DoneButton({ label, width, height = 54, fontSize = 24, style }: { label: string; width: number; height?: number; fontSize?: number; style?: StyleProp<ViewStyle> }) {
  const s = useS();
  return (
    <View style={[{ width: s(width), height: s(height), borderRadius: s(height / 2), backgroundColor: 'rgba(70,215,57,0.18)', borderWidth: 1.5, borderColor: 'rgba(110,230,100,0.8)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }, style]}>
      <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(fontSize), color: '#7BE86D', letterSpacing: 0.3 }}>✓  {label}</KText>
    </View>
  );
}

export function DailyBadge({ label, width, height, fontSize, radius }: { label: string; width: number; height: number; fontSize: number; radius: number }) {
  const s = useS();
  return (
    <LinearGradient colors={[kk.greenBadgeA, kk.greenBadgeB]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, width: s(width), height: s(height), borderTopLeftRadius: radius, borderBottomRightRadius: s(height / 2), flexDirection: 'row', alignItems: 'center', paddingLeft: s(11) }}>
      <Image source={img.iconCalendar} resizeMode="contain" style={{ width: s(height * 0.62), height: s(height * 0.62), marginRight: s(8) }} />
      <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(fontSize), color: kk.white, letterSpacing: 0.2 }}>{label}</KText>
    </LinearGradient>
  );
}

export function ScreenHeaderBack({ onPress, label }: { onPress: () => void; label: string }) {
  const s = useS();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={12} style={{ width: s(40), height: s(40), alignItems: 'center', justifyContent: 'center' }}>
      <Chevron direction="left" size={s(17)} thickness={s(3.4)} />
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  shadowYellow: { shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 5 },
});

export type { TextStyle };
