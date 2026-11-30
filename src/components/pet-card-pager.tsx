import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { countryName } from '@/components/pet-id-card';
import { PetMenuButton } from '@/components/pet-menu';
import { ThemedText } from '@/components/themed-text';
import { SymbolIcon } from '@/components/ui/symbol-icon';
import { Colors } from '@/constants/theme';
import { breedName } from '@/data/breeds';
import { useEventActions } from '@/hooks/use-event-actions';
import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { ageText, isoToInput } from '@/lib/dates';
import { KIND_ICONS } from '@/lib/event-kinds';
import { pickPetPhoto } from '@/lib/pick-photo';
import { lastVaccination } from '@/lib/repeat';
import { useSession } from '@/providers/session';

/**
 * The pet's passport card: a wide portrait with the name and facts (the last vaccination among them)
 * written over it. Nothing on it opens a details screen.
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
  const facts = [
    ageText(pet.birthDate, pet.approxAgeMonths, lang, true),
    countryName(pet.country ?? 'UA', lang),
    `${t('pet.chip')}: ${t(pet.chipped ? 'yes' : 'no').toLowerCase()}`,
  ];
  const vaccineText = vaccine ? `${t('petId.lastVaccine')}: ${isoToInput(vaccine.date)}` : t('petId.addVaccine');

  return (
    <View style={styles.card}>
      {/* The portrait fills the top of the card; everything about the pet is written over it. */}
      <View style={styles.hero}>
        {pet.photo ? (
          <Image source={{ uri: pet.photo }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          // Without a photo: the logo's browns with a large, faint silhouette.
          <LinearGradient colors={['#B59C8E', '#624C38']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill}>
            <View style={styles.watermark}>
              <SymbolIcon ios={pet.type === 'cat' ? 'cat.fill' : 'dog.fill'} material="pets" color="rgba(255,255,255,0.2)" size={150} />
            </View>
          </LinearGradient>
        )}
        {/* Darkens the lower part so white text reads on any photo. */}
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', 'rgba(30,16,10,0.72)']}
          locations={[0.25, 1]}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.heroTop}>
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
        <View style={styles.identity}>
          <View style={styles.nameRow}>
            <ThemedText style={styles.name} numberOfLines={1}>
              {pet.name}
            </ThemedText>
            {pet.verified ? <SymbolIcon ios="checkmark.seal.fill" material="verified" color="#FFFFFF" size={18} /> : null}
            {/* There is no system symbol for sex, so the classic signs are used: male / female. */}
            <ThemedText style={styles.sex} accessibilityLabel={t(pet.sex)}>
              {sexSign}
            </ThemedText>
          </View>
          <ThemedText style={styles.breed} numberOfLines={1}>
            {breedName(pet.breed, lang)}
          </ThemedText>
          <View style={styles.facts}>
            {facts.map((fact) => (
              <View key={fact} style={styles.fact}>
                <ThemedText style={styles.factText} numberOfLines={1}>
                  {fact}
                </ThemedText>
              </View>
            ))}
            {/* The last vaccination sits with the other facts; a tap opens it, or adds the first one. */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={vaccineText}
              hitSlop={6}
              onPress={() => (vaccine ? openEvent(vaccine) : router.push({ pathname: '/add-event', params: { kind: 'vaccine' } }))}
              style={({ pressed }) => [styles.fact, styles.factButton, pressed && { opacity: 0.6 }]}>
              <SymbolIcon {...KIND_ICONS.vaccine} color="#FFFFFF" size={12} />
              <ThemedText style={styles.factText} numberOfLines={1}>
                {vaccineText}
              </ThemedText>
              <SymbolIcon ios="chevron.right" material="chevron_right" color="#FFFFFF" size={9} />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 12, overflow: 'hidden', backgroundColor: '#FFFFFF' },
  hero: { height: 256, justifyContent: 'space-between', padding: 12 },
  watermark: { position: 'absolute', right: 4, top: 52 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.92)' },
  identity: { gap: 2, paddingHorizontal: 4 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flexShrink: 1, color: '#FFFFFF', fontSize: 32, lineHeight: 38, fontWeight: '700', letterSpacing: -0.8 },
  sex: { color: '#FFFFFF', fontSize: 22, lineHeight: 28, fontWeight: '500' },
  breed: { color: 'rgba(255,255,255,0.88)', fontSize: 15, lineHeight: 20, fontWeight: '500' },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  fact: { height: 28, paddingHorizontal: 10, borderRadius: 999, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.2)' },
  factButton: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  factText: { color: '#FFFFFF', fontSize: 12, lineHeight: 16, fontWeight: '600' },
});
