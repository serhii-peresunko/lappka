import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { LinearTransition, SlideOutRight, ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { PetIcon } from '@/components/pet-icons';
import { Text } from '@/components/text';
import { useEventActions } from '@/hooks/use-event-actions';
import { useI18n } from '@/i18n';
import { doneKey, toggleDone, useDoneEvents } from '@/lib/done-events';
import { kindKey } from '@/lib/event-kinds';
import { useSession, type EventKind, type PetEvent } from '@/providers/session';
import { useColors } from '@/lib/theme';

// Each kind has a strong colour (the divider and the icon) and a pale one behind the icon.
export const KINDS: Record<EventKind, { color: string; pale: string; icon: string }> = {
  grooming: {
    color: '#FF9E80',
    pale: '#FFE6DE',
    icon: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8.1 8.1 20 20M20 4 8.1 15.9',
  },
  vet: { color: '#82B9FF', pale: '#E0EDFD', icon: 'm17 3 4 4M19 5l-3.5 3.5M14 6l4 4-8.5 8.5h-4v-4L14 6ZM5.5 18.5 3 21M9 11l2 2M12 8l2 2' },
  medication: {
    color: '#5FDB95',
    pale: '#DDF5E8',
    icon: 'M10.5 20.5a4.95 4.95 0 0 1-7-7l10-10a4.95 4.95 0 0 1 7 7l-10 10ZM8.5 8.5l7 7',
  },
  training: { color: '#F5CB3D', pale: '#FFF8DC', icon: 'M5 21V4M5 4h11l-2 4 2 4H5' },
  vaccine: { color: '#FF8FA8', pale: '#FFE3E9', icon: 'M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.500 7-10V6l-7-3ZM9 12l2 2 4-4' },
  // A paw, drawn filled below.
  other: { color: '#C084FC', pale: '#F0E0FB', icon: '' },
};

export function KindIcon({ kind, size = 20 }: { kind: EventKind; size?: number }) {
  const { color, icon } = KINDS[kind];
  if (!icon) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
        <Circle cx={5} cy={11} r={2.2} />
        <Circle cx={9.3} cy={6.5} r={2.2} />
        <Circle cx={14.7} cy={6.5} r={2.2} />
        <Circle cx={19} cy={11} r={2.2} />
        <Path d="M12 11c3 0 6 4.5 6 7 0 3-3.5 2-6 2s-6 1-6-2c0-2.500 3-7 6-7Z" />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={icon} />
    </Svg>
  );
}

// How long the tick stays on show before the event is saved as done (and may leave the list).
const TICK_MS = 450;

/** One event: a tap on the card opens it, the circle marks it done. */
function EventRow({ event }: { event: PetEvent }) {
  const c = useColors();
  const { t } = useI18n();
  const open = useEventActions();
  const done = useDoneEvents();
  const pets = useSession().session?.pets ?? [];
  const pet = pets.find((item) => item.id === event.petId);
  // Ticked on screen but not saved yet, so the tick can be seen before the card goes.
  const [ticking, setTicking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(null);
  const saved = done.has(doneKey(event));
  const checked = saved || ticking;
  const time = event.time ? [event.time, event.endTime].filter(Boolean).join('-') : t('event.allDay');
  // With one pet its name on every card would only be noise.
  const details = [time, pets.length > 1 ? pet?.name : undefined, event.description].filter(Boolean).join(' · ');

  const press = () => {
    if (ticking) {
      // A second tap before it is saved takes the tick back.
      if (timer.current) clearTimeout(timer.current);
      setTicking(false);
    } else if (saved) {
      toggleDone(event);
    } else {
      setTicking(true);
      timer.current = setTimeout(() => {
        toggleDone(event);
        setTicking(false);
      }, TICK_MS);
    }
  };

  return (
    // The other cards glide into place; only a card that was just ticked slides away.
    <Animated.View layout={LinearTransition.duration(250)} exiting={ticking ? SlideOutRight.duration(250) : undefined}>
      <Pressable
        accessibilityRole="button"
        onPress={() => open(event)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, borderRadius: 12, backgroundColor: c.card }}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={t('event.done')}
          accessibilityState={{ checked }}
          onPress={press}
          hitSlop={12}
          style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: checked ? c.ink : c.line,
            backgroundColor: checked ? c.ink : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          {checked ? (
            <Animated.View entering={ticking ? ZoomIn.springify() : undefined}>
            <Svg width={14} height={14} viewBox="0 0 14 14" fill="none" stroke={c.onInk} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="m3 7.500 3 3 5-6" />
            </Svg>
            </Animated.View>
          ) : null}
        </Pressable>
        <View style={{ width: 3, height: 36, borderRadius: 1.5, backgroundColor: KINDS[event.kind].color }} />
        <View style={{ width: 36, height: 36, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c.fill }}>
          {pet?.photo ? (
            <Image source={{ uri: pet.photo }} style={{ width: 36, height: 36 }} contentFit="cover" />
          ) : (
            <PetIcon type={pet?.type ?? 'dog'} color={c.muted} />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '500' }}>
            {t(kindKey(event.kind))}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '400', color: c.ink, opacity: 0.6 }}>
            {details}
          </Text>
        </View>
        <View style={{ width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.dark ? `${KINDS[event.kind].color}33` : KINDS[event.kind].pale }}>
          <KindIcon kind={event.kind} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

/** Events as cards, one under another. */
export function EventCards({ events }: { events: PetEvent[] }) {
  return (
    <View style={{ gap: 4 }}>
      {events.map((event) => (
        <EventRow key={event.id} event={event} />
      ))}
    </View>
  );
}
