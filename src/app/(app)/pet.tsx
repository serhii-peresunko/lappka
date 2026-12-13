import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'react-native';

import { Button, Text } from '@/components/text';
import { Screen } from '@/components/plain';
import { breedName } from '@/data/breeds';
import { countryName } from '@/data/countries';
import { useEventActions } from '@/hooks/use-event-actions';
import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { ageText, isoToInput } from '@/lib/dates';
import { pickPetPhoto } from '@/lib/pick-photo';
import { lastVaccination } from '@/lib/repeat';
import { useSession } from '@/providers/session';

/** A pet's profile: everything we know in one list. */
export default function PetScreen() {
  const router = useRouter();
  const { t, lang } = useI18n();
  const { session, events, setPetPhoto } = useSession();
  const openEvent = useEventActions();
  const upload = useTask();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const pet = session?.pets.find((item) => item.id === id) ?? session?.pets[0];
  if (!pet) return null;

  const vaccine = lastVaccination(events.filter((event) => event.petId === pet.id));
  const changePhoto = async () => {
    const uri = await pickPetPhoto();
    if (uri) await upload.run(() => setPetPhoto(pet.id, uri));
  };

  return (
    <Screen>
      <Button title={t('back')} onPress={() => router.back()} />
      {pet.photo ? <Image source={{ uri: pet.photo }} style={{ width: 200, height: 200 }} /> : null}
      <Button title={t(pet.photo ? 'pet.changePhoto' : 'pet.addPhoto')} disabled={upload.pending} onPress={changePhoto} />
      <Text accessibilityRole="header">{pet.name}</Text>
      <Text>{`${t(pet.type)}, ${ageText(pet.birthDate, pet.approxAgeMonths, lang, true)}, ${t(pet.sex)}`}</Text>
      <Text>{`${t('petProfile.basic')}: ${[breedName(pet.breed, lang), countryName(pet.country ?? 'UA', lang)].filter(Boolean).join(' · ')}`}</Text>
      <Button
        title={`${t('petId.lastVaccine')}: ${vaccine ? isoToInput(vaccine.date) : t('petProfile.none')}`}
        onPress={() => (vaccine ? openEvent(vaccine) : router.push({ pathname: '/add-event', params: { kind: 'vaccine', petId: pet.id } }))}
      />
      <Text>{`${t('petProfile.chip')}: ${t(pet.chipped ? 'petId.chipped' : 'petId.notChipped')}`}</Text>
      {pet.instagram ? <Text>{`${t('petId.instagram')}: @${pet.instagram}`}</Text> : null}
      {pet.bio ? <Text>{`${t('petId.about')}: ${pet.bio}`}</Text> : null}
    </Screen>
  );
}
