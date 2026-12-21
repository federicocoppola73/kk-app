import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { kk, fonts, useS } from '../../theme/kk';
import { kkCopy } from '../../i18n/kkCopy';
import type { SupportedLocale } from '../../i18n/locales';
import { levelFromXp } from '../../utils/level';
import { levelTier, levelTierTitle } from '../../utils/levelTitle';
import { playSound } from '../../services/sound';
import { YellowButton } from './quiz';
import { KText, Art } from './parts';
import { img } from './images';

export type Celebration = { level: number; tier: number; tierUp: boolean };

const storageKey = (uid: string) => `kk:celebratedLevel:${uid}`;

/**
 * Osserva gli XP e, quando il livello sale, prepara la celebrazione (piu' grande se cambia la fascia/titolo).
 * Al primo caricamento senza valore salvato si memorizza il livello senza festeggiare.
 */
export function useLevelCelebration(uid: string | null | undefined, xp: number | null | undefined) {
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  useEffect(() => {
    if (!uid || xp == null) return;
    let cancelled = false;
    const level = levelFromXp(xp);
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(storageKey(uid));
        const previous = raw ? parseInt(raw, 10) : NaN;
        if (cancelled) return;
        if (!Number.isFinite(previous)) { await AsyncStorage.setItem(storageKey(uid), String(level)); return; }
        if (level > previous) {
          await AsyncStorage.setItem(storageKey(uid), String(level));
          if (cancelled) return;
          setCelebration({ level, tier: levelTier(level), tierUp: levelTier(level) > levelTier(previous) });
        } else if (level < previous) {
          await AsyncStorage.setItem(storageKey(uid), String(level));
        }
      } catch {
        // senza storage niente festa: meglio che sbagliare
      }
    })();
    return () => { cancelled = true; };
  }, [uid, xp]);
  return { celebration, dismiss: () => setCelebration(null) };
}

const CONFETTI_COLORS = ['#FFD21F', '#FFFFFF', '#4FC3FF', '#7BE86D', '#FF6B8B', '#FFA43B'];

function Confetti({ index, count, spread, size }: { index: number; count: number; spread: number; size: number }) {
  const t = useSharedValue(0);
  const seed = useMemo(() => {
    const r = (n: number) => { const x = Math.sin((index + 1) * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
    const angle = (index / count) * Math.PI * 2 + r(1) * 0.6;
    return { angle, speed: 0.55 + r(2) * 0.45, rot: (r(3) - 0.5) * 900, w: size * (0.5 + r(4) * 0.6), h: size * (0.9 + r(5) * 0.9), color: CONFETTI_COLORS[index % CONFETTI_COLORS.length], delay: r(6) * 220, round: r(7) > 0.6 };
  }, [index, count, size]);
  useEffect(() => {
    t.value = withDelay(seed.delay, withTiming(1, { duration: 1900, easing: Easing.out(Easing.quad) }));
    return () => cancelAnimation(t);
  }, [t, seed.delay]);
  const style = useAnimatedStyle(() => {
    const p = t.value;
    const dist = spread * seed.speed * p;
    return {
      opacity: p === 0 ? 0 : interpolate(p, [0, 0.08, 0.75, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: Math.cos(seed.angle) * dist },
        { translateY: Math.sin(seed.angle) * dist * 0.85 + p * p * spread * 0.9 },
        { rotate: `${seed.rot * p}deg` },
      ],
    };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: seed.w, height: seed.h, backgroundColor: seed.color, borderRadius: seed.round ? seed.w : 2 }, style]} />;
}

function Ring({ delay, size, color }: { delay: number; size: number; color: string }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration: 1900, easing: Easing.out(Easing.cubic) }), -1, false));
    return () => cancelAnimation(t);
  }, [t, delay]);
  const style = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0, 0.15, 1], [0, 0.7, 0]), transform: [{ scale: interpolate(t.value, [0, 1], [0.35, 1.6]) }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: color }, style]} />;
}

function Rays({ size, color }: { size: number; color: string }) {
  const rot = useSharedValue(0);
  useEffect(() => {
    rot.value = withRepeat(withTiming(360, { duration: 14000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(rot);
  }, [rot]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value}deg` }] }));
  const rays = Array.from({ length: 12 }, (_, i) => i);
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, alignItems: 'center', justifyContent: 'center', opacity: 0.22 }, style]}>
      {rays.map((i) => (
        <View key={i} style={{ position: 'absolute', width: size, height: size, alignItems: 'center', transform: [{ rotate: `${i * 30}deg` }] }}>
          <View style={{ width: size * 0.07, height: size * 0.5, backgroundColor: color, borderRadius: size }} />
        </View>
      ))}
    </Animated.View>
  );
}

/** Numero che "scatta" dal vecchio al nuovo valore con un rimbalzo. */
function PopNumber({ value, size, delay }: { value: number; size: number; delay: number }) {
  const sc = useSharedValue(0);
  useEffect(() => {
    sc.value = withDelay(delay, withSequence(withSpring(1.45, { damping: 7, stiffness: 160 }), withSpring(1, { damping: 9, stiffness: 140 })));
    return () => cancelAnimation(sc);
  }, [sc, delay, value]);
  const style = useAnimatedStyle(() => ({ opacity: sc.value > 0 ? 1 : 0, transform: [{ scale: sc.value }] }));
  return <Animated.Text style={[{ fontFamily: fonts.condHeavyItalic, fontSize: size, lineHeight: size * 1.05, color: kk.white, textAlign: 'center', includeFontPadding: false, textShadowColor: 'rgba(0,10,30,0.85)', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 6 }, style]}>{value}</Animated.Text>;
}

export default function LevelUpCelebration({ celebration, locale, onClose }: { celebration: Celebration; locale: SupportedLocale; onClose: () => void }) {
  const s = useS();
  const t = kkCopy[locale];
  const big = celebration.tierUp;
  const shield = useSharedValue(0);
  const wobble = useSharedValue(0);
  const text = useSharedValue(0);
  const title = useSharedValue(0);
  const float = useSharedValue(0);

  useEffect(() => {
    playSound('levelup');
    shield.value = withSpring(1, { damping: 7, stiffness: 120, mass: 0.9 });
    wobble.value = withDelay(350, withSequence(withTiming(-8, { duration: 90 }), withTiming(8, { duration: 130 }), withTiming(-5, { duration: 110 }), withTiming(0, { duration: 100 })));
    text.value = withDelay(250, withTiming(1, { duration: 450, easing: Easing.out(Easing.back(2)) }));
    title.value = withDelay(big ? 900 : 600, withSpring(1, { damping: 9, stiffness: 110 }));
    float.value = withDelay(1200, withRepeat(withSequence(withTiming(-s(5), { duration: 1100, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.quad) })), -1, false));
    return () => { [shield, wobble, text, title, float].forEach(cancelAnimation); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shieldStyle = useAnimatedStyle(() => ({
    opacity: interpolate(shield.value, [0, 0.2], [0, 1], 'clamp'),
    transform: [{ translateY: float.value }, { scale: interpolate(shield.value, [0, 1], [0.1, 1]) }, { rotate: `${wobble.value}deg` }],
  }));
  const headStyle = useAnimatedStyle(() => ({ opacity: text.value, transform: [{ translateY: (1 - text.value) * 24 }, { scale: 0.8 + 0.2 * text.value }] }));
  const titleStyle = useAnimatedStyle(() => ({ opacity: interpolate(title.value, [0, 0.3], [0, 1], 'clamp'), transform: [{ scale: interpolate(title.value, [0, 1], [0.4, 1]) }] }));

  const stage = s(300);
  const confettiCount = big ? 64 : 36;
  const tierName = levelTierTitle(celebration.tier, locale);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: big ? 'rgba(1,10,24,0.9)' : 'rgba(1,10,24,0.82)', alignItems: 'center', justifyContent: 'center', padding: s(22) }}>
        <View style={{ width: stage, height: stage, alignItems: 'center', justifyContent: 'center' }}>
          <Rays size={stage * (big ? 1.5 : 1.2)} color={kk.yellow} />
          <Ring delay={0} size={stage * 0.8} color={kk.yellow} />
          <Ring delay={600} size={stage * 0.8} color="#4FC3FF" />
          {big ? <Ring delay={1200} size={stage * 0.8} color="#FFFFFF" /> : null}
          <Animated.View style={[{ width: s(150), height: s(180), alignItems: 'center', justifyContent: 'center' }, shieldStyle]}>
            <Art source={img.shield} resizeMode="contain" style={{ position: 'absolute', width: '100%', height: '100%' }} />
            <View style={{ transform: [{ translateY: -s(12) }, { translateX: -s(4) }] }}><PopNumber value={celebration.level} size={s(70)} delay={500} /></View>
          </Animated.View>
          {Array.from({ length: confettiCount }, (_, i) => (
            <Confetti key={i} index={i} count={confettiCount} spread={stage * (big ? 0.62 : 0.5)} size={s(big ? 11 : 10)} />
          ))}
        </View>
        <Animated.View style={[{ alignItems: 'center', marginTop: s(6) }, headStyle]}>
          <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(big ? 38 : 40), lineHeight: s(44), color: kk.yellow, textAlign: 'center', letterSpacing: 1 }}>{big ? t.newRank : t.levelUp}</KText>
          <KText style={{ marginTop: s(2), fontFamily: fonts.heavy, fontSize: s(15), letterSpacing: 1.5, color: '#9CC4F0', textTransform: 'uppercase' }}>{t.level} {celebration.level}</KText>
        </Animated.View>
        {big ? (
          <Animated.View style={[{ marginTop: s(14), paddingHorizontal: s(26), paddingVertical: s(8), borderRadius: s(30), backgroundColor: kk.yellow, borderWidth: 2, borderColor: '#FFF3B0' }, titleStyle]}>
            <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(34), lineHeight: s(40), color: kk.navyText, textTransform: 'uppercase', textAlign: 'center' }}>{tierName}</KText>
          </Animated.View>
        ) : null}
        <View style={{ alignSelf: 'stretch', maxWidth: s(420), marginTop: s(26), width: '100%' }}>
          <YellowButton label={t.keepGoing} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}
