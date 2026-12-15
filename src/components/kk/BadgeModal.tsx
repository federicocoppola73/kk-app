import React, { useRef, useState } from 'react';
import { Image, Modal, Pressable, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { kk, fonts, useS } from '../../theme/kk';
import type { SupportedLocale } from '../../i18n/locales';
import { badgesCopy } from '../../i18n/badgesCopy';
import { badgeById, type BadgeId } from '../../data/badges';
import { shareBadge, shareBadgeImage } from '../../services/badges';
import BadgeShareCard, { SHARE_CARD_HEIGHT, SHARE_CARD_WIDTH } from './BadgeShareCard';
import { KCard, YellowButton } from './quiz';
import { KText } from './parts';

type Props = {
  badgeId: BadgeId;
  locale: SupportedLocale;
  /** Nickname del giocatore, scritto sulla scheda condivisa. */
  nickname: string;
  /** true = appena sbloccato (titolo di festa), false = dettaglio dalla schermata dei badge. */
  isNew: boolean;
  onClose: () => void;
};

/** Finestra del badge: mostra immagine, nome e traguardo, con il tasto che condivide la scheda come immagine. */
export default function BadgeModal({ badgeId, locale, nickname, isNew, onClose }: Props) {
  const s = useS();
  const t = badgesCopy(locale);
  const badge = badgeById(badgeId);
  const text = t.badges[badgeId];
  const cardRef = useRef<React.ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState(false);

  // Cattura la scheda (fuori schermo) come PNG 1080 x 1920 e apre il menu di condivisione; se qualcosa non va, condivide solo il testo.
  const share = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const uri = await captureRef(cardRef, { format: 'png', quality: 1, result: 'tmpfile', width: 1080, height: 1920 });
      await shareBadgeImage(uri, badgeId, locale);
    } catch (error) {
      console.warn('Unable to share the badge image:', error);
      await shareBadge(badgeId, locale);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(1,10,24,0.75)', alignItems: 'center', justifyContent: 'center', padding: s(22) }}>
        <Pressable onPress={() => {}} style={{ width: '100%', maxWidth: s(420) }}>
          <KCard style={{ padding: s(20), alignItems: 'center', borderColor: 'rgba(255,210,31,0.55)' }}>
            <KText style={{ fontFamily: fonts.heavy, fontSize: s(16), letterSpacing: 1, color: '#7BE86D', textTransform: 'uppercase' }}>{isNew ? t.unlockedTitle : t.tiers[badge.tier]}</KText>
            <Image source={badge.image} resizeMode="contain" accessibilityLabel={`${text.name}, ${t.tiers[badge.tier]}`} style={{ width: s(170), height: s(170), marginTop: s(6) }} />
            <KText style={{ marginTop: s(4), textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: s(40), lineHeight: s(44), color: kk.white, textTransform: 'uppercase' }}>{text.name}</KText>
            <KText style={{ marginTop: s(6), marginBottom: s(18), textAlign: 'center', fontFamily: fonts.semi, fontSize: s(17), lineHeight: s(22), color: '#C9D9EE' }}>{text.description}</KText>
            <View style={{ alignSelf: 'stretch', opacity: busy ? 0.6 : 1 }}>
              <YellowButton label={t.share} onPress={() => { void share(); }} />
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" style={{ marginTop: s(10), paddingVertical: s(10), paddingHorizontal: s(18) }}>
              <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(20), color: '#C9D9EE' }}>{t.close}</KText>
            </Pressable>
          </KCard>
        </Pressable>
      </Pressable>

      {/* Scheda da condividere: disegnata fuori dallo schermo, solo per la cattura. */}
      <View ref={cardRef} collapsable={false} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: -5000, top: 0, width: SHARE_CARD_WIDTH, height: SHARE_CARD_HEIGHT }}>
        <BadgeShareCard badgeId={badgeId} locale={locale} nickname={nickname} />
      </View>
    </Modal>
  );
}
