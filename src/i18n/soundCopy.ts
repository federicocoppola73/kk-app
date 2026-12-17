import type { SupportedLocale } from './locales';

/** Testi della sezione "Suoni e musica" nelle Impostazioni. */
export const soundCopy: Record<SupportedLocale, { section: string; description: string; effects: string; effectsHint: string; music: string; musicHint: string }> = {
  it: { section: 'SUONI E MUSICA', description: 'Con il telefono in silenzioso non si sente nulla.', effects: 'Effetti sonori', effectsHint: 'Risposte giuste e sbagliate, badge e figurine', music: 'Musica', musicHint: 'Ovunque tranne durante i quiz' },
  en: { section: 'SOUND AND MUSIC', description: 'Nothing plays while your phone is on silent.', effects: 'Sound effects', effectsHint: 'Right and wrong answers, badges and cards', music: 'Music', musicHint: 'Everywhere except during quizzes' },
  es: { section: 'SONIDOS Y MÚSICA', description: 'Con el teléfono en silencio no se oye nada.', effects: 'Efectos de sonido', effectsHint: 'Respuestas correctas e incorrectas, insignias y cromos', music: 'Música', musicHint: 'En todas partes salvo durante los quiz' },
  fr: { section: 'SONS ET MUSIQUE', description: 'Rien ne joue quand le téléphone est en mode silencieux.', effects: 'Effets sonores', effectsHint: 'Bonnes et mauvaises réponses, badges et vignettes', music: 'Musique', musicHint: 'Partout sauf pendant les quiz' },
  de: { section: 'TÖNE UND MUSIK', description: 'Im Stummmodus des Telefons ist nichts zu hören.', effects: 'Soundeffekte', effectsHint: 'Richtige und falsche Antworten, Abzeichen und Karten', music: 'Musik', musicHint: 'Überall außer während der Quiz' },
};
