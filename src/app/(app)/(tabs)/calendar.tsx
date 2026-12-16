import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { EventCards, KindIcon, KINDS } from '@/components/event-card';
import { Screen } from '@/components/plain';
import { Text } from '@/components/text';
import { useI18n } from '@/i18n';
import { useAddEvent } from '@/lib/add-event';
import { monthGrid, todayIso } from '@/lib/dates';
import { doneKey, useDoneEvents } from '@/lib/done-events';
import { EVENT_KIND_ORDER, kindKey } from '@/lib/event-kinds';
import { expandEvents } from '@/lib/repeat';
import { useSession, type EventKind } from '@/providers/session';
import { useColors } from '@/lib/theme';

type CalendarFilter = 'all' | EventKind;

const WEEKDAY_KEYS = ['cal.wd0', 'cal.wd1', 'cal.wd2', 'cal.wd3', 'cal.wd4', 'cal.wd5', 'cal.wd6'] as const;
// "Other" goes last.
const FILTERS: CalendarFilter[] = ['all', ...EVENT_KIND_ORDER.filter((kind) => kind !== 'other'), 'vaccine', 'other'];
const sectionTitle = { fontSize: 24, fontWeight: '500' } as const;
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Calendar tab: a month calendar and the events of the chosen day. Events are added from the middle tab button. */
export default function CalendarScreen() {
  const c = useColors();
  const { session, events } = useSession();
  const pets = session?.pets ?? [];
  // One pet's events when its avatar is picked; everyone's otherwise. An only pet is always the picked one.
  const [picked, setPetId] = useState<string | null>(null);
  const petId = pets.length === 1 ? pets[0].id : picked;
  const addEvent = useAddEvent();
  const { t, locale } = useI18n();
  const [selected, setSelected] = useState(todayIso);
  const [filter, setFilter] = useState<CalendarFilter>('all');
  const today = todayIso();

  // Repeating events are spread over a window around today (a year back, two ahead).
  const shown = useMemo(() => {
    const now = new Date();
    return expandEvents(events, `${now.getFullYear() - 1}-01-01`, `${now.getFullYear() + 2}-12-31`);
  }, [events]);
  const [showDone, setShowDone] = useState(false);
  const done = useDoneEvents();
  const visibleEvents = useMemo(
    () =>
      shown.filter(
        (event) =>
          (filter === 'all' || event.kind === filter) && (!petId || event.petId === petId) && (showDone || !done.has(doneKey(event))),
      ),
    [shown, filter, petId, showDone, done],
  );
  // The kinds of events on each day: they become the little coloured dots under the day.
  const marked = useMemo(() => {
    const byDay = new Map<string, EventKind[]>();
    for (const event of visibleEvents) {
      const kinds = byDay.get(event.date) ?? [];
      if (!kinds.includes(event.kind)) kinds.push(event.kind);
      byDay.set(event.date, kinds);
    }
    return byDay;
  }, [visibleEvents]);
  const [view, setView] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const shift = (delta: number) => {
    const next = new Date(view.year, view.month + delta, 1);
    setView({ year: next.getFullYear(), month: next.getMonth() });
  };
  const dayEvents = useMemo(
    () => visibleEvents.filter((event) => event.date === selected).sort((a, b) => (a.time ?? '').localeCompare(b.time ?? '')),
    [visibleEvents, selected]
  );
  const dayTitle = capitalize(new Date(`${selected}T12:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }));
  const monthTitle = capitalize(new Date(view.year, view.month, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' }));

  // Six weeks cover any month; weeks wholly outside it are left out.
  const cells = monthGrid(view.year, view.month);
  const weeks = [0, 7, 14, 21, 28, 35].map((start) => cells.slice(start, start + 7)).filter((week) => week.some((cell) => cell.inMonth));

  return (
    <Screen underMenu>
      {pets.length > 0 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {/* No gap: the room each avatar keeps for its ring leaves 4pt between the ring and the next one. */}
          {pets.map((pet) => {
            const active = pet.id === petId;
            return (
              <Pressable
                key={pet.id}
                accessibilityRole="button"
                accessibilityLabel={pet.name}
                accessibilityState={{ selected: active }}
                onPress={() => setPetId(active ? null : pet.id)}
                style={{ width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: active ? c.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 44, height: 44, borderRadius: 22, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c.card }}>
                  {pet.photo ? (
                    <Image source={{ uri: pet.photo }} style={{ width: 44, height: 44 }} contentFit="cover" />
                  ) : (
                    // Two pets of a kind share an icon, so the initial tells them apart.
                    <Text style={{ fontSize: 18, fontWeight: '600', color: c.muted }}>{pet.name.slice(0, 1).toUpperCase()}</Text>
                  )}
                </View>
              </Pressable>
            );
          })}
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8, marginLeft: 8 }}>
            <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 14 }}>
              {t('filter.showDone')}
            </Text>
            <Switch accessibilityLabel={t('filter.showDone')} value={showDone} onValueChange={setShowDone} trackColor={{ true: c.switchOn }} />
          </View>
        </View>
      ) : null}
      {/* The kinds as labels in one row from edge to edge: the one cut off at the right shows there are more. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 4 }}>
        {FILTERS.map((value) => {
          const active = filter === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setFilter(value)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 10, borderRadius: 18, backgroundColor: active ? c.highlight : c.card }}>
              {value === 'all' ? (
                // Four tiles for "every kind"; the same size as the kind icons beside it.
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={active ? c.onHighlight : c.ink} strokeWidth={2} strokeLinejoin="round">
                  <Path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
                </Svg>
              ) : (
                <KindIcon kind={value} size={16} />
              )}
              <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '500', color: active ? c.onHighlight : c.ink }}>{value === 'all' ? t('calendar.filterAll') : t(kindKey(value))}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* The screen's 12pt gap plus 4 makes 16pt under a title, as on the home tab. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <Text accessibilityRole="header" style={[sectionTitle, { flex: 1 }]}>
          {monthTitle}
        </Text>
        <RoundButton label={t('calendar.prev')} path="M10 3 5 8l5 5" onPress={() => shift(-1)} />
        <RoundButton label={t('calendar.next')} path="m6 3 5 5-5 5" onPress={() => shift(1)} />
      </View>

      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', paddingVertical: 4 }}>
          {WEEKDAY_KEYS.map((key) => (
            <Text key={key} style={{ flex: 1, textAlign: 'center', fontSize: 10, fontWeight: '500', color: c.accent }}>
              {t(key).toUpperCase()}
            </Text>
          ))}
        </View>
        {weeks.map((week) => (
          <View key={week[0].iso} style={{ flexDirection: 'row' }}>
            {week.map((cell) => {
              if (!cell.inMonth) return <View key={cell.iso} style={{ flex: 1 }} />;
              const isSelected = cell.iso === selected;
              return (
                <Pressable
                  key={cell.iso}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => setSelected(cell.iso)}
                  style={{
                    flex: 1,
                    height: 48,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isSelected ? c.selectedDay : 'transparent',
                  }}>
                  <Text style={{ fontSize: 16, fontWeight: cell.iso === today ? '700' : '500', color: cell.iso === today ? c.accent : c.ink }}>
                    {cell.day}
                  </Text>
                  {/* A dot in each kind's colour, laid over the bottom so the number stays in the middle. */}
                  <View style={{ position: 'absolute', bottom: 6, flexDirection: 'row', gap: 2 }}>
                    {(marked.get(cell.iso) ?? []).slice(0, 3).map((kind) => (
                      <View key={kind} style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: KINDS[kind].color }} />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4, marginBottom: 4 }}>
        <Text accessibilityRole="header" style={[sectionTitle, { flex: 1 }]}>
          {dayTitle}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('tab.add')}
          onPress={() => addEvent(filter === 'all' ? { date: selected } : { date: selected, kind: filter })}
          hitSlop={8}
          style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.ink }}>
          <Svg width={16} height={16} viewBox="0 0 16 16" stroke={c.onInk} strokeWidth={2} strokeLinecap="round">
            <Path d="M8 2v12M2 8h12" />
          </Svg>
        </Pressable>
      </View>
      {dayEvents.length > 0 ? (
        // A fresh list for another date or filter, so its cards appear in place instead of gliding there.
        <EventCards key={`${selected}-${petId}-${filter}-${showDone}`} events={dayEvents} />
      ) : (
        <View style={{ flexGrow: 1, paddingVertical: 32, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <Svg width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="#9A9A9A" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M8 3v4M16 3v4" />
          </Svg>
          <Text style={{ color: c.muted }}>{t('events.nothingPlanned')}</Text>
        </View>
      )}
    </Screen>
  );
}

function RoundButton({ label, path, onPress }: { label: string; path: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card }}>
      <Svg width={16} height={16} viewBox="0 0 16 16" fill="none" stroke={c.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <Path d={path} />
      </Svg>
    </Pressable>
  );
}
