import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import { kk, fonts, useS } from '../../theme/kk';
import { kkCopy } from '../../i18n/kkCopy';
import type { SupportedLocale } from '../../i18n/locales';
import { pickText } from '../../data/challenges';
import { pickFactOfTheDay } from '../../data/todayInFootball';
import { KCard, YellowButton } from './quiz';
import { KText } from './parts';

/** Popup with the "Oggi nel calcio" fact of the day. */
export default function TodayModal({ visible, locale, onClose }: { visible: boolean; locale: SupportedLocale; onClose: () => void }) {
  const s = useS();
  const t = kkCopy[locale];
  const fact = pickFactOfTheDay();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(1,10,24,0.75)', alignItems: 'center', justifyContent: 'center', padding: s(22) }}>
        <Pressable onPress={() => {}} style={{ width: '100%', maxWidth: s(420) }}>
          <KCard style={{ padding: s(20), alignItems: 'center' }}>
            <KText style={{ fontFamily: fonts.heavy, fontSize: s(16), letterSpacing: 1, color: kk.yellow, textTransform: 'uppercase' }}>{t.todayLabel}</KText>
            <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(64), lineHeight: s(68), color: kk.white, marginTop: s(4) }}>{fact.year}</KText>
            <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(27), lineHeight: s(30), color: kk.yellow, textAlign: 'center', marginTop: s(2) }}>{pickText(fact.title, locale)}</KText>
            <KText style={{ fontFamily: fonts.semi, fontSize: s(18), lineHeight: s(24), color: '#D3E0F2', textAlign: 'center', marginTop: s(12), marginBottom: s(18) }}>{pickText(fact.text, locale)}</KText>
            <View style={{ alignSelf: 'stretch' }}><YellowButton label={t.close} onPress={onClose} /></View>
          </KCard>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
