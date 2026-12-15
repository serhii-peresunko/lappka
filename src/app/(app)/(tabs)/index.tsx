import { useRouter } from 'expo-router';
import { Fragment, useMemo, useState } from 'react';
import { Image } from 'react-native';

import { EventList, Screen } from '@/components/plain';
import { Button, Text } from '@/components/text';
import { breedName } from '@/data/breeds';
import { usePetMenu } from '@/hooks/use-pet-menu';
import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { pickPetPhoto } from '@/lib/pick-photo';
import { MAX_PETS } from '@/lib/pets';
import { upcomingEvents } from '@/lib/repeat';
import { useSession } from '@/providers/session';

const MAX_EVENTS = 20;

/** The home tab: the owner, the pets and the next events. */
export default function HomeScreen() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const { session, events, setPetPhoto } = useSession();
  const task = useTask();
  const openPetMenu = usePetMenu();
  // Only one pet's events when its name above the list is picked; all of them otherwise.
  const [filter, setFilter] = useState<string | null>(null);
  const pets = session?.pets ?? [];
  const upcoming = useMemo(
    () => upcomingEvents(events.filter((event) => !filter || event.petId === filter)).slice(0, MAX_EVENTS),
    [events, filter],
  );

  const changePhoto = async (petId: string) => {
    const uri = await pickPetPhoto();
    if (uri) await task.run(() => setPetPhoto(petId, uri));
  };

  return (
    <Screen underMenu>
      <Button title={`${session?.ownerName ?? ''} · ${t('profile.settings')}`} onPress={() => router.navigate('/profile')} />
      <Button title={t('notifications.title')} onPress={() => router.push('/notifications')} />

      <Text accessibilityRole="header">{`${t('home.pets')} (${pets.length}/${MAX_PETS})`}</Text>
      {pets.map((pet) => (
        <Fragment key={pet.id}>
          {pet.photo ? <Image source={{ uri: pet.photo }} style={{ width: 100, height: 100 }} /> : null}
          <Button title={[pet.name, pet.breed ? breedName(pet.breed, lang) : ''].filter(Boolean).join(' · ')} onPress={() => router.push({ pathname: '/pet', params: { id: pet.id } })} />
          {pet.photo ? null : <Button title={t('pet.addPhoto')} onPress={() => void changePhoto(pet.id)} />}
          <Button title={t('petMenu.settings')} onPress={() => openPetMenu(pet)} />
        </Fragment>
      ))}
      {pets.length < MAX_PETS ? <Button title={t(pets.length ? 'home.addAnotherPet' : 'home.addPet')} onPress={() => router.push('/add-pet')} /> : null}

      {pets.length > 0 ? (
        <>
          <Text accessibilityRole="header">{t('home.nextEvents')}</Text>
          {pets.length > 1
            ? pets.map((pet) => <Button key={pet.id} title={`${filter === pet.id ? '● ' : '○ '}${pet.name}`} onPress={() => setFilter((current) => (current === pet.id ? null : pet.id))} />)
            : null}
          <EventList events={upcoming} />
        </>
      ) : null}
    </Screen>
  );
}
