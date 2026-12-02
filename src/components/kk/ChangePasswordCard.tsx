import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { kk, fonts, useS } from '../../theme/kk';
import type { SupportedLocale } from '../../i18n/locales';
import { changeAccountPassword } from '../../services/auth';
import PasswordInput from '../PasswordInput';
import { KCard } from './quiz';
import { KText } from './parts';

const COPY = {
    it: { section:'SICUREZZA', description:'Aggiorna la password del tuo account.', open:'CAMBIA PASSWORD', current:'PASSWORD ATTUALE', next:'NUOVA PASSWORD', confirm:'CONFERMA NUOVA PASSWORD', save:'AGGIORNA PASSWORD', success:'Password aggiornata correttamente.', mismatch:'Le nuove password non coincidono.', short:'La password deve contenere almeno 6 caratteri.', wrong:'La password attuale non è corretta.', generic:'Impossibile aggiornare la password. Riprova.' },
    en: { section:'SECURITY', description:'Update your account password.', open:'CHANGE PASSWORD', current:'CURRENT PASSWORD', next:'NEW PASSWORD', confirm:'CONFIRM NEW PASSWORD', save:'UPDATE PASSWORD', success:'Password updated successfully.', mismatch:'The new passwords do not match.', short:'Password must contain at least 6 characters.', wrong:'Current password is incorrect.', generic:'Unable to update password. Please try again.' },
    es: { section:'SEGURIDAD', description:'Actualiza la contraseña de tu cuenta.', open:'CAMBIAR CONTRASEÑA', current:'CONTRASEÑA ACTUAL', next:'NUEVA CONTRASEÑA', confirm:'CONFIRMAR NUEVA CONTRASEÑA', save:'ACTUALIZAR CONTRASEÑA', success:'Contraseña actualizada correctamente.', mismatch:'Las nuevas contraseñas no coinciden.', short:'La contraseña debe tener al menos 6 caracteres.', wrong:'La contraseña actual no es correcta.', generic:'No se pudo actualizar la contraseña. Inténtalo de nuevo.' },
    fr: { section:'SÉCURITÉ', description:'Mettez à jour le mot de passe de votre compte.', open:'CHANGER LE MOT DE PASSE', current:'MOT DE PASSE ACTUEL', next:'NOUVEAU MOT DE PASSE', confirm:'CONFIRMER LE NOUVEAU MOT DE PASSE', save:'METTRE À JOUR', success:'Mot de passe mis à jour.', mismatch:'Les nouveaux mots de passe ne correspondent pas.', short:'Le mot de passe doit contenir au moins 6 caractères.', wrong:'Le mot de passe actuel est incorrect.', generic:'Impossible de mettre à jour le mot de passe. Réessayez.' },
    de: { section:'SICHERHEIT', description:'Aktualisiere das Passwort deines Kontos.', open:'PASSWORT ÄNDERN', current:'AKTUELLES PASSWORT', next:'NEUES PASSWORT', confirm:'NEUES PASSWORT BESTÄTIGEN', save:'PASSWORT AKTUALISIEREN', success:'Passwort erfolgreich aktualisiert.', mismatch:'Die neuen Passwörter stimmen nicht überein.', short:'Das Passwort muss mindestens 6 Zeichen lang sein.', wrong:'Das aktuelle Passwort ist falsch.', generic:'Passwort konnte nicht aktualisiert werden. Bitte erneut versuchen.' },
  } as const;

/** Cambio password (solo account con email e password), mostrato nel Profilo. */
export function ChangePasswordCard({ locale }: { locale: SupportedLocale }) {
  const s = useS();
  const t = COPY[locale];
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const disabled = busy || !current || !next || !confirm;
  const input = { height: s(46), borderRadius: s(14), borderWidth: 1, borderColor: 'rgba(96,150,215,0.45)', backgroundColor: 'rgba(4,28,60,0.8)', paddingHorizontal: s(14), color: kk.white, fontFamily: fonts.semi, fontSize: s(16) } as const;

  const submit = async () => {
    setMessage(''); setIsError(false);
    if (next !== confirm) { setMessage(t.mismatch); setIsError(true); return; }
    if (next.length < 6) { setMessage(t.short); setIsError(true); return; }
    setBusy(true);
    try {
      await changeAccountPassword(current, next);
      setCurrent(''); setNext(''); setConfirm('');
      setMessage(t.success); setIsError(false); setOpen(false);
    } catch (reason) {
      const code = typeof reason === 'object' && reason !== null && 'code' in reason ? String((reason as { code: unknown }).code) : '';
      setMessage(code.includes('wrong-password') || code.includes('invalid-credential') ? t.wrong : t.generic);
      setIsError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KCard style={{ marginHorizontal: s(15), marginTop: s(10), padding: s(14) }}>
      <KText style={{ fontFamily: fonts.heavy, fontSize: s(14), letterSpacing: 0.8, color: '#8FB0D6' }}>{t.section}</KText>
      <KText style={{ marginTop: s(4), fontFamily: fonts.semi, fontSize: s(14), color: '#B9CCE6' }}>{t.description}</KText>
      <Pressable onPress={() => setOpen((v) => !v)} accessibilityRole="button" style={{ marginTop: s(10), height: s(42), borderRadius: s(21), borderWidth: 1, borderColor: 'rgba(85,184,255,0.7)', alignItems: 'center', justifyContent: 'center' }}>
        <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(19), color: '#55B8FF' }}>{t.open}</KText>
      </Pressable>
      {open ? (
        <View style={{ marginTop: s(10), gap: s(9) }}>
          <PasswordInput value={current} onChangeText={setCurrent} placeholder={t.current} placeholderTextColor="#7186A1" style={input} />
          <PasswordInput value={next} onChangeText={setNext} placeholder={t.next} placeholderTextColor="#7186A1" style={input} />
          <PasswordInput value={confirm} onChangeText={setConfirm} placeholder={t.confirm} placeholderTextColor="#7186A1" style={input} />
          <Pressable disabled={disabled} onPress={() => void submit()} accessibilityRole="button" style={{ height: s(44), borderRadius: s(22), backgroundColor: kk.yellow, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.5 : 1 }}>
            <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(20), color: kk.navyText }}>{busy ? '…' : t.save}</KText>
          </Pressable>
        </View>
      ) : null}
      {message ? <KText style={{ marginTop: s(8), fontFamily: fonts.bold, fontSize: s(14), color: isError ? '#FF6A5F' : kk.green }}>{message}</KText> : null}
    </KCard>
  );
}
