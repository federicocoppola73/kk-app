import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

/**
 * Suoni e musica dell'app. Tutto e' facoltativo: qualunque errore audio viene ignorato e il gioco prosegue in silenzio.
 * - Effetti: risposta giusta/sbagliata, badge sbloccato, figurina ottenuta.
 * - Musica: in tutte le schermate tranne i quiz (la decide App.tsx con setMusicWanted).
 * Entrambi si spengono dalle Impostazioni; con il telefono in silenzioso non si sente nulla.
 * I file sono generati da scripts/generate_audio.py.
 */

const SETTINGS_KEY = '@kit-and-kick/sound-settings';

export type SoundSettings = { effects: boolean; music: boolean };
let settings: SoundSettings = { effects: true, music: true };

const EFFECTS = {
  correct: require('../../assets/audio/correct.wav'),
  wrong: require('../../assets/audio/wrong.wav'),
  badge: require('../../assets/audio/badge.wav'),
  card: require('../../assets/audio/card.wav'),
  levelup: require('../../assets/audio/levelup.wav'),
} as const;
export type SoundName = keyof typeof EFFECTS;
const MUSIC = require('../../assets/audio/music.wav');

const EFFECT_VOLUME = 0.85;
const MUSIC_VOLUME = 0.3;
const FADE_MS = 900;

const effectPlayers: Partial<Record<SoundName, AudioPlayer>> = {};
let musicPlayer: AudioPlayer | null = null;
let musicWanted = false;
let musicPlaying = false;
let fadeTimer: ReturnType<typeof setInterval> | null = null;
let ready: Promise<void> | null = null;
const listeners = new Set<(s: SoundSettings) => void>();

/** Legge le impostazioni salvate e prepara l'audio; si puo' chiamare piu' volte. */
export function initSound(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      try {
        const raw = await AsyncStorage.getItem(SETTINGS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<SoundSettings>;
          settings = { effects: parsed.effects !== false, music: parsed.music !== false };
        }
      } catch {
        // si usano i valori predefiniti
      }
      try {
        // Rispetta il tasto silenzioso e non interrompe la musica o i podcast che l'utente sta ascoltando.
        await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
      } catch {
        // niente audio, il gioco funziona uguale
      }
      listeners.forEach((l) => l(settings));
      applyMusic();
    })();
  }
  return ready;
}

export function getSoundSettings(): SoundSettings {
  return settings;
}

async function save() {
  listeners.forEach((l) => l(settings));
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // la scelta vale comunque finche' l'app e' aperta
  }
}

export async function setEffectsEnabled(value: boolean) {
  await initSound();
  settings = { ...settings, effects: value };
  await save();
}

export async function setMusicEnabled(value: boolean) {
  await initSound();
  settings = { ...settings, music: value };
  await save();
  applyMusic();
}

/** Hook per le Impostazioni: stato aggiornato degli interruttori. */
export function useSoundSettings(): SoundSettings {
  const [value, setValue] = useState<SoundSettings>(settings);
  useEffect(() => {
    void initSound();
    listeners.add(setValue);
    setValue(settings);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return value;
}

export function playSound(name: SoundName) {
  void (async () => {
    try {
      await initSound();
      if (!settings.effects) return;
      let player = effectPlayers[name];
      if (!player) {
        player = createAudioPlayer(EFFECTS[name]);
        player.volume = EFFECT_VOLUME;
        effectPlayers[name] = player;
      }
      await player.seekTo(0);
      player.play();
    } catch {
      // audio non disponibile: si va avanti senza
    }
  })();
}

function clearFade() {
  if (fadeTimer) {
    clearInterval(fadeTimer);
    fadeTimer = null;
  }
}

function fadeTo(player: AudioPlayer, target: number, done?: () => void) {
  clearFade();
  const from = player.volume;
  const steps = Math.max(1, Math.round(FADE_MS / 50));
  let i = 0;
  fadeTimer = setInterval(() => {
    i += 1;
    try {
      player.volume = from + (target - from) * (i / steps);
    } catch {
      clearFade();
      return;
    }
    if (i >= steps) {
      clearFade();
      done?.();
    }
  }, 50);
}

function applyMusic() {
  try {
    const shouldPlay = musicWanted && settings.music && AppState.currentState === 'active';
    if (shouldPlay) {
      if (!musicPlayer) {
        musicPlayer = createAudioPlayer(MUSIC);
        musicPlayer.loop = true;
        musicPlayer.volume = 0;
      }
      if (!musicPlaying) {
        musicPlaying = true;
        musicPlayer.play();
      }
      fadeTo(musicPlayer, MUSIC_VOLUME);
    } else if (musicPlayer && musicPlaying) {
      const player = musicPlayer;
      musicPlaying = false;
      fadeTo(player, 0, () => {
        // se nel frattempo e' ripartita non si ferma
        if (!musicPlaying) player.pause();
      });
    }
  } catch {
    // audio non disponibile
  }
}

/** Dice se in questa schermata deve suonare la musica; entra ed esce con una dissolvenza. */
export function setMusicWanted(wanted: boolean) {
  musicWanted = wanted;
  void initSound().then(applyMusic);
}

// In background la musica si ferma e riparte quando si torna nell'app.
AppState.addEventListener('change', () => applyMusic());
