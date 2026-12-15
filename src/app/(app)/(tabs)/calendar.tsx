import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Choice, EventList, Screen } from '@/components/plain';
import { Button, Text } from '@/components/text';
import { useI18n } from '@/i18n';
import { useAddEvent } from '@/lib/add-event';
import { monthGrid, todayIso } from '@/lib/dates';
import { EVENT_KIND_ORDER, kindKey } from '@/lib/event-kinds';
import { expandEvents } from '@/lib/repeat';
import { useSession, type EventKind } from '@/providers/session';

type CalendarFilter = 'all' | EventKind;

const WEEKDAY_KEYS = ['cal.wd0', 'cal.wd1', 'cal.wd2', 'cal.wd3', 'cal.wd4', 'cal.wd5', 'cal.wd6'] as const;
// "Other" goes last.
const FILTERS: CalendarFilter[] = ['all', ...EVENT_KIND_ORDER.filter((kind) => kind !== 'other'), 'vaccine', 'other'];
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Calendar tab: a month calendar and the events of the chosen day. Events are added from the middle tab button. */
export default function CalendarScreen() {
  const { events } = useSession();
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
  const visibleEvents = useMemo(() => shown.filter((event) => filter === 'all' || event.kind === filter), [shown, filter]);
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

  return (
    <Screen underMenu>
      <Text accessibilityRole="header">{monthTitle}</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Button title={t('calendar.prev')} onPress={() => shift(-1)} />
        <Button title={t('calendar.next')} onPress={() => shift(1)} />
      </View>

      <View style={{ flexDirection: 'row' }}>
        {WEEKDAY_KEYS.map((key) => (
          <Text key={key} style={{ width: `${100 / 7}%`, textAlign: 'center' }}>
            {t(key)}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {monthGrid(view.year, view.month).map((cell) => {
          const isSelected = cell.iso === selected;
          const count = marked.get(cell.iso)?.length ?? 0;
          return (
            <View key={cell.iso} style={{ width: `${100 / 7}%`, alignItems: 'center' }}>
              {cell.inMonth ? (
                <Button
                  title={`${isSelected ? '[' : cell.iso === today ? '(' : ''}${cell.day}${isSelected ? ']' : cell.iso === today ? ')' : ''}${count ? '•' : ''}`}
                  onPress={() => setSelected(cell.iso)}
                />
              ) : null}
            </View>
          );
        })}
      </View>

      {FILTERS.map((value) => (
        <Choice key={value} label={value === 'all' ? t('calendar.filterAll') : t(kindKey(value))} selected={filter === value} onPress={() => setFilter(value)} />
      ))}

      <Text accessibilityRole="header">{dayTitle}</Text>
      <Button title={t('tab.add')} onPress={() => addEvent(filter === 'all' ? { date: selected } : { date: selected, kind: filter })} />
      <EventList events={dayEvents} />
    </Screen>
  );
}
