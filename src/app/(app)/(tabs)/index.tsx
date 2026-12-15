import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EventRow } from '@/components/event-row';
import { TAB_BAR_SPACE } from '@/components/glass-tab-bar';
import { Icon } from '@/components/icons';
import { PetAvatar, PetCard } from '@/components/pet-card';
import { Screen } from '@/components/plain';
import { TabIcon } from '@/components/tab-icon';
import { FONT_MEDIUM, Text } from '@/components/text';
import { usePetMenu } from '@/hooks/use-pet-menu';
import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { pickPetPhoto } from '@/lib/pick-photo';
import { MAX_PETS } from '@/lib/pets';
import { upcomingEvents } from '@/lib/repeat';
import { BROWN, INK, MUTED } from '@/lib/theme';
import { useSession } from '@/providers/session';

const MAX_EVENTS = 20;

/** The home tab: the owner, the pets and the next events. */
export default function HomeScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const { session, events, setPetPhoto } = useSession();
  const task = useTask();
  const openPetMenu = usePetMenu();
  // Only one pet's events when its avatar above the list is picked; all of them otherwise.
  const [filter, setFilter] = useState<string | null>(null);
  const pets = session?.pets ?? [];
  // Where the empty events block starts, so it can take the rest of the screen and centre its content there.
  const [emptyTop, setEmptyTop] = useState(0);
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const emptyHeight = Math.max(160, height - insets.top - insets.bottom - TAB_BAR_SPACE - emptyTop);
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
      <View style={styles.owner}>
        <View style={styles.ownerAvatar}>
          <Text style={styles.ownerLetter}>{(session?.ownerName ?? '').slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.ownerName} numberOfLines={1}>
            {session?.ownerName}
          </Text>
          <Text style={styles.email} numberOfLines={1}>
            {session?.email}
          </Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('notifications.title')} hitSlop={8} onPress={() => router.push('/notifications')}>
          <Icon name="bell" color={INK} size={32} />
        </Pressable>
      </View>

      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>
          {t('home.pets')}
          <Text style={styles.count}>{` (${pets.length}/${MAX_PETS})`}</Text>
        </Text>
        {pets.length > 0 && pets.length < MAX_PETS ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('home.addAnotherPet')} onPress={() => router.push('/add-pet')} style={styles.add}>
            <Icon name="plus" color={INK} size={28} />
          </Pressable>
        ) : null}
      </View>

      {pets.length > 0 ? (
        <>
          <View style={styles.pets}>
            {pets.map((pet) => (
              <PetCard
                key={pet.id}
                pet={pet}
                onPress={() => router.push({ pathname: '/pet', params: { id: pet.id } })}
                onAddPhoto={() => void changePhoto(pet.id)}
                onMenu={() => openPetMenu(pet)}
              />
            ))}
            {/* One pet takes half the width, as two would. */}
            {pets.length < MAX_PETS ? <View style={{ flex: 1 }} /> : null}
          </View>

          <View style={[styles.heading, { marginTop: 12 }]}>
            <Text accessibilityRole="header" style={styles.title}>
              {t('home.nextEvents')}
            </Text>
            {pets.length > 1 ? (
              <View style={styles.filter}>
                {pets.map((pet) => (
                  <Pressable
                    key={pet.id}
                    accessibilityRole="button"
                    accessibilityLabel={pet.name}
                    accessibilityState={{ selected: filter === pet.id }}
                    onPress={() => setFilter((current) => (current === pet.id ? null : pet.id))}
                    style={[styles.ring, filter === pet.id && styles.ringOn]}>
                    <PetAvatar pet={pet} size={40} />
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>

          {upcoming.length === 0 ? (
            <View style={[styles.empty, { height: emptyHeight }]} onLayout={(event) => setEmptyTop(event.nativeEvent.layout.y)}>
              <TabIcon name="calendar" color={MUTED} />
              <Text style={styles.emptyText}>{t('events.nothingPlanned')}</Text>
            </View>
          ) : null}
          <View style={{ gap: 8 }}>
            {upcoming.map((event, index) => (
              <EventRow
                key={event.id}
                event={event}
                // With one pet there is no need to say whose event it is.
                pet={pets.length > 1 ? pets.find((pet) => pet.id === event.petId) : undefined}
                showDate={index === 0 || upcoming[index - 1].date !== event.date}
              />
            ))}
          </View>
        </>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => router.push('/add-pet')} style={styles.first}>
          <Icon name="plus" color={BROWN} size={32} />
          <Text style={styles.firstText}>{t('home.addPet')}</Text>
        </Pressable>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  owner: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  ownerAvatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: BROWN },
  ownerLetter: { fontSize: 22, color: '#FFFFFF' },
  ownerName: { fontFamily: FONT_MEDIUM, fontSize: 24, color: INK },
  email: { fontSize: 14, color: MUTED },
  // The screen's own gap is 12; this makes 16 between a section's title row and its content.
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginBottom: 4 },
  title: { fontSize: 26, color: INK },
  count: { fontSize: 26, color: MUTED },
  add: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  pets: { flexDirection: 'row', gap: 16 },
  // The ring (2 padding + 2 border) already puts 8 between two avatars, so no extra gap.
  filter: { flexDirection: 'row' },
  ring: { padding: 2, borderRadius: 26, borderWidth: 2, borderColor: 'transparent' },
  ringOn: { borderColor: BROWN },
  empty: { alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyText: { fontSize: 16, color: MUTED, textAlign: 'center' },
  first: { alignItems: 'center', gap: 8, paddingVertical: 32, borderRadius: 12, borderCurve: 'continuous', backgroundColor: '#FFFFFF' },
  firstText: { fontSize: 18, color: INK },
});
