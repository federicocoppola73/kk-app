import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import { kk, fonts, useS } from '../../theme/kk';
import { kkCopy } from '../../i18n/kkCopy';
import type { SupportedLocale } from '../../i18n/locales';
import { pickText, type Localized } from '../../data/challenges';
import { KCard, YellowButton } from './quiz';
import { KText, Star } from './parts';

export type MissionReward = { title: Localized; xp: number };

/** Popup shown when a weekly mission is completed and its XP has been credited. */
export default function MissionRewardModal({ reward, locale, onClose }: { reward: MissionReward; locale: SupportedLocale; onClose: () => void }) {
  const s = useS();
  const t = kkCopy[locale];
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(1,10,24,0.75)', alignItems: 'center', justifyContent: 'center', padding: s(22) }}>
        <Pressable onPress={() => {}} style={{ width: '100%', maxWidth: s(420) }}>
          <KCard style={{ padding: s(20), alignItems: 'center', borderColor: 'rgba(255,210,31,0.55)' }}>
            <View style={{ width: s(76), height: s(76), borderRadius: s(38), backgroundColor: '#0F3A6B', borderWidth: 2, borderColor: 'rgba(255,210,31,0.6)', alignItems: 'center', justifyContent: 'center' }}>
              <Star size={s(44)} />
            </View>
            <KText style={{ marginTop: s(12), fontFamily: fonts.heavy, fontSize: s(16), letterSpacing: 1, color: '#7BE86D', textTransform: 'uppercase' }}>{t.missionDone}</KText>
            <KText numberOfLines={2} style={{ marginTop: s(4), textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: s(32), lineHeight: s(36), color: kk.white }}>{pickText(reward.title, locale)}</KText>
            <KText style={{ marginTop: s(6), marginBottom: s(18), fontFamily: fonts.condHeavyItalic, fontSize: s(58), lineHeight: s(64), color: kk.yellow }}>+{reward.xp} XP</KText>
            <View style={{ alignSelf: 'stretch' }}><YellowButton label={t.close} onPress={onClose} /></View>
          </KCard>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
