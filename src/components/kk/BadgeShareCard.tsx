import React from 'react';
import { Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { kk, fonts } from '../../theme/kk';
import type { SupportedLocale } from '../../i18n/locales';
import { badgeDescription, badgeTierLabel, badgesCopy } from '../../i18n/badgesCopy';
import { SHARE_URL, TIER_COLORS, badgeById, badgeImage, badgeTier, type BadgeId } from '../../data/badges';
import { KText } from './parts';

const QR_IMAGE: number = require('../../../assets/ui/qr_kitkick.png');

/** Dimensioni logiche della scheda (9:16, adatta alle Storie). Viene catturata a 1080 x 1920. */
export const SHARE_CARD_WIDTH = 360;
export const SHARE_CARD_HEIGHT = 640;

type Props = { badgeId: BadgeId; level: number; locale: SupportedLocale; nickname: string };

/**
 * Scheda verticale del badge, pensata per essere catturata come immagine e condivisa.
 * Usa misure fisse (non scalate): l'immagine deve uscire uguale su ogni telefono.
 */
export default function BadgeShareCard({ badgeId, level, locale, nickname }: Props) {
  const t = badgesCopy(locale);
  const badge = badgeById(badgeId);
  const text = t.badges[badgeId];
  const tier = badgeTier(badge, level);
  const tierLabel = badgeTierLabel(locale, badgeId, level);
  const headline = nickname.trim() ? t.unlockedBy.replace('{name}', nickname.trim()) : t.unlockedTitle;
  const link = SHARE_URL.replace(/^https?:\/\//, '').replace(/\/$/, '');
  return (
    <LinearGradient colors={[kk.bgTop, kk.bgLow, kk.bgBottom]} style={{ width: SHARE_CARD_WIDTH, height: SHARE_CARD_HEIGHT, paddingHorizontal: 28, paddingTop: 36, paddingBottom: 28, alignItems: 'center' }}>
      <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: 30, letterSpacing: 1, color: kk.yellow, textTransform: 'uppercase' }}>Kit &amp; Kick</KText>

      <KText numberOfLines={2} style={{ marginTop: 34, textAlign: 'center', fontFamily: fonts.heavy, fontSize: 16, letterSpacing: 1.5, color: kk.soft, textTransform: 'uppercase' }}>{headline}</KText>

      <Image source={badgeImage(badge, level)} resizeMode="contain" style={{ width: 220, height: 220, marginTop: 10 }} />

      <KText style={{ marginTop: 6, textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: text.name.length > 14 ? 38 : 50, lineHeight: text.name.length > 14 ? 42 : 54, color: kk.white, textTransform: 'uppercase' }}>{text.name}</KText>
      {tier && tierLabel ? <KText style={{ marginTop: 2, textAlign: 'center', fontFamily: fonts.heavy, fontSize: 18, letterSpacing: 2, color: TIER_COLORS[tier], textTransform: 'uppercase' }}>{tierLabel}</KText> : null}
      <KText style={{ marginTop: 8, textAlign: 'center', fontFamily: fonts.semi, fontSize: 18, lineHeight: 23, color: kk.soft }}>{badgeDescription(locale, badgeId, level)}</KText>
      <KText style={{ marginTop: 6, textAlign: 'center', fontFamily: fonts.bold, fontSize: 18, color: kk.yellow }}>{t.challenge}</KText>

      <View style={{ marginTop: 'auto', alignSelf: 'stretch', alignItems: 'center' }}>
        <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: 22, letterSpacing: 0.5, color: kk.yellow }}>Know the game. Own the game.</KText>
        <View style={{ alignSelf: 'stretch', marginTop: 12, padding: 12, borderRadius: 14, backgroundColor: kk.card, borderWidth: 1, borderColor: 'rgba(96,150,215,0.38)', flexDirection: 'row', alignItems: 'center' }}>
          {/* Codice QR fisso verso SHARE_URL (assets/ui/qr_kitkick.png): va rigenerato se l'indirizzo cambia. */}
          <Image source={QR_IMAGE} style={{ width: 92, height: 92, borderRadius: 8 }} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <KText style={{ fontFamily: fonts.semi, fontSize: 14, lineHeight: 18, color: kk.white }}>{t.invite}</KText>
            <KText style={{ marginTop: 4, fontFamily: fonts.bold, fontSize: 12, color: kk.yellow }}>{link}</KText>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
}
