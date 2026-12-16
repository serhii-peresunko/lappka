import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { NotificationBell } from '@/components/notification-bell';
import { PetCard } from '@/components/pet-card';
import { EventList, Screen } from '@/components/plain';
import { Button, Text } from '@/components/text';
import { usePetMenu } from '@/hooks/use-pet-menu';
import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { pickPetPhoto } from '@/lib/pick-photo';
import { MAX_PETS } from '@/lib/pets';
import { upcomingEvents } from '@/lib/repeat';
import { useSession } from '@/providers/session';

const MAX_EVENTS = 20;
const sectionTitle = { fontSize: 24, fontWeight: '500', color: '#000000' } as const;

/** The home tab: the owner, the pets and the next events. */
export default function HomeScreen() {
  const { t } = useI18n();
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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {/* The owner: a tap opens the settings. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('profile.settings')}
          onPress={() => router.navigate('/profile')}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000' }}>
            <Text style={{ fontSize: 20, fontWeight: '500', color: '#FFFFFF' }}>{(session?.ownerName ?? '').slice(0, 1).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontSize: 20, fontWeight: '500', color: '#000000' }}>
              {session?.ownerName}
            </Text>
            <Text numberOfLines={1} style={{ fontSize: 12, color: '#6B6B6B' }}>
              {session?.email}
            </Text>
          </View>
        </Pressable>
        {/* Nothing sends a message yet, so there is nothing to count. */}
        <NotificationBell count={0} />
      </View>

      <View style={{ gap: 12, marginTop: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text accessibilityRole="header" style={sectionTitle}>
            {t('home.pets')}
          </Text>
          <Text style={{ fontSize: 16, color: '#6B6B6B' }}>{`${pets.length}/${MAX_PETS}`}</Text>
        </View>
        {pets.length > 0 ? (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {pets.map((pet) => (
              <PetCard
                key={pet.id}
                pet={pet}
                onPress={() => router.push({ pathname: '/pet', params: { id: pet.id } })}
                onMenu={() => openPetMenu(pet)}
                onAddPhoto={() => void changePhoto(pet.id)}
              />
            ))}
          </View>
        ) : null}
        {pets.length < MAX_PETS ? <Button title={t(pets.length ? 'home.addAnotherPet' : 'home.addPet')} onPress={() => router.push('/add-pet')} /> : null}
      </View>

      <View style={{ gap: 12, marginTop: 16 }}>
        <Text accessibilityRole="header" style={sectionTitle}>
          {t('home.nextEvents')}
        </Text>
        {pets.length > 1
          ? pets.map((pet) => <Button key={pet.id} title={`${filter === pet.id ? '● ' : '○ '}${pet.name}`} onPress={() => setFilter((current) => (current === pet.id ? null : pet.id))} />)
          : null}
        <EventList events={upcoming} />
      </View>
    </Screen>
  );
}
