import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { kk, fonts, useS } from '../../theme/kk';
import type { SupportedLocale } from '../../i18n/locales';
import { accountKind, deleteMyAccount } from '../../services/deleteAccount';
import { auth } from '../../services/firebase';
import PasswordInput from '../PasswordInput';
import { KCard } from './quiz';
import { KText } from './parts';

const TEXT = {
  it: {
    open: 'ELIMINA IL MIO ACCOUNT', title: 'ELIMINA ACCOUNT',
    intro: 'Stai per eliminare definitivamente il tuo account. Questa operazione non si può annullare.',
    list: ['Profilo, nickname, XP, livello e punti', 'Cronologia delle partite, bonus e aiuti', 'Posizioni in classifica e nei tornei', 'Duelli in corso (quelli conclusi restano senza il tuo nome)'],
    guestNote: 'Account ospite: i dati di questo dispositivo verranno eliminati.',
    passwordLabel: 'Per confermare, inserisci la tua password', socialNote: 'Per confermare dovrai accedere di nuovo con il tuo account.',
    confirm: 'ELIMINA DEFINITIVAMENTE', cancel: 'ANNULLA', working: 'Eliminazione in corso…',
    wrongPassword: 'Password non corretta.', network: 'Connessione assente. Controlla Internet e riprova.', recent: 'Per sicurezza esci, accedi di nuovo e riprova.', generic: 'Eliminazione non riuscita. Riprova tra poco.',
  },
  en: {
    open: 'DELETE MY ACCOUNT', title: 'DELETE ACCOUNT',
    intro: 'You are about to permanently delete your account. This cannot be undone.',
    list: ['Profile, nickname, XP, level and points', 'Match history, bonuses and hints', 'Leaderboard and tournament rankings', 'Open duels (finished ones stay without your name)'],
    guestNote: 'Guest account: the data of this device will be deleted.',
    passwordLabel: 'To confirm, enter your password', socialNote: 'To confirm you will need to sign in again with your account.',
    confirm: 'DELETE PERMANENTLY', cancel: 'CANCEL', working: 'Deleting…',
    wrongPassword: 'Incorrect password.', network: 'No connection. Check the Internet and try again.', recent: 'For security, sign out, sign in again and retry.', generic: 'Deletion failed. Please try again shortly.',
  },
  es: {
    open: 'ELIMINAR MI CUENTA', title: 'ELIMINAR CUENTA',
    intro: 'Vas a eliminar tu cuenta de forma permanente. Esta acción no se puede deshacer.',
    list: ['Perfil, apodo, XP, nivel y puntos', 'Historial de partidas, bonificaciones y ayudas', 'Posiciones en clasificaciones y torneos', 'Duelos abiertos (los terminados se conservan sin tu nombre)'],
    guestNote: 'Cuenta de invitado: se eliminarán los datos de este dispositivo.',
    passwordLabel: 'Para confirmar, introduce tu contraseña', socialNote: 'Para confirmar tendrás que volver a iniciar sesión con tu cuenta.',
    confirm: 'ELIMINAR DEFINITIVAMENTE', cancel: 'CANCELAR', working: 'Eliminando…',
    wrongPassword: 'Contraseña incorrecta.', network: 'Sin conexión. Comprueba Internet e inténtalo de nuevo.', recent: 'Por seguridad, cierra sesión, vuelve a entrar e inténtalo de nuevo.', generic: 'No se pudo eliminar. Inténtalo de nuevo en breve.',
  },
  fr: {
    open: 'SUPPRIMER MON COMPTE', title: 'SUPPRIMER LE COMPTE',
    intro: 'Vous allez supprimer définitivement votre compte. Cette action est irréversible.',
    list: ['Profil, pseudonyme, XP, niveau et points', 'Historique des parties, bonus et aides', 'Positions aux classements et aux tournois', 'Duels en cours (ceux terminés restent sans votre nom)'],
    guestNote: 'Compte invité : les données de cet appareil seront supprimées.',
    passwordLabel: 'Pour confirmer, saisissez votre mot de passe', socialNote: 'Pour confirmer, vous devrez vous reconnecter avec votre compte.',
    confirm: 'SUPPRIMER DÉFINITIVEMENT', cancel: 'ANNULER', working: 'Suppression en cours…',
    wrongPassword: 'Mot de passe incorrect.', network: 'Connexion indisponible. Vérifiez Internet et réessayez.', recent: 'Par sécurité, déconnectez-vous, reconnectez-vous et réessayez.', generic: 'Échec de la suppression. Réessayez dans un instant.',
  },
  de: {
    open: 'MEIN KONTO LÖSCHEN', title: 'KONTO LÖSCHEN',
    intro: 'Du bist dabei, dein Konto endgültig zu löschen. Das kann nicht rückgängig gemacht werden.',
    list: ['Profil, Spitzname, XP, Level und Punkte', 'Spielverlauf, Boni und Hilfen', 'Platzierungen in Ranglisten und Turnieren', 'Offene Duelle (beendete bleiben ohne deinen Namen)'],
    guestNote: 'Gastkonto: Die Daten dieses Geräts werden gelöscht.',
    passwordLabel: 'Gib zur Bestätigung dein Passwort ein', socialNote: 'Zur Bestätigung musst du dich erneut mit deinem Konto anmelden.',
    confirm: 'ENDGÜLTIG LÖSCHEN', cancel: 'ABBRECHEN', working: 'Wird gelöscht…',
    wrongPassword: 'Falsches Passwort.', network: 'Keine Verbindung. Prüfe das Internet und versuche es erneut.', recent: 'Melde dich aus Sicherheitsgründen ab, wieder an und versuche es erneut.', generic: 'Löschen fehlgeschlagen. Bitte gleich noch einmal versuchen.',
  },
} as const;

export const deleteAccountLabel = (locale: SupportedLocale) => TEXT[locale].open;

export function DeleteAccountModal({ locale, onClose }: { locale: SupportedLocale; onClose: () => void }) {
  const s = useS();
  const t = TEXT[locale];
  const kind = auth.currentUser ? accountKind(auth.currentUser) : 'guest';
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const messageFor = (reason: unknown) => {
    const code = typeof reason === 'object' && reason !== null && 'code' in reason ? String((reason as { code: unknown }).code) : '';
    const message = reason instanceof Error ? reason.message : '';
    if (code.includes('wrong-password') || code.includes('invalid-credential') || message === 'delete-password-required') return t.wrongPassword;
    if (code.includes('network-request-failed')) return t.network;
    if (code.includes('requires-recent-login')) return t.recent;
    return t.generic;
  };

  const confirm = async () => {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      await deleteMyAccount(password);
      // L'utente non esiste più: l'app torna da sola alla schermata di accesso.
    } catch (reason) {
      if (reason instanceof Error && reason.message === 'delete-cancelled') { setBusy(false); return; }
      const detail = reason as { code?: string; message?: string };
      const tech = [detail?.code, detail?.message].filter(Boolean).join(' · ').slice(0, 140);
      setError(`${messageFor(reason)}${tech ? `\n(${tech})` : ''}`);
      setBusy(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={busy ? () => undefined : onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(2,10,24,0.82)', justifyContent: 'center', padding: s(22) }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
          <KCard style={{ padding: s(20), borderColor: 'rgba(255,106,95,0.7)' }}>
            <KText style={{ textAlign: 'center', fontSize: s(38) }}>⚠️</KText>
            <KText style={{ marginTop: s(4), textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: s(30), lineHeight: s(34), color: '#FF6A5F' }}>{t.title}</KText>
            <KText style={{ marginTop: s(10), textAlign: 'center', fontFamily: fonts.semi, fontSize: s(16), lineHeight: s(22), color: '#D3E0F2' }}>{t.intro}</KText>
            <View style={{ marginTop: s(12), gap: s(5) }}>
              {t.list.map((line) => (
                <KText key={line} style={{ fontFamily: fonts.semi, fontSize: s(15), lineHeight: s(20), color: '#B9CCE6' }}>•  {line}</KText>
              ))}
            </View>
            {kind === 'guest' ? <KText style={{ marginTop: s(10), fontFamily: fonts.semi, fontSize: s(14), color: '#8FB0D6' }}>{t.guestNote}</KText> : null}
            {kind === 'password' ? (
              <View style={{ marginTop: s(14) }}>
                <KText style={{ marginBottom: s(6), fontFamily: fonts.bold, fontSize: s(14), color: '#8FB0D6' }}>{t.passwordLabel}</KText>
                <PasswordInput
                  value={password}
                  onChangeText={setPassword}
                  editable={!busy}
                  style={{ height: s(46), borderRadius: s(14), borderWidth: 1, borderColor: 'rgba(96,150,215,0.45)', backgroundColor: 'rgba(4,28,60,0.8)', paddingHorizontal: s(14), color: kk.white, fontFamily: fonts.semi, fontSize: s(16) }}
                />
              </View>
            ) : null}
            {kind === 'google' || kind === 'apple' ? <KText style={{ marginTop: s(10), fontFamily: fonts.semi, fontSize: s(14), color: '#8FB0D6' }}>{t.socialNote}</KText> : null}
            {error ? <KText style={{ marginTop: s(10), fontFamily: fonts.bold, fontSize: s(15), color: '#FF6A5F', textAlign: 'center' }}>{error}</KText> : null}
            <Pressable
              onPress={() => void confirm()}
              disabled={busy || (kind === 'password' && !password)}
              accessibilityRole="button"
              style={({ pressed }) => ({ marginTop: s(16), height: s(50), borderRadius: s(25), backgroundColor: '#E5322D', alignItems: 'center', justifyContent: 'center', opacity: busy || (kind === 'password' && !password) ? 0.5 : pressed ? 0.85 : 1 })}
            >
              {busy ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: s(8) }}>
                  <ActivityIndicator color="#fff" />
                  <KText style={{ fontFamily: fonts.bold, fontSize: s(16), color: '#fff' }}>{t.working}</KText>
                </View>
              ) : (
                <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(24), color: '#fff' }}>{t.confirm}</KText>
              )}
            </Pressable>
            {!busy ? (
              <Pressable onPress={onClose} accessibilityRole="button" style={{ alignItems: 'center', paddingTop: s(14), paddingBottom: s(2) }}>
                <KText style={{ fontFamily: fonts.bold, fontSize: s(16), color: '#55B8FF', textTransform: 'uppercase' }}>{t.cancel}</KText>
              </Pressable>
            ) : null}
          </KCard>
        </ScrollView>
      </View>
    </Modal>
  );
}
