import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icons';
import { FONT_MEDIUM, Text } from '@/components/text';
import { breedName } from '@/data/breeds';
import { useI18n } from '@/i18n';
import { BROWN, CREAM, INK, MUTED } from '@/lib/theme';
import type { Pet } from '@/providers/session';

/** A round picture of a pet: its photo, or its first letter when there is none. */
export function PetAvatar({ pet, size }: { pet: Pet; size: number }) {
  const round = { width: size, height: size, borderRadius: size / 2 };
  return pet.photo ? (
    <Image source={{ uri: pet.photo }} style={round} contentFit="cover" />
  ) : (
    <View style={[round, styles.letter]}>
      <Text style={{ fontSize: size * 0.42, color: BROWN }}>{pet.name.slice(0, 1).toUpperCase()}</Text>
    </View>
  );
}

/**
 * A pet on the home screen: its picture standing on a white card above the name and breed.
 * A tap opens the profile; an empty picture is tapped to add a photo.
 */
export function PetCard({ pet, onPress, onAddPhoto, onMenu }: { pet: Pet; onPress: () => void; onAddPhoto: () => void; onMenu: () => void }) {
  const { t, lang } = useI18n();

  return (
    // The picture rises above the card, so the card makes room for it.
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.place, pressed && styles.pressed]}>
      <View style={styles.card}>
        {pet.photo ? (
          <Image source={{ uri: pet.photo }} style={styles.photo} contentFit="cover" />
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel={t('pet.addPhoto')} onPress={onAddPhoto} style={[styles.photo, styles.empty]}>
            <Icon name="plus" color={BROWN} size={32} />
          </Pressable>
        )}
        <Text style={styles.name} numberOfLines={1}>
          {pet.name}
        </Text>
        {pet.breed ? (
          <Text style={styles.breed} numberOfLines={2}>
            {breedName(pet.breed, lang)}
          </Text>
        ) : null}
        {/* The three dots at the bottom of the card open the pet's menu. */}
        <Pressable accessibilityRole="button" accessibilityLabel={t('petMenu.settings')} hitSlop={8} onPress={onMenu} style={styles.more}>
          <Icon name="more" color="#C9C5BF" size={28} />
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  place: { flex: 1, marginTop: 48 },
  pressed: { opacity: 0.6 },
  // Two cards side by side are as tall as the taller one, with the dots at the bottom of both.
  card: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 12, paddingBottom: 10, borderRadius: 12, borderCurve: 'continuous', backgroundColor: '#FFFFFF' },
  // The same 4:5 shape the photo is cropped to when it is picked.
  photo: { width: 112, height: 140, marginTop: -48, marginBottom: 12, borderRadius: 12, borderCurve: 'continuous' },
  empty: { alignItems: 'center', justifyContent: 'center', backgroundColor: CREAM },
  letter: { alignItems: 'center', justifyContent: 'center', backgroundColor: CREAM },
  more: { marginTop: 'auto', paddingTop: 6, paddingHorizontal: 12 },
  name: { fontFamily: FONT_MEDIUM, fontSize: 24, color: INK, paddingHorizontal: 12, textAlign: 'center' },
  breed: { fontFamily: FONT_MEDIUM, fontSize: 15, color: MUTED, paddingHorizontal: 12, textAlign: 'center' },
});
