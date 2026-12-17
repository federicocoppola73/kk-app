import React from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { kk, fonts, useS } from '../../theme/kk';
import type { SupportedLocale } from '../../i18n/locales';
import { BASE_LEVEL_COST, LEVELS_PER_TIER, TIER_COST_STEP, levelStartXp } from '../../utils/level';
import { LEVEL_TITLE_STARTS, levelTier, levelTierTitle } from '../../utils/levelTitle';
import { formatNumber } from '../../utils/format';
import { KCard, YellowButton } from './quiz';
import { KText } from './parts';

type L = Record<SupportedLocale, string>;
const l = (it: string, en: string, es: string, fr: string, de: string): L => ({ it, en, es, fr, de });
const TEXT = {
  title: l('LIVELLI E XP', 'LEVELS & XP', 'NIVELES Y XP', 'NIVEAUX ET XP', 'LEVEL & XP'),
  levels: l('Livelli', 'Levels', 'Niveles', 'Niveaux', 'Level'),
  from: l('da', 'from', 'desde', 'dès', 'ab'),
  close: l('CHIUDI', 'CLOSE', 'CERRAR', 'FERMER', 'SCHLIESSEN'),
};
const intro = (locale: SupportedLocale): string => {
  const [a, b, c] = [BASE_LEVEL_COST, TIER_COST_STEP, LEVELS_PER_TIER];
  return l(
    `Ogni livello richiede più XP: ${a} all’inizio, +${b} ogni ${c} livelli.`,
    `Each level needs more XP: ${a} at the start, +${b} every ${c} levels.`,
    `Cada nivel pide más XP: ${a} al principio, +${b} cada ${c} niveles.`,
    `Chaque niveau demande plus d’XP : ${a} au début, +${b} tous les ${c} niveaux.`,
    `Jedes Level braucht mehr XP: anfangs ${a}, +${b} alle ${c} Level.`,
  )[locale];
};

/** Popup con i titoli di livello: per ogni fascia, i livelli e gli XP totali necessari per arrivarci. La fascia del giocatore e' evidenziata. */
export default function LevelsModal({ visible, locale, level, onClose }: { visible: boolean; locale: SupportedLocale; level: number; onClose: () => void }) {
  const s = useS();
  const current = levelTier(level);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(1,10,24,0.75)', alignItems: 'center', justifyContent: 'center', padding: s(22) }}>
        <Pressable onPress={() => {}} style={{ width: '100%', maxWidth: s(420) }}>
          <KCard style={{ padding: s(18) }}>
            <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(30), lineHeight: s(34), color: kk.yellow, textAlign: 'center' }}>{TEXT.title[locale]}</KText>
            <KText style={{ fontFamily: fonts.semi, fontSize: s(14), lineHeight: s(19), color: '#D3E0F2', textAlign: 'center', marginTop: s(4), marginBottom: s(10) }}>{intro(locale)}</KText>
            <ScrollView style={{ maxHeight: s(540) }} showsVerticalScrollIndicator={false}>
              {LEVEL_TITLE_STARTS.map((start, i) => {
                const last = i === LEVEL_TITLE_STARTS.length - 1;
                const range = last ? `${start}+` : `${start}-${LEVEL_TITLE_STARTS[i + 1] - 1}`;
                const here = i === current;
                return (
                  <View key={start} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: s(8), paddingHorizontal: s(12), marginBottom: s(6), borderRadius: s(12), borderWidth: 1.5, borderColor: here ? kk.yellow : 'transparent', backgroundColor: here ? 'rgba(255,210,63,0.16)' : 'rgba(255,255,255,0.06)' }}>
                    <View style={{ flex: 1, paddingRight: s(8) }}>
                      <KText numberOfLines={1} style={{ fontFamily: fonts.heavy, fontSize: s(17), color: kk.white }}>{levelTierTitle(i, locale)}</KText>
                      <KText style={{ fontFamily: fonts.semi, fontSize: s(13), color: '#D3E0F2' }}>{TEXT.levels[locale]} {range}</KText>
                    </View>
                    <KText style={{ fontFamily: fonts.heavy, fontSize: s(15), color: kk.yellow, textAlign: 'right' }}>{TEXT.from[locale]} {formatNumber(levelStartXp(start), locale)} XP</KText>
                  </View>
                );
              })}
            </ScrollView>
            <View style={{ marginTop: s(8) }}><YellowButton label={TEXT.close[locale]} onPress={onClose} /></View>
          </KCard>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
