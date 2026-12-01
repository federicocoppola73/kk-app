import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  linkWithCredential,
  signInWithCredential,
  signOut,
  type AuthCredential,
  signInAnonymously,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  reauthenticateWithCredential,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { ensureUserProfile, prepareGuestIdentity, setUserCountry } from './userProfile';

function makeGuestNickname() {
  return `Guest_${Math.floor(1000 + Math.random() * 9000)}`;
}

export async function continueAsGuest(): Promise<void> {
  const credential = await signInAnonymously(auth);
  await updateProfile(credential.user, { displayName: makeGuestNickname() });
  await ensureUserProfile(credential.user);
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  await ensureUserProfile(credential.user);
}

export async function registerWithEmail(
  email: string,
  nickname: string,
  password: string,
  countryCode: string | null = null,
  locale?: string,
): Promise<void> {
  const normalizedEmail = email.trim();
  const normalizedNickname = nickname.trim().normalize('NFKC').replace(/\s+/g, ' ');
  const normalizedCountry = countryCode?.trim().toUpperCase() || null;

  if (normalizedNickname.length < 3 || normalizedNickname.length > 24) {
    throw new Error('nickname-invalid-length');
  }
  if (/[\/\u0000-\u001F\u007F]/.test(normalizedNickname)) {
    throw new Error('nickname-invalid-characters');
  }
  if (normalizedCountry && !/^[A-Z]{2}$/.test(normalizedCountry)) {
    throw new Error('country-code-invalid');
  }

  const currentUser = auth.currentUser;

  // A signed-out user creates a real email/password account directly.
  // This avoids leaving an anonymous Firebase user behind when validation fails.
  if (!currentUser) {
    const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
    try {
      await updateProfile(credential.user, { displayName: normalizedNickname });
      await credential.user.getIdToken(true);
      // The nickname reservation and profile creation happen in one Firestore transaction.
      // If the nickname is taken, no profile/reservation is written.
      await ensureUserProfile(credential.user);
    } catch (error) {
      // Roll back the newly created Auth account if identity setup failed before
      // the profile was created. Never leave a half-registered Auth user behind.
      try {
        await deleteUser(credential.user);
      } catch (cleanupError) {
        console.warn('Unable to roll back incomplete account registration:', cleanupError);
      }
      throw error;
    }
    if (normalizedCountry) {
      await setUserCountry(credential.user.uid, normalizedCountry);
    }
    await sendVerificationBestEffort(credential.user, locale);
    return;
  }

  if (!currentUser.isAnonymous) {
    throw new Error('account-already-registered');
  }

  // Existing guest conversion: preserve the guest UID and link credentials.
  await prepareGuestIdentity(currentUser.uid, normalizedNickname);
  const credential = EmailAuthProvider.credential(normalizedEmail, password);
  const linked = await linkWithCredential(currentUser, credential);

  await updateProfile(linked.user, { displayName: normalizedNickname });
  await linked.user.getIdToken(true);
  await ensureUserProfile(linked.user);
  if (normalizedCountry) {
    await setUserCountry(linked.user.uid, normalizedCountry);
  }
  await sendVerificationBestEffort(linked.user, locale);
}

/** Sends the confirmation email; a failure here must never undo a successful registration. */
async function sendVerificationBestEffort(user: User, locale?: string): Promise<void> {
  try {
    if (locale) auth.languageCode = locale;
    await sendEmailVerification(user);
  } catch (error) {
    console.warn('Unable to send verification email:', error);
  }
}

/** Re-sends the confirmation email to the signed-in account. */
export async function resendVerificationEmail(locale: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.isAnonymous || !user.email) throw new Error('verification-account-unavailable');
  auth.languageCode = locale;
  await sendEmailVerification(user);
}

/** Reloads the account from Firebase and returns whether the email is now confirmed. */
export async function refreshEmailVerified(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || user.isAnonymous) return false;
  await user.reload();
  if (user.emailVerified) await user.getIdToken(true);
  return user.emailVerified;
}


/** Changes the password for the signed-in email/password account. */
export async function changeAccountPassword(currentPassword: string, newPassword: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.isAnonymous || !user.email) throw new Error('password-account-unavailable');
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPassword);
}

/** Sends Firebase's password reset email without revealing whether the address exists. */
export async function sendPasswordReset(email: string, locale: string): Promise<void> {
  // Firebase picks the email template language from auth.languageCode (it, en, es, fr, de).
  auth.languageCode = locale;
  await sendPasswordResetEmail(auth, email.trim());
}


// ---------------------------------------------------------------------------
// Accesso con Google / Apple
// ---------------------------------------------------------------------------

let socialProfilePending = false;

/** Vero mentre un nuovo utente Google/Apple sta scegliendo il nickname: l'app non deve creargli il profilo da sola. */
export function isSocialProfilePending(): boolean {
  return socialProfilePending;
}

function cleanNicknameInput(input: string): string {
  const nickname = input.trim().normalize('NFKC').replace(/\s+/g, ' ');
  if (nickname.length < 3 || nickname.length > 24) throw new Error('nickname-invalid-length');
  if (/[\/\u0000-\u001F\u007F]/.test(nickname)) throw new Error('nickname-invalid-characters');
  return nickname;
}

function suggestNickname(displayName: string | null): string {
  const first = (displayName ?? '').trim().split(/\s+/)[0] ?? '';
  return first.length >= 3 ? first.slice(0, 24) : '';
}

/**
 * Accede con una credenziale Google/Apple. Se l'account ha già un profilo entra direttamente;
 * se è nuovo, il nome reale del provider viene scartato e servirà scegliere il nickname.
 */
export async function signInWithSocialCredential(credential: AuthCredential): Promise<{ needsProfile: boolean; suggestion: string }> {
  socialProfilePending = true;
  try {
    const { user } = await signInWithCredential(auth, credential);
    const profile = await getDoc(doc(db, 'users', user.uid));
    if (profile.exists()) {
      socialProfilePending = false;
      return { needsProfile: false, suggestion: '' };
    }
    const suggestion = suggestNickname(user.displayName);
    await updateProfile(user, { displayName: null });
    return { needsProfile: true, suggestion };
  } catch (error) {
    socialProfilePending = false;
    throw error;
  }
}

/** Secondo passo per un nuovo utente Google/Apple: nickname e nazionalità, poi si crea il profilo. */
export async function completeSocialProfile(nicknameInput: string, countryCode: string | null): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.isAnonymous) throw new Error('social-session-missing');
  const nickname = cleanNicknameInput(nicknameInput);
  const country = countryCode?.trim().toUpperCase() || null;
  if (country && !/^[A-Z]{2}$/.test(country)) throw new Error('country-code-invalid');
  try {
    await updateProfile(user, { displayName: nickname });
    await user.getIdToken(true);
    await ensureUserProfile(user);
  } catch (error) {
    // Nessun profilo a metà: al prossimo avvio l'app non deve riprovare in automatico.
    try { await updateProfile(user, { displayName: null }); } catch { /* ignorato */ }
    throw error;
  }
  if (country) await setUserCountry(user.uid, country);
  socialProfilePending = false;
}

/** L'utente rinuncia alla scelta del nickname: si esce e si torna alla schermata iniziale. */
export async function cancelSocialSignup(): Promise<void> {
  socialProfilePending = false;
  await signOut(auth);
}

/** Collega Google/Apple a un account ospite mantenendo UID, progressi e risultati. */
export async function linkSocialToGuest(credential: AuthCredential, nicknameInput: string, countryCode: string | null): Promise<void> {
  const current = auth.currentUser;
  if (!current || !current.isAnonymous) throw new Error('account-already-registered');
  const nickname = cleanNicknameInput(nicknameInput);
  const country = countryCode?.trim().toUpperCase() || null;
  if (country && !/^[A-Z]{2}$/.test(country)) throw new Error('country-code-invalid');
  await prepareGuestIdentity(current.uid, nickname);
  const linked = await linkWithCredential(current, credential);
  await updateProfile(linked.user, { displayName: nickname });
  await linked.user.getIdToken(true);
  await ensureUserProfile(linked.user);
  if (country) await setUserCountry(linked.user.uid, country);
}
