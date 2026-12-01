/** Controllo di formato email: qualcosa@dominio.estensione, senza spazi. */
export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(value.trim());
}

export const MIN_PASSWORD_LENGTH = 6;
