import React from 'react';
import { Image, Modal, Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { kk, fonts, useS } from '../../theme/kk';
import { KText } from './parts';
import { ALBUMS, AVATAR_IMAGES, type AlbumId, type AvatarChoice } from '../../data/collections';
import { collectionsCopy } from '../../i18n/collectionsCopy';
import type { SupportedLocale } from '../../i18n/locales';

type Props = {
  locale: SupportedLocale;
  initial: string;
  current: AvatarChoice;
  completed: Record<AlbumId, boolean>;
  onSelect: (choice: AvatarChoice) => void;
  onClose: () => void;
};

/** Scelta dell'avatar del profilo: l'iniziale, più un avatar per ogni album completato. */
export default function AvatarModal({ locale, initial, current, completed, onSelect, onClose }: Props) {
  const s = useS();
  const t = collectionsCopy(locale);
  const size = s(84);
  const options: { id: AvatarChoice; label: string; unlocked: boolean }[] = [
    { id: 'none', label: t.avatarDefault, unlocked: true },
    ...ALBUMS.map((album) => ({ id: album.id as AvatarChoice, label: t.albums[album.id], unlocked: completed[album.id] })),
  ];
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(2,8,18,0.93)', alignItems: 'center', justifyContent: 'center', padding: s(24) }}>
        <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(30), color: kk.yellow, textAlign: 'center' }}>{t.avatarTitle}</KText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: s(18) }}>
          {options.map((option) => {
            const active = option.id === current;
            return (
              <Pressable
                key={option.id}
                disabled={!option.unlocked}
                onPress={() => onSelect(option.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: active, disabled: !option.unlocked }}
                accessibilityLabel={option.label}
                style={{ width: s(120), alignItems: 'center', marginHorizontal: s(6), marginBottom: s(16) }}
              >
                <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: active ? 4 : 3, borderColor: active ? kk.yellow : kk.cardBorder, backgroundColor: '#134C8E', alignItems: 'center', justifyContent: 'center', opacity: option.unlocked ? 1 : 0.4 }}>
                  {option.id === 'none'
                    ? <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(44), color: kk.white }}>{initial}</KText>
                    : <Image source={AVATAR_IMAGES[option.id]} resizeMode="contain" style={{ width: size * 0.72, height: size * 0.72 }} />}
                </View>
                <KText numberOfLines={2} style={{ marginTop: s(6), textAlign: 'center', fontFamily: fonts.heavy, fontSize: s(13), color: active ? kk.yellow : kk.white }}>{option.label}</KText>
                {!option.unlocked ? <KText numberOfLines={2} style={{ textAlign: 'center', fontFamily: fonts.semi, fontSize: s(12), color: '#8FB0D6' }}>{'🔒 ' + t.avatarLocked}</KText> : null}
              </Pressable>
            );
          })}
        </View>
        <Pressable onPress={onClose} accessibilityRole="button" style={{ marginTop: s(6) }}>
          <LinearGradient colors={[kk.yellowTop, kk.yellowBottom]} style={{ height: s(44), paddingHorizontal: s(36), borderRadius: s(22), alignItems: 'center', justifyContent: 'center' }}>
            <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(21), color: kk.navyText }}>{t.close}</KText>
          </LinearGradient>
        </Pressable>
      </View>
    </Modal>
  );
}
