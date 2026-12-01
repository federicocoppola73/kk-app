import React, { useEffect, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { kk, fonts, useS } from '../theme/kk';
import { img } from './kk/images';
import { KText } from './kk/parts';
import { consumeHint, subscribeHintInventory, type HintInventory } from '../services/quizHints';
import type { SupportedLocale } from '../i18n/locales';

type Props = {
  locale: SupportedLocale;
  optionIds: string[];
  correctAnswerId: string;
  disabled: boolean;
  onFiftyFifty: (removedIds: string[]) => void;
  onRevealAnswer: (answerId: string) => void;
};

const copy = {
  it: { fifty: '50/50', reveal: 'Risposta', unavailable: 'Aiuti esauriti' },
  en: { fifty: '50/50', reveal: 'Answer', unavailable: 'No hints left' },
  es: { fifty: '50/50', reveal: 'Respuesta', unavailable: 'Sin ayudas' },
  fr: { fifty: '50/50', reveal: 'Réponse', unavailable: 'Plus d’aides' },
  de: { fifty: '50/50', reveal: 'Antwort', unavailable: 'Keine Hilfen' },
} as const;

export default function QuizHelpControls({ locale, optionIds, correctAnswerId, disabled, onFiftyFifty, onRevealAnswer }: Props) {
  const [inventory, setInventory] = useState<HintInventory>({ fiftyFifty: 0, revealAnswer: 0 });
  const [busy, setBusy] = useState(false);
  const [usedThisQuestion, setUsedThisQuestion] = useState(false);
  const t = copy[locale];
  useEffect(() => subscribeHintInventory(setInventory, (error) => console.warn('Unable to load quiz hints:', error)), []);
  const useHint = async (kind: 'fiftyFifty' | 'revealAnswer') => {
    if (busy || disabled || usedThisQuestion) return;
    setBusy(true);
    try {
      const consumed = await consumeHint(kind);
      if (!consumed) return;
      setUsedThisQuestion(true);
      if (kind === 'fiftyFifty') {
        const wrong = optionIds.filter((id) => id !== correctAnswerId);
        onFiftyFifty(wrong.slice(0, Math.max(0, optionIds.length - 2)));
      } else {
        onRevealAnswer(correctAnswerId);
      }
    } catch (error) {
      console.warn('Unable to use quiz hint:', error);
    } finally {
      setBusy(false);
    }
  };
  const s = useS();
  const fiftyOff = disabled || busy || usedThisQuestion || inventory.fiftyFifty < 1;
  const revealOff = disabled || busy || usedThisQuestion || inventory.revealAnswer < 1;
  const pill = (off: boolean) => ({ flex: 1, height: s(44), flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: s(22), backgroundColor: 'rgba(10,45,86,0.9)', borderWidth: 1, borderColor: 'rgba(96,150,215,0.45)', opacity: off ? 0.4 : 1 });
  const text = { marginLeft: s(8), fontFamily: fonts.heavy, fontSize: s(16), color: kk.white };
  return (
    <View style={{ flexDirection: 'row', marginHorizontal: s(15), marginTop: s(10) }}>
      <Pressable disabled={fiftyOff} onPress={() => void useHint('fiftyFifty')} style={[pill(fiftyOff), { marginRight: s(5) }]}>
        <Image source={img.iconScissors} resizeMode="contain" style={{ width: s(24), height: s(24) }} />
        <KText style={text}>{t.fifty} × {inventory.fiftyFifty}</KText>
      </Pressable>
      <Pressable disabled={revealOff} onPress={() => void useHint('revealAnswer')} style={[pill(revealOff), { marginLeft: s(5) }]}>
        <Image source={img.iconBulb} resizeMode="contain" style={{ width: s(24), height: s(24) }} />
        <KText style={text}>{t.reveal} × {inventory.revealAnswer}</KText>
      </Pressable>
    </View>
  );
}
