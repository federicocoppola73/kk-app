import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../theme/colors';
import type { SupportedLocale } from '../i18n/locales';
import { translations } from '../i18n/translations';
import ReportProblemModal from '../components/ReportProblemModal';
import PasswordInput from '../components/PasswordInput';
import appConfig from '../../app.json';
import { changeAccountPassword } from '../services/auth';

type Props = {
  locale: SupportedLocale;
  nickname: string;
  authUser: User;
  selectedLocale: SupportedLocale | null;
  onChangeLocale: (locale: SupportedLocale | null) => void;
  onBack: () => void;
};

const languages: { code: SupportedLocale | null; label: string; nativeLabel: string }[] = [
  { code: null, label: 'Automatic', nativeLabel: 'Automatica' },
  { code: 'it', label: 'Italiano', nativeLabel: 'Italiano' },
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'es', label: 'Español', nativeLabel: 'Español' },
  { code: 'fr', label: 'Français', nativeLabel: 'Français' },
  { code: 'de', label: 'Deutsch', nativeLabel: 'Deutsch' },
];

export default function SettingsScreen({ locale, nickname, authUser, selectedLocale, onChangeLocale, onBack }: Props) {
  const t = translations[locale];
  const [reportVisible, setReportVisible] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordMessageIsError, setPasswordMessageIsError] = useState(false);
  const passwordCopy = ({
    it: { section:'SICUREZZA', description:'Aggiorna la password del tuo account.', open:'CAMBIA PASSWORD', current:'PASSWORD ATTUALE', next:'NUOVA PASSWORD', confirm:'CONFERMA NUOVA PASSWORD', save:'AGGIORNA PASSWORD', success:'Password aggiornata correttamente.', mismatch:'Le nuove password non coincidono.', short:'La password deve contenere almeno 6 caratteri.', wrong:'La password attuale non è corretta.', generic:'Impossibile aggiornare la password. Riprova.' },
    en: { section:'SECURITY', description:'Update your account password.', open:'CHANGE PASSWORD', current:'CURRENT PASSWORD', next:'NEW PASSWORD', confirm:'CONFIRM NEW PASSWORD', save:'UPDATE PASSWORD', success:'Password updated successfully.', mismatch:'The new passwords do not match.', short:'Password must contain at least 6 characters.', wrong:'Current password is incorrect.', generic:'Unable to update password. Please try again.' },
    es: { section:'SEGURIDAD', description:'Actualiza la contraseña de tu cuenta.', open:'CAMBIAR CONTRASEÑA', current:'CONTRASEÑA ACTUAL', next:'NUEVA CONTRASEÑA', confirm:'CONFIRMAR NUEVA CONTRASEÑA', save:'ACTUALIZAR CONTRASEÑA', success:'Contraseña actualizada correctamente.', mismatch:'Las nuevas contraseñas no coinciden.', short:'La contraseña debe tener al menos 6 caracteres.', wrong:'La contraseña actual no es correcta.', generic:'No se pudo actualizar la contraseña. Inténtalo de nuevo.' },
    fr: { section:'SÉCURITÉ', description:'Mettez à jour le mot de passe de votre compte.', open:'CHANGER LE MOT DE PASSE', current:'MOT DE PASSE ACTUEL', next:'NOUVEAU MOT DE PASSE', confirm:'CONFIRMER LE NOUVEAU MOT DE PASSE', save:'METTRE À JOUR', success:'Mot de passe mis à jour.', mismatch:'Les nouveaux mots de passe ne correspondent pas.', short:'Le mot de passe doit contenir au moins 6 caractères.', wrong:'Le mot de passe actuel est incorrect.', generic:'Impossible de mettre à jour le mot de passe. Réessayez.' },
    de: { section:'SICHERHEIT', description:'Aktualisiere das Passwort deines Kontos.', open:'PASSWORT ÄNDERN', current:'AKTUELLES PASSWORT', next:'NEUES PASSWORT', confirm:'NEUES PASSWORT BESTÄTIGEN', save:'PASSWORT AKTUALISIEREN', success:'Passwort erfolgreich aktualisiert.', mismatch:'Die neuen Passwörter stimmen nicht überein.', short:'Das Passwort muss mindestens 6 Zeichen lang sein.', wrong:'Das aktuelle Passwort ist falsch.', generic:'Passwort konnte nicht aktualisiert werden. Bitte erneut versuchen.' },
  } as const)[locale];

  const submitPasswordChange = async () => {
    setPasswordMessage('');
    setPasswordMessageIsError(false);
    if (newPassword !== confirmNewPassword) {
      setPasswordMessage(passwordCopy.mismatch);
      setPasswordMessageIsError(true);
      return;
    }
    if (newPassword.length < 6) {
      setPasswordMessage(passwordCopy.short);
      setPasswordMessageIsError(true);
      return;
    }
    setPasswordBusy(true);
    try {
      await changeAccountPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordMessage(passwordCopy.success);
      setPasswordMessageIsError(false);
      setPasswordOpen(false);
    } catch (error) {
      const code = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';
      setPasswordMessage(code.includes('wrong-password') || code.includes('invalid-credential') ? passwordCopy.wrong : passwordCopy.generic);
      setPasswordMessageIsError(true);
    } finally {
      setPasswordBusy(false);
    }
  };
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Pressable onPress={onBack} style={styles.back}><Text style={styles.backText}>‹  {t.settingsBack}</Text></Pressable>
        <Text style={styles.eyebrow}>KIT & KICK</Text>
        <Text style={styles.title}>{t.settingsTitle}</Text>

        <Text style={styles.section}>{t.languageSection}</Text>
        <Text style={styles.description}>{t.languageDescription}</Text>
        <View style={styles.options}>
          {languages.map((language) => {
            const selected = selectedLocale === language.code;
            return (
              <Pressable key={language.code ?? 'auto'} onPress={() => onChangeLocale(language.code)} style={[styles.option, selected && styles.optionSelected]}>
                <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>{language.code === null ? ({it:'Automatica',en:'Automatic',es:'Automático',fr:'Automatique',de:'Automatisch'} as const)[locale] : language.nativeLabel}</Text>
                <Text style={styles.radio}>{selected ? '●' : '○'}</Text>
              </Pressable>
            );
          })}
        </View>
        {!authUser.isAnonymous && authUser.email && authUser.providerData.some((provider) => provider.providerId === 'password') ? (
          <View style={styles.comingSoon}>
            <Text style={styles.section}>{passwordCopy.section}</Text>
            <Text style={styles.description}>{passwordCopy.description}</Text>
            <Pressable onPress={() => setPasswordOpen((open) => !open)} style={styles.reportButton}>
              <Text style={styles.reportButtonText}>{passwordCopy.open}</Text>
            </Pressable>
            {passwordOpen ? (
              <View style={styles.passwordForm}>
                <PasswordInput value={currentPassword} onChangeText={setCurrentPassword} placeholder={passwordCopy.current} placeholderTextColor={colors.muted} style={styles.passwordInput} />
                <PasswordInput value={newPassword} onChangeText={setNewPassword} placeholder={passwordCopy.next} placeholderTextColor={colors.muted} style={styles.passwordInput} />
                <PasswordInput value={confirmNewPassword} onChangeText={setConfirmNewPassword} placeholder={passwordCopy.confirm} placeholderTextColor={colors.muted} style={styles.passwordInput} />
                <Pressable disabled={passwordBusy || !currentPassword || !newPassword || !confirmNewPassword} onPress={() => void submitPasswordChange()} style={[styles.reportButton, (passwordBusy || !currentPassword || !newPassword || !confirmNewPassword) && styles.passwordButtonDisabled]}>
                  <Text style={styles.reportButtonText}>{passwordBusy ? '…' : passwordCopy.save}</Text>
                </Pressable>
              </View>
            ) : null}
            {passwordMessage ? <Text style={[styles.passwordMessage, passwordMessageIsError && styles.passwordMessageError]}>{passwordMessage}</Text> : null}
          </View>
        ) : null}
        <View style={styles.comingSoon}>
          <Text style={styles.section}>{t.reportSection}</Text>
          <Text style={styles.description}>{t.reportSectionDescription}</Text>
          <Pressable onPress={() => setReportVisible(true)} style={styles.reportButton}><Text style={styles.reportButtonText}>{t.reportOpen}</Text></Pressable>
        </View>
        <View style={styles.comingSoon}>
          <Text style={styles.section}>{t.audioSection}</Text>
          <Text style={styles.description}>{t.audioComingSoon}</Text>
        </View>
        <Text style={styles.footer}>{t.slogan}</Text>
      </ScrollView>
      <ReportProblemModal visible={reportVisible} locale={locale} nickname={nickname} appVersion={appConfig.expo.version} onClose={() => setReportVisible(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.midnightNavy },
  container: { flexGrow: 1, padding: 22, paddingTop: (StatusBar.currentHeight ?? 0) + 12, paddingBottom: 56 },
  back: { alignSelf: 'flex-start', paddingVertical: 8, marginBottom: 24 },
  backText: { color: colors.iceBlue, fontSize: 14, fontWeight: '800' },
  eyebrow: { color: colors.iceBlue, fontSize: 10, fontWeight: '900', letterSpacing: 2 },
  title: { color: colors.white, fontSize: 30, fontWeight: '900', marginTop: 6, marginBottom: 28 },
  section: { color: colors.gold, fontSize: 13, fontWeight: '900', letterSpacing: 1 },
  description: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 7, marginBottom: 14 },
  options: { gap: 8 },
  option: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: '#29415D', backgroundColor: colors.surface, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optionSelected: { borderColor: colors.electricBlue, backgroundColor: '#142F4D' },
  optionLabel: { color: colors.white, fontSize: 13, fontWeight: '700' },
  optionLabelSelected: { color: colors.iceBlue },
  radio: { color: colors.iceBlue, fontSize: 18 },
  comingSoon: { marginTop: 30, padding: 16, borderRadius: 14, backgroundColor: '#102746', borderWidth: 1, borderColor: '#294968' },
  reportButton: { minHeight: 44, borderRadius: 11, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  reportButtonText: { color: colors.midnightNavy, fontSize: 12, fontWeight: '900' },
  passwordForm: { marginTop: 14, gap: 9 },
  passwordInput: { minHeight: 46, borderRadius: 10, borderWidth: 1, borderColor: '#29415D', backgroundColor: colors.surface, color: colors.white, paddingHorizontal: 12, fontSize: 12 },
  passwordButtonDisabled: { opacity: 0.5 },
  passwordMessage: { color: '#55D9A2', fontSize: 11, lineHeight: 16 },
  passwordMessageError: { color: '#FF9292' },
  footer: { color: colors.iceBlue, fontSize: 9, fontWeight: '900', letterSpacing: 1.2, textAlign: 'center', marginTop: 30, paddingTop: 20 },
});
