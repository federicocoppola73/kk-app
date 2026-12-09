import React from 'react';
import { Modal, Pressable, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { kk, fonts, useS } from '../../theme/kk';
import { KText } from './parts';
import CollectionCard, { CARD_RATIO } from './CollectionCard';
import type { Card } from '../../data/collections';
import type { SupportedLocale } from '../../i18n/locales';

type Props = { card: Card; locale: SupportedLocale; title?: string; subtitle?: string; closeLabel: string; onClose: () => void };

/** Figurina a tutto schermo: usata per la nuova figurina del giorno e per ingrandire quelle dell'album. */
export default function CardModal({ card, locale, title, subtitle, closeLabel, onClose }: Props) {
  const s = useS();
  const window = useWindowDimensions();
  // La scheda sta sempre nello schermo, anche sui telefoni bassi.
  const cardWidth = Math.min(360, window.width - 2 * s(24), (window.height - s(220)) * CARD_RATIO);
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(2,8,18,0.93)', alignItems: 'center', justifyContent: 'center', padding: s(24) }}>
        {title ? <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(32), color: kk.yellow, textAlign: 'center' }}>{title}</KText> : null}
        {subtitle ? <KText style={{ fontFamily: fonts.heavy, fontSize: s(18), color: kk.white, marginBottom: s(10), textAlign: 'center' }}>{subtitle}</KText> : null}
        <View style={{ width: cardWidth }}><CollectionCard card={card} locale={locale} /></View>
        <Pressable onPress={onClose} accessibilityRole="button" style={{ marginTop: s(16) }}>
          <LinearGradient colors={[kk.yellowTop, kk.yellowBottom]} style={{ height: s(44), paddingHorizontal: s(36), borderRadius: s(22), alignItems: 'center', justifyContent: 'center' }}>
            <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(21), color: kk.navyText }}>{closeLabel}</KText>
          </LinearGradient>
        </Pressable>
      </View>
    </Modal>
  );
}
