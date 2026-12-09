import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { fonts } from '../../theme/kk';
import { KText } from './parts';
import type { SupportedLocale } from '../../i18n/locales';
import { cardsCopy } from '../../i18n/cardsCopy';
import { collectionsCopy } from '../../i18n/collectionsCopy';
import { DUPLICATE_XP, getAlbum, type Card, type Rarity } from '../../data/collections';

export const CARD_RATIO = 720 / 1120;
const COLORS: Record<Rarity, { edge: string; fill: string; stars: number }> = {
  common: { edge: '#CFE3D6', fill: '#143525', stars: 1 },
  rare: { edge: '#9CC7FF', fill: '#0F2A4D', stars: 2 },
  legendary: { edge: '#FFD75E', fill: '#3D2B00', stars: 3 },
};

/** Figurina disegnata dall'app: il disegno è un'immagine, i testi seguono la lingua scelta. */
export default function CollectionCard({ card, locale }: { card: Card; locale: SupportedLocale }) {
  const [width, setWidth] = useState(0);
  const u = width / 720;
  const { edge, fill, stars } = COLORS[card.rarity];
  const t = cardsCopy[locale];
  const text = t.cards[card.id];
  const line = (top: number, size: number, color: string, content: string, family: string = fonts.heavy) => (
    <KText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={{ position: 'absolute', left: 24 * u, right: 24 * u, top: top * u, textAlign: 'center', fontFamily: family, fontSize: size * u, lineHeight: size * 1.2 * u, color }}>{content}</KText>
  );
  const corner = (side: 'left' | 'right', top: number, size: number, color: string, content: string) => (
    <KText numberOfLines={1} style={{ position: 'absolute', [side]: 24 * u, top: top * u, fontFamily: fonts.heavy, fontSize: size * u, lineHeight: size * 1.2 * u, color }}>{content}</KText>
  );

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} accessible accessibilityLabel={`${text.name ?? card.name}, ${text.role}, ${t.rarity[card.rarity]}`} style={{ width: '100%', aspectRatio: CARD_RATIO, borderRadius: 44 * u, borderWidth: 16 * u, borderColor: edge, backgroundColor: fill, overflow: 'hidden' }}>
      {width > 0 ? (
        // Il contenitore interno riporta le coordinate al bordo esterno della scheda.
        <View style={{ position: 'absolute', left: -16 * u, top: -16 * u, width, height: width / CARD_RATIO }}>
          {corner('left', 34, 30, '#FFFFFF', 'KIT & KICK')}
          {corner('right', 34, 30, edge, `${'★'.repeat(stars)}  ${t.rarity[card.rarity]}`)}
          <Image source={card.image} resizeMode="cover" style={{ position: 'absolute', left: 60 * u, top: 88 * u, width: 600 * u, height: 800 * u, borderWidth: 3 * u, borderColor: edge }} />
          {line(902, 54, '#FFFFFF', (text.name ?? card.name).toUpperCase(), fonts.condHeavy)}
          {line(970, 28, edge, `${text.role}  ·  N. ${card.number}`)}
          {line(1012, 27, '#FFFFFF', text.line, fonts.semi)}
          {corner('left', 1062, 23, edge, `${collectionsCopy(locale).albums[card.albumId]}  ${card.number}/${getAlbum(card.albumId).cards.length}`)}
          {corner('right', 1062, 23, edge, t.duplicateXp(DUPLICATE_XP[card.rarity]))}
        </View>
      ) : null}
    </View>
  );
}
