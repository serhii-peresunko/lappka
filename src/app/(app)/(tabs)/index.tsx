import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { DateStrip } from '@/components/date-strip';
import { EventCards } from '@/components/event-card';
import { EventFilter } from '@/components/event-filter';
import { NotificationBell } from '@/components/notification-bell';
import { PetCard, SECTION_HEIGHT } from '@/components/pet-card';
import { PetMenu } from '@/components/pet-menu';
import { Screen } from '@/components/plain';
import { Text } from '@/components/text';
import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { todayIso } from '@/lib/dates';
import { doneKey, useDoneEvents } from '@/lib/done-events';
import { pickPetPhoto } from '@/lib/pick-photo';
import { MAX_PETS } from '@/lib/pets';
import { upcomingEvents } from '@/lib/repeat';
import { useSession } from '@/providers/session';
import { useColors } from '@/lib/theme';

const MAX_EVENTS = 20;
// A section's 12pt gap plus this makes 16pt under its title.
const titleSpace = 4;
const sectionTitle = { fontSize: 24, fontWeight: '500' } as const;

/** The home tab: the owner, the pets and the next events. */
export default function HomeScreen() {
  const c = useColors();
  const { t } = useI18n();
  const router = useRouter();
  const { session, events, setPetPhoto } = useSession();
  const task = useTask();
  // The events filter: one pet or all of them, and whether the ticked-off ones show.
  const [filter, setFilter] = useState<string | null>(null);
  const pets = session?.pets ?? [];
  // The pet whose menu is open.
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const done = useDoneEvents();
  const upcoming = useMemo(
    () =>
      upcomingEvents(events.filter((event) => !filter || event.petId === filter)).filter(
        (event) => showDone || !done.has(doneKey(event)),
      ),
    [events, filter, showDone, done],
  );
  // Today stands for everything from today on; any other date shows that day alone.
  const today = todayIso();
  const dates = useMemo(() => [...new Set([today, ...upcoming.map((event) => event.date)])].slice(0, MAX_EVENTS), [today, upcoming]);
  const [picked, setPicked] = useState(today);
  const day = dates.includes(picked) ? picked : today;
  const shown = day === today ? upcoming.slice(0, MAX_EVENTS) : upcoming.filter((event) => event.date === day);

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
          onPress={() => router.push('/profile')}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: c.ink }}>
            <Text style={{ fontSize: 20, fontWeight: '500', color: c.onInk }}>{(session?.ownerName ?? '').slice(0, 1).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontSize: 20, fontWeight: '500' }}>
              {session?.ownerName}
            </Text>
            <Text numberOfLines={1} style={{ fontSize: 12, color: c.muted }}>
              {session?.email}
            </Text>
          </View>
        </Pressable>
        {/* Nothing sends a message yet, so there is nothing to count. */}
        <NotificationBell count={0} />
      </View>

      <View style={{ gap: 12, marginTop: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: titleSpace }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <Text accessibilityRole="header" style={sectionTitle}>
              {t('home.pets')}
            </Text>
            <Text style={{ fontSize: 18, fontWeight: '600', color: c.muted }}>{`${pets.length}/${MAX_PETS}`}</Text>
          </View>
          {pets.length < MAX_PETS ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t(pets.length ? 'home.addAnotherPet' : 'home.addPet')}
              onPress={() => router.push('/add-pet')}
              hitSlop={8}
              style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.ink }}>
              <Svg width={16} height={16} viewBox="0 0 16 16" stroke={c.onInk} strokeWidth={2} strokeLinecap="round">
                <Path d="M8 2v12M2 8h12" />
              </Svg>
            </Pressable>
          ) : null}
        </View>
        {pets.length === 0 ? (
          <View style={{ height: SECTION_HEIGHT, alignItems: 'center', justifyContent: 'center' }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/add-pet')}
              style={{ height: 52, justifyContent: 'center', paddingHorizontal: 32, borderRadius: 12, backgroundColor: c.ink }}>
              <Text style={{ fontSize: 17, fontWeight: '500', color: c.onInk }}>{t('home.addPet')}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {pets.map((pet) => (
              <PetCard
                key={pet.id}
                pet={pet}
                onPress={() => router.push({ pathname: '/pet', params: { id: pet.id } })}
                onMenu={() => setMenuFor(pet.id)}
                onAddPhoto={() => void changePhoto(pet.id)}
              />
            ))}
          </View>
        )}
      </View>

      <View style={{ flexGrow: 1, gap: 12, marginTop: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: titleSpace }}>
          <Text accessibilityRole="header" style={sectionTitle}>
            {t('home.nextEvents')}
          </Text>
          <EventFilter pets={pets} petId={filter} onPet={setFilter} showDone={showDone} onShowDone={setShowDone} />
        </View>
        {upcoming.length > 0 ? (
          <View style={{ minHeight: SECTION_HEIGHT, gap: 12 }}>
            <DateStrip dates={dates} selected={day} onSelect={setPicked} />
            {/* A fresh list for another date or pet, so its cards appear in place instead of gliding there. */}
            <EventCards key={`${day}-${filter}-${showDone}`} events={shown} />
          </View>
        ) : (
          // In the middle between the title and the bottom menu.
          <View style={{ flexGrow: 1, minHeight: 120, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <Svg width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="#9A9A9A" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M8 3v4M16 3v4" />
            </Svg>
            <Text style={{ color: c.muted, textAlign: 'center' }}>{t('events.nothingPlanned')}</Text>
          </View>
        )}
      </View>
      <PetMenu pet={pets.find((pet) => pet.id === menuFor) ?? null} onClose={() => setMenuFor(null)} />
    </Screen>
  );
}
