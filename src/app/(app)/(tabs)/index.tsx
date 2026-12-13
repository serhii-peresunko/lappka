import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Alert, Image, View } from 'react-native';

import { Button, Text } from '@/components/text';
import { EventList, Screen } from '@/components/plain';
import { breedName } from '@/data/breeds';
import { countryName } from '@/data/countries';
import { useEventActions } from '@/hooks/use-event-actions';
import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { ageText, isoToInput } from '@/lib/dates';
import { pickPetPhoto } from '@/lib/pick-photo';
import { MAX_PETS } from '@/lib/pets';
import { lastVaccination, upcomingEvents } from '@/lib/repeat';
import { useSession } from '@/providers/session';

const MAX_EVENTS = 20;

/** The home tab: the owner, the pets and the next events. */
export default function HomeScreen() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const { session, events, setPetPhoto, removePet } = useSession();
  const openEvent = useEventActions();
  const task = useTask();
  const upcoming = useMemo(() => upcomingEvents(events).slice(0, MAX_EVENTS), [events]);
  const pets = session?.pets ?? [];

  const changePhoto = async (petId: string) => {
    const uri = await pickPetPhoto();
    if (uri) await task.run(() => setPetPhoto(petId, uri));
  };
  const askDeletePet = (petId: string) =>
    Alert.alert(t('petMenu.deleteTitle'), t('petMenu.deleteMessage'), [
      { text: t('petMenu.cancel'), style: 'cancel' },
      { text: t('petMenu.delete'), style: 'destructive', onPress: () => void task.run(() => removePet(petId)) },
    ]);

  return (
    <Screen underMenu>
      <Text>{session?.ownerName}</Text>
      <Text>{session?.email}</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16 }}>
        <Button title={t('notifications.title')} onPress={() => router.push('/notifications')} />
        <Button title={t('settings.title')} onPress={() => router.push('/profile')} />
      </View>

      {pets.length > 0 ? (
        <>
          <Text accessibilityRole="header">{t('home.pets')}</Text>
          {pets.map((pet) => {
            const vaccine = lastVaccination(events.filter((event) => event.petId === pet.id));
            return (
              <View key={pet.id} style={{ gap: 12 }}>
                {pet.photo ? <Image source={{ uri: pet.photo }} style={{ width: 120, height: 120 }} /> : null}
                <Text>{[pet.name, breedName(pet.breed, lang), t(pet.sex)].filter(Boolean).join(' · ')}</Text>
                <Text>{`${ageText(pet.birthDate, pet.approxAgeMonths, lang, true)} · ${countryName(pet.country ?? 'UA', lang)} · ${t('petProfile.chip')}: ${t(pet.chipped ? 'yes' : 'no').toLowerCase()}`}</Text>
                <Button
                  title={vaccine ? `${t('petId.lastVaccine')}: ${isoToInput(vaccine.date)}` : t('petId.addVaccine')}
                  onPress={() => (vaccine ? openEvent(vaccine) : router.push({ pathname: '/add-event', params: { kind: 'vaccine', petId: pet.id } }))}
                />
                <Button title={t(pet.photo ? 'pet.changePhoto' : 'pet.addPhoto')} disabled={task.pending} onPress={() => changePhoto(pet.id)} />
                <Button title={t('petMenu.addCoOwner')} onPress={() => Alert.alert(t('petMenu.addCoOwner'), t('petMenu.coOwnerSoon'), [{ text: t('petMenu.ok') }])} />
                <Button title={t('petMenu.delete')} onPress={() => askDeletePet(pet.id)} />
              </View>
            );
          })}
          {pets.length < MAX_PETS ? <Button title={t('home.addAnotherPet')} onPress={() => router.push('/add-pet')} /> : null}

          <Text accessibilityRole="header">{t('home.nextEvents')}</Text>
          <EventList events={upcoming} />
        </>
      ) : (
        <Button title={t('home.addPet')} onPress={() => router.push('/add-pet')} />
      )}
    </Screen>
  );
}
