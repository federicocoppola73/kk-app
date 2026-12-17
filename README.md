# Kit & Kick — App

Mobile football quiz game built with React Native, Expo and TypeScript.

## Stack
- Expo SDK 58
- React Native 0.88
- React 19.3
- TypeScript

## Requirements
- Node.js 22.13 or newer
- npm
- Expo Go on your phone for a quick preview, if compatible with this SDK; otherwise use an Expo development build.

## Run locally

1. Install Node.js 22.13+ and npm on your computer.
2. Clone this repository:
   `git clone https://github.com/federicocoppola73/kk-app.git`
3. Enter the project folder:
   `cd kk-app`
4. Install dependencies:
   `npm install`
5. Start Expo:
   `npx expo start`
6. Follow the terminal instructions to open the app on a simulator or scan the QR code with the compatible Expo client on your phone. The phone and computer should be on the same network; if the network blocks local discovery, try `npx expo start --tunnel`.

Useful commands:
- `npm run typecheck` — run the TypeScript check.
- `npm run android` — start for Android.
- `npm run ios` — start for iOS (requires macOS for the iOS simulator).
- `npm run web` — start the web preview.

## Project structure
- `App.tsx` — application entry point.
- `src/screens/` — application screens.
- `src/theme/` — shared design tokens (`colors.ts` legacy palette, `kk.ts` palette, fonts and scaling of the Home / Sfide / Gioca UI).
- `src/components/kk/` — shared UI of the new screens (frame, tab bar, buttons, image registry). Illustrations live in `assets/ui/`.
- `src/data/challenges.ts` — types and **sample data** for the daily challenge and the weekly missions (any number of missions; replace with real data).
- `src/i18n/` — supported language configuration and UI translations.\n- The Home screen detects the device language with `expo-localization`; Italian and English UI translations are currently implemented. Other supported locales temporarily fall back to English.
- Game content lives in [kk-data](https://github.com/federicocoppola73/kk-data).

## Project rules
- Do not hardcode question catalogs in screen components.
- Keep UI strings translatable. Supported launch locales: `it`, `en`, `es`, `fr`, `de`.
- Resolve content assets through asset references; do not couple screens to GitHub raw URLs.
- Never put Firebase Admin credentials, private keys or secrets in the app.
- Scores and XP that affect leaderboards must be validated by a trusted backend.

## Current status
Home, Sfide and Gioca follow the approved mockup (`Mockup app quiz calcistico KIT & KICK.png`). The artwork in `assets/ui/` was cut from that mockup at low resolution: replace it with high-resolution exports keeping the same file names. Daily challenge, weekly missions and the "Oggi nel calcio" card still use sample/static data. The three screens pass `npm run typecheck` and were checked in a web preview against the mockup; they have not been tested on a physical device. Backend integration of challenges/missions is not implemented yet.

The four quiz modes (Player ID, Club ID, Stadium ID, Career Path), the end-of-round result and the Profile screen use the same visual style (shared components in `src/components/kk/quiz.tsx`). Quiz logic, scoring and result saving are unchanged; the quiz screens have no bottom tab bar so a round is not left by accident. Each question offers six answers in a two-column grid.

## Challenges and tournaments
- `src/data/challengeCatalog.ts` holds the catalogue of daily challenges and weekly missions; the ones of the day/week are picked by date, so nothing has to be updated by hand. Bonus XP is claimed once through `src/services/bonuses.ts`.
- Tournaments (`src/services/tournaments.ts`): the weekend tournament counts all points scored on Saturday and Sunday; the weekly one counts the 5 best rounds of each day (Monday-Sunday). Scores are written when a round is saved and read live by `TournamentScreen`. Prizes (100/50/20 XP) still have to be paid by a scheduled Cloud Function (Blaze plan) that recomputes the ranking from `users/{uid}/results`.
- After changing the rules in `firestore.rules`, publish them in the Firebase console.

## Accesso con Google e Apple

- **Google** (Android e iOS): usa `@react-native-google-signin/google-signin`, quindi **non funziona in Expo Go**: serve una build (`eas build --profile preview --platform android`). Variabile richiesta: `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (ID client OAuth di tipo *Web* del progetto Firebase). Su Android serve anche l'impronta SHA-1 della build registrata in Firebase (Impostazioni progetto → app Android). Su iPhone `app.json` contiene `iosUrlScheme` (REVERSED_CLIENT_ID dell’app iOS in Firebase) e il codice usa l’ID client iOS (`EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, con valore predefinito).
- **Apple** (solo iOS): `expo-apple-authentication`; il pulsante compare solo se disponibile. Serve il provider Apple attivo in Firebase Authentication e la capability "Sign in with Apple" sull'App ID `com.kitkick.app`.
- Un nuovo utente sceglie il nickname dopo l'accesso: il nome reale del provider non viene mai usato. Un ospite può collegare Google/Apple dal Profilo mantenendo progressi e UID.

## Duelli 1 contro 1 (fase 1)

- Collezione `duels/{codice}` (il codice di 8 caratteri è anche l'ID e si può condividere). Chi sfida gioca per primo: il duello viene creato solo a round finito. L'avversario ha 24 ore (+30 minuti per finire un round già aperto); se non risponde il duello è nullo. Le domande sono identiche grazie al seme condiviso (`src/utils/rng.ts`).
- Avversario: ricerca per nickname (invito diretto), "a caso" (primo giocatore registrato che accetta) o "con codice" (da condividere). Posta 20/30/40/50 XP, massimo 3 duelli al giorno tra le stesse due persone, solo account registrati.
- Vince chi ha più risposte corrette, poi più punti, altrimenti pareggio. Aprire il round e uscire senza finire conta come sconfitta.
- **Fase 2 (con Blaze, non ancora attiva)**: spostamento degli XP dal perdente al vincitore (mai sotto la soglia del livello), classifica duelli, notifiche push e chiusura automatica dei duelli scaduti. Finché `DUEL_XP_ENABLED` è `false` la posta è solo registrata.
- Dopo ogni modifica a `firestore.rules` vanno ripubblicate.

## Coach Path (quinta modalità)
Come Career Path, ma con le carriere degli allenatori (club e nazionali): si indovina il mister dalle squadre allenate, rivelate una alla volta.
- Dati in `src/data/coachPaths.ts` (21 allenatori di partenza): solo prima squadra, niente squadre B/giovanili né carriera da giocatore; `to: null` = incarico in corso; `national: true` mostra l'etichetta "Nazionale". Da ricontrollare e ampliare prima di ogni release (le carriere cambiano).
- La schermata è `CareerQuizScreen` con `variant="coach"` (wrapper `CoachQuizScreen`). Modalità `coach` presente in duelli, sfida del giorno, missioni settimanali (`coachCorrect`), statistiche e cronologia.
- **Regole Firestore da ripubblicare**: `firestore.rules` accetta ora `coach` tra le modalità dei risultati e dei duelli.

## Cloud Functions (fase 2)

Cartella `functions/` (Firebase, piano Blaze, regione `europe-west1`).
- `payTournamentPrizes`: ogni lunedì alle 00:05 (ora di Roma) premia i primi tre del weekend e della settimana appena conclusi (weekend 100/50/20 XP, settimana 250/125/50 XP). Sicura da rilanciare: il torneo viene segnato come pagato e ogni premio è un bonus `prize_<periodo>`.

Pubblicazione, dal PC: `npm --prefix functions install`, poi `firebase login` e `firebase deploy --only functions` (le regole: `firebase deploy --only firestore:rules`). Prova locale della logica: `npm --prefix functions test`.
- `settleDuelXp` (regione `europe-west8`, come il database): quando un duello passa a "concluso" sposta la posta (vincitore +posta, perdente −posta con minimo 0, pareggio nulla). I duelli scaduti non muovono XP. Va pubblicata prima di rilasciare l'app con `DUEL_XP_ENABLED = true`.
- `closeAbandonedDuels` (ogni 5 minuti): chi apre una sfida e non la finisce entro 30 minuti perde a tavolino (vince lo sfidante) e `settleDuelXp` sposta la posta. Chi non apre mai la sfida non perde nulla (duello scaduto).

## Badge e condivisione
- 15 badge (`src/data/badges.ts`). **Singoli** (oro, nessuna scritta del livello): Fischio d'inizio (primo quiz), Serie di 7 (7 giorni di fila). **A livelli** (bronzo/argento/oro): Cecchino (round da 10/10: 1/5/15), Duellante (duelli vinti: 5/15/30), Collezionista (album completati: 1/2/3), Round completati per modalità, tutti 5/20/50: Osservatore (Player ID), Presidente (Club ID), Cacciatore di stadi (Stadium ID), Detective (Career Path), Mister (Coach Path), Re delle coppe (Cup ID), Cronometrista (Chrono Player), Storico (Chrono Club & Stadium). Podi dei tornei, 5/10/20: Podio del weekend e Podio della settimana (tornei chiusi nei primi 3 posti: si contano i premi `users/{uid}/bonuses/prize_<periodo>` scritti da `payTournamentPrizes`, quindi servono le Cloud Functions attive). Soglie e immagini sono nello stesso file; immagini in `assets/ui/badges/` (i 7 badge più recenti si rigenerano con `python3 scripts/generate_badges.py`), testi in 5 lingue in `src/i18n/badgesCopy.ts` (il `{n}` diventa il traguardo del livello).
- Sblocco e avanzamento: `checkBadges()` (`src/services/badges.ts`) controlla i traguardi dopo ogni cambio di XP/punti, dopo il premio giornaliero e a ogni cambio schermata, mai durante un quiz. Ogni badge è un documento `users/{uid}/badges/{id}` = `{ level, unlockedAt }`; il livello può solo salire. Flusso lato app (non anti-cheat), come premio giornaliero e figurine.
- Il contatore dei badge (Profilo e schermata "I miei badge") conta i traguardi, non i badge: uno singolo vale 1, uno a livelli vale 3 (bronzo, argento, oro). Totale in `TOTAL_BADGE_LEVELS`, ottenuti con `badgeLevelsDone()` (`src/data/badges.ts`).
- Schermata "I miei badge" dal Profilo; finestra di festa allo sblocco e a ogni salita di livello.
- Condividi: la scheda verticale (`BadgeShareCard`) viene disegnata fuori schermo, catturata come PNG 1080 x 1920 con `react-native-view-shot` e condivisa con `expo-sharing`. Se la cattura o la condivisione di file non funzionano, si condivide solo il testo.
- Link nella scheda: `SHARE_URL` (`https://fcdeveloperapps.github.io/kitkick/`) è una pagina di reindirizzamento (sorgente in `web/index.html`, da pubblicare nel repo GitHub Pages `kitkick`, insieme ai marchi ufficiali `web/google-play-<lingua>.png` , `web/app-store-<lingua>.svg` e `web/icon.png`): iPhone → App Store, Android → Google Play. Il QR sulla scheda è l'immagine fissa `assets/ui/qr_kitkick.png` verso quell'indirizzo; va rigenerato se `SHARE_URL` cambia. **Da fare**: quando l'app è in produzione su Google Play, inserire il link in `ANDROID_URL` dentro `web/index.html`.
- **Regole Firestore da ripubblicare** (sezione `badges`) e **nuova build** (le due librerie sono native).

## Chrono (ordinare per anno)
- Due modalità nella schermata Gioca, in `src/screens/ChronoQuizScreen.tsx`, logica in `src/utils/chronology.ts`: **Chrono Player** (calciatori per anno di nascita) e **Chrono Club & Stadium** (club per anno di fondazione e stadi per anno di inaugurazione; ogni round è di un solo tipo, scelto in proporzione agli elementi non ancora visti).
- Un round = 4 carte da ordinare dalla più antica alla più recente, 3 tentativi (100/70/45 punti), 4 nel livello difficile (100/70/45/25), 10 round a partita con livelli 2 facilissimi, 3 facili, 3 medi, 2 difficili. Distanza in anni tra una carta e la successiva: facilissimo 15-60, facile 10-14, medio 6-9, difficile 3-5 (mai 0, la soluzione è sempre una). Notorietà (`fameTier`): facilissimo solo i più noti, facile anche i medi, medio e difficile tutti. Aiuti 50/50 (mostra due anni) e Risposta (blocca una carta).
- Dati: gli stessi scaricati per gli altri quiz (giocatori, club, stadi); nessun file nuovo. Carte già viste evitate (`seenItems`, modalità `chronoPlayer` e `chronoVenue`); quando non bastano più si riparte da capo. Con i dati attuali: oltre 300 partite per i calciatori, circa 40 per club e stadi prima di rivedere qualcosa.
- Risultato salvato come gli altri quiz con modalità `chrono-player` e `chrono-venue` (XP, punti, statistiche, badge Cronometrista e Storico 5/20/50 round); **esclusi dai tornei weekend e settimanale**. **Regole Firestore da ripubblicare** (modalità dei risultati e id dei due badge) e nuova build.

## Suoni e musica

- Effetti (`assets/audio/correct.wav`, `wrong.wav`, `badge.wav`, `card.wav`): risposta giusta/sbagliata (carta di esito di tutti i quiz), badge appena sbloccato (fanfara con boato di stadio), figurina del giorno. Musica (`music.wav`, loop di circa 19 s, 100 BPM, tonalita' maggiore): in tutte le schermate tranne i quiz, con dissolvenza in entrata e in uscita; l'elenco delle schermate senza musica e' `QUIZ_SCREENS` in `App.tsx`.
- Servizio: `src/services/sound.ts` (`playSound`, `setMusicWanted`, impostazioni salvate in AsyncStorage). In Impostazioni ci sono due interruttori (effetti e musica, testi in `src/i18n/soundCopy.ts`). Con il telefono in silenzioso non si sente nulla; la musica si ferma quando l'app va in background. Qualunque errore audio viene ignorato.
- I file si rigenerano con `python3 scripts/generate_audio.py` (numpy e scipy; tutto sintetizzato, nessun campione esterno, nessuna licenza da rispettare). Dipendenza: `expo-audio`, quindi per gli store serve una build nativa nuova (in Expo Go funziona).

## Titoli di livello
- Ogni fascia di livelli ha un titolo (1-5, 6-10, 11-30, 31-50, 51-70, 71-90, oltre 90) in `src/utils/levelTitle.ts`, nelle cinque lingue. Si calcola dal livello, non si salva su Firestore. Si vede nella Home (sopra gli XP) e nel Profilo (sopra la riga del livello). Toccando la scheda degli XP nella Home si apre il riepilogo `LevelsModal` con le fasce e gli XP totali per raggiungerle (calcolati da `levelStartXp`).
