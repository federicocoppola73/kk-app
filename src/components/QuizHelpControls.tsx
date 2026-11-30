import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
  return (
    <View style={styles.row}>
      <Pressable disabled={disabled || busy || usedThisQuestion || inventory.fiftyFifty < 1} onPress={() => void useHint('fiftyFifty')} style={[styles.button, (disabled || busy || usedThisQuestion || inventory.fiftyFifty < 1) && styles.disabled]}>
        <Text style={styles.label}>{t.fifty} · {inventory.fiftyFifty}</Text>
      </Pressable>
      <Pressable disabled={disabled || busy || usedThisQuestion || inventory.revealAnswer < 1} onPress={() => void useHint('revealAnswer')} style={[styles.button, (disabled || busy || usedThisQuestion || inventory.revealAnswer < 1) && styles.disabled]}>
        <Text style={styles.label}>{t.reveal} · {inventory.revealAnswer}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, marginTop: 12, marginBottom: 8 },
  button: { flex: 1, minHeight: 40, borderRadius: 10, borderWidth: 1, borderColor: '#4C7097', backgroundColor: '#142B49', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  disabled: { opacity: 0.38 },
  label: { color: '#D9E9FA', fontSize: 12, fontWeight: '800' },
});
