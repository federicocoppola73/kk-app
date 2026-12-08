import React from 'react';
import { Image, Modal, Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { kk, fonts, useS } from '../../theme/kk';
import { KText } from './parts';

type Props = { image: number; title?: string; subtitle?: string; closeLabel: string; onClose: () => void };

/** Figurina a tutto schermo: usata per la nuova figurina del giorno e per ingrandire quelle dell'album. */
export default function CardModal({ image, title, subtitle, closeLabel, onClose }: Props) {
  const s = useS();
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(2,8,18,0.93)', alignItems: 'center', justifyContent: 'center', padding: s(24) }}>
        {title ? <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(32), color: kk.yellow, textAlign: 'center' }}>{title}</KText> : null}
        {subtitle ? <KText style={{ fontFamily: fonts.heavy, fontSize: s(18), color: kk.white, marginBottom: s(10) }}>{subtitle}</KText> : null}
        <Image source={image} resizeMode="contain" style={{ width: '100%', maxWidth: 360, flexShrink: 1, aspectRatio: 480 / 747 }} />
        <Pressable onPress={onClose} accessibilityRole="button" style={{ marginTop: s(16) }}>
          <LinearGradient colors={[kk.yellowTop, kk.yellowBottom]} style={{ height: s(44), paddingHorizontal: s(36), borderRadius: s(22), alignItems: 'center', justifyContent: 'center' }}>
            <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(21), color: kk.navyText }}>{closeLabel}</KText>
          </LinearGradient>
        </Pressable>
      </View>
    </Modal>
  );
}
