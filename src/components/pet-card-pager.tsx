import { useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { countryName } from '@/components/pet-id-card';
import { PetMenuButton } from '@/components/pet-menu';
import { ThemedText } from '@/components/themed-text';
import { BreedArt } from '@/components/ui/breed-art';
import { PawMark } from '@/components/ui/paw-mark';
import { SymbolIcon } from '@/components/ui/symbol-icon';
import { Colors } from '@/constants/theme';
import { breedName } from '@/data/breeds';
import { useEventActions } from '@/hooks/use-event-actions';
import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { ageText, isoToInput } from '@/lib/dates';
import { KIND_CARD, KIND_ICONS } from '@/lib/event-kinds';
import { pickPetPhoto } from '@/lib/pick-photo';
import { lastVaccination } from '@/lib/repeat';
import { useSession } from '@/providers/session';

/**
 * The pet's passport card: a portrait (the photo, or the breed's portrait on a soft pastel) with a white panel
 * floating on its lower part: the name and the facts, the last vaccination among them. Nothing on it opens a
 * details screen.
 */
export function PetCardPager() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const { session, events, setPetPhoto } = useSession();
  const openEvent = useEventActions();
  const upload = useTask();
  const pet = session?.pet;
  if (!pet) return null;

  const vaccine = lastVaccination(events);
  const changePhoto = async () => {
    const uri = await pickPetPhoto();
    if (uri) await upload.run(() => setPetPhoto(uri));
  };

  const sexSign = pet.sex === 'male' ? '\u2642' : '\u2640';
  // Each fact wears one of the app's pastels.
  const facts = [
    { text: ageText(pet.birthDate, pet.approxAgeMonths, lang, true), tint: KIND_CARD.medication },
    { text: countryName(pet.country ?? 'UA', lang), tint: KIND_CARD.vet },
    { text: `${t('pet.chip')}: ${t(pet.chipped ? 'yes' : 'no').toLowerCase()}`, tint: KIND_CARD.grooming },
  ];
  const vaccineText = vaccine ? `${t('petId.lastVaccine')}: ${isoToInput(vaccine.date)}` : t('petId.addVaccine');

  return (
    <View style={styles.card}>
      {pet.photo ? (
        <Image source={{ uri: pet.photo }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        // Without a photo: the breed's portrait on a flat soft peach, with faint paws around it.
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFF1DA' }]}>
          <View style={[styles.paw, styles.pawLeft]}>
            <PawMark width={46} color="#FFFFFF" />
          </View>
          <View style={[styles.paw, styles.pawRight]}>
            <PawMark width={64} color="#FFFFFF" />
          </View>
          <View style={styles.art}>
            <BreedArt type={pet.type} breed={pet.breed} size={182} />
          </View>
        </View>
      )}

      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(pet.photo ? 'pet.changePhoto' : 'pet.addPhoto')}
          hitSlop={8}
          disabled={upload.pending}
          onPress={changePhoto}
          style={({ pressed }) => [styles.round, (pressed || upload.pending) && { opacity: 0.6 }]}>
          <SymbolIcon ios="camera.fill" material="photo_camera" color={Colors.light.text} size={16} />
        </Pressable>
        {/* Settings, co-owner and delete. */}
        <PetMenuButton onPhoto />
      </View>

      {/* Plain text: everything is on the card, so it does not open another screen. */}
      <View style={styles.panel}>
        <View style={styles.nameRow}>
          <ThemedText style={styles.name} numberOfLines={1}>
            {pet.name}
          </ThemedText>
          {/* There is no system symbol for sex, so the classic signs are used: male / female. */}
          <ThemedText style={styles.sex} accessibilityLabel={t(pet.sex)}>
            {sexSign}
          </ThemedText>
          {pet.verified ? <SymbolIcon ios="checkmark.seal.fill" material="verified" color={Colors.light.text} size={16} /> : null}
          <ThemedText style={styles.breed} numberOfLines={1}>
            {breedName(pet.breed, lang)}
          </ThemedText>
        </View>
        <View style={styles.facts}>
          {facts.map((fact) => (
            <View key={fact.text} style={[styles.fact, { backgroundColor: fact.tint }]}>
              <ThemedText style={styles.factText} numberOfLines={1}>
                {fact.text}
              </ThemedText>
            </View>
          ))}
          {/* The last vaccination sits with the other facts; a tap opens it, or adds the first one. */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={vaccineText}
            hitSlop={6}
            onPress={() => (vaccine ? openEvent(vaccine) : router.push({ pathname: '/add-event', params: { kind: 'vaccine' } }))}
            style={({ pressed }) => [styles.fact, styles.factButton, { backgroundColor: KIND_CARD.vaccine }, pressed && { opacity: 0.6 }]}>
            <SymbolIcon {...KIND_ICONS.vaccine} color={Colors.light.text} size={12} />
            <ThemedText style={styles.factText} numberOfLines={1}>
              {vaccineText}
            </ThemedText>
            <SymbolIcon ios="chevron.right" material="chevron_right" color={Colors.light.text} size={9} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { height: 280, justifyContent: 'space-between', padding: 8, borderRadius: 28, overflow: 'hidden', backgroundColor: '#F4EEF2' },
  art: { position: 'absolute', top: 4, left: 0, right: 0, alignItems: 'center' },
  paw: { position: 'absolute', opacity: 0.75 },
  pawLeft: { left: 34, top: 96, transform: [{ rotate: '-24deg' }] },
  pawRight: { right: 26, top: 78, transform: [{ rotate: '22deg' }] },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 6 },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.92)' },
  // A little see-through, so the portrait shows at its edge.
  panel: { gap: 10, paddingHorizontal: 12, paddingVertical: 12, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.94)' },
  nameRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, paddingHorizontal: 2 },
  name: { flexShrink: 1, fontSize: 24, lineHeight: 29, fontWeight: '700', letterSpacing: -0.6 },
  sex: { fontSize: 18, lineHeight: 24, fontWeight: '500' },
  // Takes the rest of the line and sits at its far end.
  breed: { flex: 1, textAlign: 'right', color: Colors.light.textSecondary, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  fact: { height: 28, paddingHorizontal: 9, borderRadius: 999, justifyContent: 'center' },
  factButton: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  factText: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
});
