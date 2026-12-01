import React from 'react';
import { Modal, Pressable, Share, View } from 'react-native';
import { kk, fonts, useS } from '../../theme/kk';
import { kkCopy } from '../../i18n/kkCopy';
import type { SupportedLocale } from '../../i18n/locales';
import type { DuelResult, DuelSettled } from '../../services/duels';
import { KCard, YellowButton } from './quiz';
import { KText } from './parts';

const TEXT = {
  it: {
    win: 'VITTORIA!', loss: 'SCONFITTA', draw: 'PAREGGIO', you: 'TU', answers: 'risposte', pts: 'punti',
    tiebreak: 'Stesse risposte corrette: ha deciso il punteggio.', drawNote: 'Stesse risposte e stessi punti.',
    sentUser: 'SFIDA INVIATA', sentOpen: 'SFIDA CREATA',
    sentUserText: (n: string) => `${n} ha 24 ore per rispondere. Troverai l’esito nella schermata Duelli.`,
    sentRandomText: 'Il primo avversario che accetta gioca le tue stesse domande. Ha 24 ore.',
    sentCodeText: 'Condividi questo codice con chi vuoi sfidare. Ha 24 ore per rispondere.',
    share: 'CONDIVIDI IL CODICE', shareText: (code: string) => `Ti sfido a Kit & Kick! Apri l’app, vai su Sfide → Duelli → Entra con codice e scrivi: ${code}. Hai 24 ore.`,
    errorTitle: 'DUELLO NON INVIATO', errorText: 'Il risultato non è stato inviato. Riapri i Duelli per riprovare.',
    yourRound: 'IL TUO ROUND', vs: 'contro',
  },
  en: {
    win: 'VICTORY!', loss: 'DEFEAT', draw: 'DRAW', you: 'YOU', answers: 'answers', pts: 'points',
    tiebreak: 'Same number of correct answers: the score decided.', drawNote: 'Same answers and same points.',
    sentUser: 'CHALLENGE SENT', sentOpen: 'CHALLENGE CREATED',
    sentUserText: (n: string) => `${n} has 24 hours to reply. You will find the result in the Duels screen.`,
    sentRandomText: 'The first opponent who accepts plays your same questions. They have 24 hours.',
    sentCodeText: 'Share this code with the person you want to challenge. They have 24 hours to reply.',
    share: 'SHARE THE CODE', shareText: (code: string) => `I challenge you on Kit & Kick! Open the app, go to Challenges → Duels → Join with code and enter: ${code}. You have 24 hours.`,
    errorTitle: 'DUEL NOT SENT', errorText: 'The result was not sent. Reopen Duels to try again.',
    yourRound: 'YOUR ROUND', vs: 'vs',
  },
  es: {
    win: '¡VICTORIA!', loss: 'DERROTA', draw: 'EMPATE', you: 'TÚ', answers: 'aciertos', pts: 'puntos',
    tiebreak: 'Mismos aciertos: decidió la puntuación.', drawNote: 'Mismos aciertos y mismos puntos.',
    sentUser: 'RETO ENVIADO', sentOpen: 'RETO CREADO',
    sentUserText: (n: string) => `${n} tiene 24 horas para responder. Verás el resultado en la pantalla de Duelos.`,
    sentRandomText: 'El primer rival que acepte juega tus mismas preguntas. Tiene 24 horas.',
    sentCodeText: 'Comparte este código con quien quieras retar. Tiene 24 horas para responder.',
    share: 'COMPARTIR EL CÓDIGO', shareText: (code: string) => `¡Te reto en Kit & Kick! Abre la app, ve a Retos → Duelos → Entrar con código y escribe: ${code}. Tienes 24 horas.`,
    errorTitle: 'DUELO NO ENVIADO', errorText: 'El resultado no se envió. Vuelve a abrir Duelos para reintentar.',
    yourRound: 'TU RONDA', vs: 'contra',
  },
  fr: {
    win: 'VICTOIRE !', loss: 'DÉFAITE', draw: 'NUL', you: 'TOI', answers: 'réponses', pts: 'points',
    tiebreak: 'Même nombre de bonnes réponses : le score a tranché.', drawNote: 'Mêmes réponses et mêmes points.',
    sentUser: 'DÉFI ENVOYÉ', sentOpen: 'DÉFI CRÉÉ',
    sentUserText: (n: string) => `${n} a 24 heures pour répondre. Tu verras le résultat dans l’écran Duels.`,
    sentRandomText: 'Le premier adversaire qui accepte joue tes mêmes questions. Il a 24 heures.',
    sentCodeText: 'Partage ce code avec la personne que tu veux défier. Elle a 24 heures pour répondre.',
    share: 'PARTAGER LE CODE', shareText: (code: string) => `Je te défie sur Kit & Kick ! Ouvre l’app, va dans Défis → Duels → Entrer avec un code et saisis : ${code}. Tu as 24 heures.`,
    errorTitle: 'DUEL NON ENVOYÉ', errorText: 'Le résultat n’a pas été envoyé. Rouvre Duels pour réessayer.',
    yourRound: 'TA MANCHE', vs: 'contre',
  },
  de: {
    win: 'SIEG!', loss: 'NIEDERLAGE', draw: 'REMIS', you: 'DU', answers: 'Antworten', pts: 'Punkte',
    tiebreak: 'Gleich viele richtige Antworten: Die Punkte haben entschieden.', drawNote: 'Gleiche Antworten und gleiche Punkte.',
    sentUser: 'HERAUSFORDERUNG GESENDET', sentOpen: 'HERAUSFORDERUNG ERSTELLT',
    sentUserText: (n: string) => `${n} hat 24 Stunden Zeit. Das Ergebnis findest du im Bildschirm Duelle.`,
    sentRandomText: 'Der erste Gegner, der annimmt, spielt dieselben Fragen. 24 Stunden Zeit.',
    sentCodeText: 'Teile diesen Code mit der Person, die du herausfordern willst. Sie hat 24 Stunden Zeit.',
    share: 'CODE TEILEN', shareText: (code: string) => `Ich fordere dich bei Kit & Kick heraus! Öffne die App, gehe zu Challenges → Duelle → Mit Code beitreten und gib ein: ${code}. Du hast 24 Stunden.`,
    errorTitle: 'DUELL NICHT GESENDET', errorText: 'Das Ergebnis wurde nicht gesendet. Öffne Duelle erneut, um es nochmal zu versuchen.',
    yourRound: 'DEINE RUNDE', vs: 'gegen',
  },
} as const;

const OVERLAY = { flex: 1, backgroundColor: 'rgba(1,10,24,0.75)', alignItems: 'center', justifyContent: 'center' } as const;

/** Styled replacement for the native "ready to play?" alert. */
export function DuelConfirmModal({ title, text, cancelLabel, goLabel, onCancel, onGo }: { title: string; text: string; cancelLabel: string; goLabel: string; onCancel: () => void; onGo: () => void }) {
  const s = useS();
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable onPress={onCancel} style={[OVERLAY, { padding: s(22) }]}>
        <Pressable onPress={() => {}} style={{ width: '100%', maxWidth: s(420) }}>
          <KCard style={{ padding: s(20), alignItems: 'center', borderColor: 'rgba(255,210,31,0.55)' }}>
            <KText style={{ fontSize: s(40) }}>⚔️</KText>
            <KText style={{ marginTop: s(6), textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: s(32), lineHeight: s(36), color: kk.yellow }}>{title}</KText>
            <KText style={{ marginTop: s(8), marginBottom: s(18), textAlign: 'center', fontFamily: fonts.semi, fontSize: s(16), lineHeight: s(22), color: '#D3E0F2' }}>{text}</KText>
            <View style={{ alignSelf: 'stretch' }}><YellowButton label={goLabel} onPress={onGo} /></View>
            <Pressable onPress={onCancel} accessibilityRole="button" style={{ paddingTop: s(14), paddingBottom: s(2) }}>
              <KText style={{ fontFamily: fonts.bold, fontSize: s(16), color: '#55B8FF', textTransform: 'uppercase' }}>{cancelLabel}</KText>
            </Pressable>
          </KCard>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Column({ title, result, highlight, labels }: { title: string; result: DuelResult; highlight: boolean; labels: { answers: string; pts: string } }) {
  const s = useS();
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: s(10), borderRadius: s(14), backgroundColor: highlight ? 'rgba(255,210,31,0.12)' : 'transparent' }}>
      <KText numberOfLines={1} style={{ maxWidth: '92%', fontFamily: fonts.heavy, fontSize: s(14), letterSpacing: 0.8, color: '#8FB0D6', textTransform: 'uppercase' }}>{title}</KText>
      <KText style={{ marginTop: s(2), fontFamily: fonts.condHeavy, fontSize: s(54), lineHeight: s(58), color: kk.yellow }}>{result.correct}</KText>
      <KText style={{ fontFamily: fonts.semi, fontSize: s(13), color: '#8FB0D6' }}>{labels.answers}</KText>
      <KText style={{ marginTop: s(6), fontFamily: fonts.condHeavy, fontSize: s(26), lineHeight: s(30), color: kk.white }}>{result.points}</KText>
      <KText style={{ fontFamily: fonts.semi, fontSize: s(13), color: '#8FB0D6' }}>{labels.pts}</KText>
    </View>
  );
}

/** Popup shown at the end of a duel round: the outcome for the opponent, a "sent" summary for the challenger. */
export function DuelResultModal({ result, mine, locale, onClose }: { result: DuelSettled | 'error'; mine: DuelResult | null; locale: SupportedLocale; onClose: () => void }) {
  const s = useS();
  const t = TEXT[locale];
  const close = kkCopy[locale].close;
  const labels = { answers: t.answers, pts: t.pts };

  let head: React.ReactNode;
  let body: React.ReactNode = null;
  let borderColor = 'rgba(255,210,31,0.55)';

  if (result === 'error') {
    borderColor = 'rgba(255,138,128,0.7)';
    head = <KText style={{ textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: s(30), lineHeight: s(34), color: '#FF8A80' }}>{t.errorTitle}</KText>;
    body = <KText style={{ marginTop: s(8), textAlign: 'center', fontFamily: fonts.semi, fontSize: s(16), lineHeight: s(22), color: '#D3E0F2' }}>{t.errorText}</KText>;
  } else if (result.kind === 'finished') {
    const color = result.outcome === 'win' ? '#7BE86D' : result.outcome === 'loss' ? '#FF8A80' : kk.yellow;
    borderColor = result.outcome === 'win' ? 'rgba(110,230,100,0.8)' : result.outcome === 'loss' ? 'rgba(255,138,128,0.7)' : borderColor;
    const sameAnswers = result.mine.correct === result.theirs.correct;
    head = (
      <>
        <KText style={{ fontSize: s(44) }}>{result.outcome === 'win' ? '🏆' : result.outcome === 'loss' ? '😤' : '🤝'}</KText>
        <KText style={{ marginTop: s(4), textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: s(44), lineHeight: s(48), color }}>{result.outcome === 'win' ? t.win : result.outcome === 'loss' ? t.loss : t.draw}</KText>
        <KText numberOfLines={1} style={{ marginTop: s(2), fontFamily: fonts.bold, fontSize: s(16), color: '#D3E0F2' }}>{t.vs} {result.theirNick}</KText>
      </>
    );
    body = (
      <>
        <View style={{ alignSelf: 'stretch', flexDirection: 'row', marginTop: s(12) }}>
          <Column title={t.you} result={result.mine} highlight={result.outcome === 'win'} labels={labels} />
          <View style={{ width: 1, marginVertical: s(8), backgroundColor: 'rgba(120,170,230,0.25)' }} />
          <Column title={result.theirNick} result={result.theirs} highlight={result.outcome === 'loss'} labels={labels} />
        </View>
        {sameAnswers ? <KText style={{ marginTop: s(8), textAlign: 'center', fontFamily: fonts.semi, fontSize: s(14), lineHeight: s(19), color: '#8FB0D6' }}>{result.outcome === 'draw' ? t.drawNote : t.tiebreak}</KText> : null}
      </>
    );
  } else {
    head = (
      <>
        <KText style={{ fontSize: s(44) }}>⚔️</KText>
        <KText style={{ marginTop: s(4), textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: s(34), lineHeight: s(38), color: kk.yellow }}>{result.pool === 'user' ? t.sentUser : t.sentOpen}</KText>
      </>
    );
    body = (
      <>
        {mine ? (
          <View style={{ alignSelf: 'stretch', marginTop: s(10) }}>
            <KText style={{ textAlign: 'center', fontFamily: fonts.heavy, fontSize: s(13), letterSpacing: 0.8, color: '#8FB0D6' }}>{t.yourRound}</KText>
            <KText style={{ textAlign: 'center', fontFamily: fonts.condHeavy, fontSize: s(30), lineHeight: s(34), color: kk.white }}>{mine.correct} {t.answers} · {mine.points} {t.pts}</KText>
          </View>
        ) : null}
        <KText style={{ marginTop: s(10), textAlign: 'center', fontFamily: fonts.semi, fontSize: s(16), lineHeight: s(22), color: '#D3E0F2' }}>
          {result.pool === 'user' ? t.sentUserText(result.opponentNick ?? '') : result.pool === 'random' ? t.sentRandomText : t.sentCodeText}
        </KText>
        {result.pool === 'code' ? (
          <>
            <KText style={{ marginTop: s(8), fontFamily: fonts.condHeavy, fontSize: s(34), letterSpacing: 4, color: kk.yellow }}>{result.code}</KText>
            <Pressable onPress={() => { void Share.share({ message: t.shareText(result.code) }).catch(() => undefined); }} accessibilityRole="button" style={{ marginTop: s(6), height: s(38), paddingHorizontal: s(20), borderRadius: s(19), alignItems: 'center', justifyContent: 'center', backgroundColor: kk.yellowTop }}>
              <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(19), color: kk.navyText }}>{t.share}</KText>
            </Pressable>
          </>
        ) : null}
      </>
    );
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={[OVERLAY, { padding: s(22) }]}>
        <Pressable onPress={() => {}} style={{ width: '100%', maxWidth: s(420) }}>
          <KCard style={{ padding: s(20), alignItems: 'center', borderColor }}>
            {head}
            {body}
            <View style={{ alignSelf: 'stretch', marginTop: s(18) }}><YellowButton label={close} onPress={onClose} /></View>
          </KCard>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
