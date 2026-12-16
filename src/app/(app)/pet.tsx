import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { Alert, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { PetIcon } from '@/components/pet-icons';
import { Screen } from '@/components/plain';
import { Text } from '@/components/text';
import { breedName } from '@/data/breeds';
import { countryName, flagOf } from '@/data/countries';
import { useEventActions } from '@/hooks/use-event-actions';
import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { ageText, isoToInput } from '@/lib/dates';
import { pickPetPhoto } from '@/lib/pick-photo';
import { lastVaccination } from '@/lib/repeat';
import { useColors } from '@/lib/theme';
import { useSession } from '@/providers/session';

/** A pet's profile: the photo and name, what we know in one card, and what can be done with it. */
export default function PetScreen() {
  const c = useColors();
  const router = useRouter();
  const { t, lang } = useI18n();
  const { session, events, setPetPhoto, removePet } = useSession();
  const openEvent = useEventActions();
  const upload = useTask();
  const removal = useTask();
  const { id } = useLocalSearchParams<{ id?: string }>();
  // With an id, only that pet: once it is deleted the screen must not switch to the other one while closing.
  const pet = id ? session?.pets.find((item) => item.id === id) : session?.pets[0];
  if (!pet) return null;

  const vaccine = lastVaccination(events.filter((event) => event.petId === pet.id));
  const changePhoto = async () => {
    const uri = await pickPetPhoto();
    if (uri) await upload.run(() => setPetPhoto(pet.id, uri));
  };

  // The creator deletes the pet for good; someone it was shared with can only disconnect it.
  const action = pet.shared ? 'leave' : 'delete';
  const askRemove = () =>
    Alert.alert(t(`petMenu.${action}Title` as const), t(`petMenu.${action}Message` as const), [
      { text: t('petMenu.cancel'), style: 'cancel' },
      {
        text: t(`petMenu.${action}` as const),
        style: 'destructive',
        onPress: async () => {
          if (await removal.run(() => removePet(pet.id))) router.back();
        },
      },
    ]);

  const country = pet.country ?? 'UA';

  return (
    <Screen gap={20}>
      <View style={{ alignItems: 'center', gap: 12 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(pet.photo ? 'pet.changePhoto' : 'pet.addPhoto')}
          disabled={upload.pending}
          onPress={changePhoto}
          style={{ width: 160, height: 160, borderRadius: 80, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c.card }}>
          {pet.photo ? <Image source={{ uri: pet.photo }} style={{ width: 160, height: 160 }} contentFit="cover" /> : <PetIcon type={pet.type} color={c.muted} size={72} />}
        </Pressable>
        <Pressable accessibilityRole="button" disabled={upload.pending} onPress={changePhoto} hitSlop={8}>
          <Text style={{ fontSize: 14, fontWeight: '500', color: c.link }}>{t(pet.photo ? 'pet.changePhoto' : 'pet.addPhoto')}</Text>
        </Pressable>
        <View style={{ alignItems: 'center', gap: 2 }}>
          <Text accessibilityRole="header" style={{ fontSize: 24, fontWeight: '500' }}>
            {pet.name}
          </Text>
          <Text style={{ fontSize: 14, color: c.muted }}>{[t(pet.type), ageText(pet.birthDate, pet.approxAgeMonths, lang, true), t(pet.sex)].filter(Boolean).join(' · ')}</Text>
        </View>
      </View>

      <Card>
        {pet.breed ? <Row label={t('pet.breed')} value={breedName(pet.breed, lang)} /> : null}
        <Row label={t('petId.country')} value={`${flagOf(country)} ${countryName(country, lang)}`} />
        <Row
          label={t('petId.lastVaccine')}
          value={vaccine ? isoToInput(vaccine.date) : t('petProfile.none')}
          onPress={() => (vaccine ? openEvent(vaccine) : router.push({ pathname: '/add-event', params: { kind: 'vaccine', petId: pet.id } }))}
        />
        <Row label={t('petProfile.chip')} value={t(pet.chipped ? 'petId.chipped' : 'petId.notChipped')} />
        {pet.instagram ? <Row label={t('petId.instagram')} value={`@${pet.instagram}`} /> : null}
        {pet.bio ? <Row label={t('petId.about')} value={pet.bio} /> : null}
      </Card>

      <View style={{ gap: 8 }}>
        <ActionCard title={t('petMenu.addCoOwner')} onPress={() => Alert.alert(t('petMenu.addCoOwner'), t('petMenu.coOwnerSoon'), [{ text: t('petMenu.ok') }])} />
        <ActionCard title={t(`petMenu.${action}` as const)} disabled={removal.pending} onPress={askRemove} destructive />
      </View>
    </Screen>
  );
}

function Card({ children }: PropsWithChildren) {
  const c = useColors();
  return <View style={{ borderRadius: 12, backgroundColor: c.card, paddingHorizontal: 16 }}>{children}</View>;
}

/** One fact; with `onPress` it opens something, and an arrow says so. */
function Row({ label, value, onPress }: { label: string; value: string; onPress?: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      // The line is drawn below every row; the card's edge hides the last one.
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 12, marginBottom: -1, borderBottomWidth: 1, borderBottomColor: c.fill }}>
      <Text style={{ fontSize: 14, color: c.muted }}>{label}</Text>
      <Text style={{ flex: 1, textAlign: 'right', fontSize: 16 }}>{value}</Text>
      {onPress ? (
        <Svg width={16} height={16} viewBox="0 0 16 16" fill="none" stroke={c.faint} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="m6 3 5 5-5 5" />
        </Svg>
      ) : null}
    </Pressable>
  );
}

function ActionCard({ title, onPress, disabled, destructive }: { title: string; onPress: () => void; disabled?: boolean; destructive?: boolean }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={{ height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card }}>
      <Text style={{ fontSize: 16, fontWeight: '500', color: destructive ? c.accent : c.ink }}>{title}</Text>
    </Pressable>
  );
}
