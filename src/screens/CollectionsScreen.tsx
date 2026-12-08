import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { kk, fonts, useS } from '../theme/kk';
import KKScreen from '../components/kk/KKScreen';
import CardModal from '../components/kk/CardModal';
import CollectionCard, { CARD_RATIO } from '../components/kk/CollectionCard';
import { KCard } from '../components/kk/quiz';
import { KText, ScreenHeaderBack } from '../components/kk/parts';
import type { TabKey } from '../components/kk/TabBar';
import type { SupportedLocale } from '../i18n/locales';
import { collectionsCopy } from '../i18n/collectionsCopy';
import { UNDICI, type Card } from '../data/collections';
import { ownedCount, subscribeCards, type CardCounts } from '../services/collections';

type Props = { locale: SupportedLocale; uid: string; onBack: () => void; onTabPress: (tab: TabKey) => void };

export default function CollectionsScreen({ locale, uid, onBack, onTabPress }: Props) {
  const s = useS();
  const t = collectionsCopy(locale);
  const [counts, setCounts] = useState<CardCounts | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<Card | null>(null);

  useEffect(() => subscribeCards(uid, (value) => { setCounts(value); setFailed(false); }, (error) => {
    console.warn('Unable to load cards:', error);
    setFailed(true);
  }), [uid]);

  const owned = counts ? ownedCount(counts) : 0;

  return (
    <KKScreen locale={locale} activeTab="profile" onTabPress={onTabPress}>
      <View style={{ height: s(50), flexDirection: 'row', alignItems: 'center', paddingHorizontal: s(10), marginTop: s(2) }}>
        <ScreenHeaderBack onPress={onBack} label={t.back} />
        <KText style={{ flex: 1, textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: s(29), color: kk.white }}>{t.title}</KText>
        <View style={{ width: s(40) }} />
      </View>

      <KCard style={{ marginHorizontal: s(15), marginTop: s(6), padding: s(14) }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(24), color: kk.white }}>{t.album}</KText>
          <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(24), color: kk.yellow }}>{owned}/{UNDICI.length}</KText>
        </View>
        <View style={{ height: s(9), borderRadius: s(5), backgroundColor: kk.track, overflow: 'hidden', marginTop: s(8) }}>
          <LinearGradient colors={[kk.yellowTop, kk.yellowBottom]} style={{ width: `${(owned / UNDICI.length) * 100}%`, height: '100%' }} />
        </View>
        <KText style={{ marginTop: s(8), fontFamily: fonts.semi, fontSize: s(14), lineHeight: s(19), color: '#B8CDE8' }}>{t.info} {owned === UNDICI.length ? t.done : t.prize}</KText>
      </KCard>

      {failed ? <KText style={{ margin: s(20), textAlign: 'center', fontFamily: fonts.bold, color: '#FF6A5F' }}>{t.error}</KText> : null}
      {!counts && !failed ? <ActivityIndicator style={{ marginTop: s(30) }} color={kk.yellow} /> : null}

      {counts ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: s(11), marginTop: s(10) }}>
          {UNDICI.map((card) => {
            const copies = counts[card.id] ?? 0;
            return (
              <View key={card.id} style={{ width: '33.333%', padding: s(4) }}>
                <Pressable disabled={copies === 0} onPress={() => setSelected(card)} accessibilityRole="button" accessibilityLabel={copies > 0 ? card.name : `${card.number} ?`}>
                  <View style={{ width: '100%', aspectRatio: CARD_RATIO, borderRadius: s(9), overflow: 'hidden', backgroundColor: copies > 0 ? 'transparent' : '#07244B', borderWidth: copies > 0 ? 0 : 1, borderColor: kk.cardBorder, alignItems: 'center', justifyContent: 'center' }}>
                    {copies > 0 ? <CollectionCard card={card} locale={locale} /> : (
                      <>
                        <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(44), color: '#3F6A9C' }}>?</KText>
                        <KText style={{ fontFamily: fonts.heavy, fontSize: s(13), color: '#3F6A9C' }}>N. {card.number}</KText>
                      </>
                    )}
                  </View>
                </Pressable>
                {copies > 1 ? <KText style={{ textAlign: 'center', fontFamily: fonts.heavy, fontSize: s(12), color: '#8FB0D6' }}>x{copies}</KText> : null}
              </View>
            );
          })}
        </View>
      ) : null}

      {selected ? <CardModal card={selected} locale={locale} closeLabel={t.close} onClose={() => setSelected(null)} /> : null}
    </KKScreen>
  );
}
