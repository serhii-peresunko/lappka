import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button, Text } from '@/components/text';
import { EventList, Screen } from '@/components/plain';
import { useI18n } from '@/i18n';
import { monthGrid, todayIso } from '@/lib/dates';
import { EVENT_KIND_ORDER, kindKey } from '@/lib/event-kinds';
import { expandEvents } from '@/lib/repeat';
import { useAddEvent } from '@/lib/add-event';
import { useSession, type EventKind } from '@/providers/session';

type CalendarFilter = 'all' | EventKind;

const WEEKDAY_KEYS = ['cal.wd0', 'cal.wd1', 'cal.wd2', 'cal.wd3', 'cal.wd4', 'cal.wd5', 'cal.wd6'] as const;
const FILTERS: CalendarFilter[] = ['all', ...EVENT_KIND_ORDER, 'vaccine'];
const CELL = { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 8 } as const;

/** Calendar tab: a month calendar and the events of the chosen day. Events are added from the middle tab button. */
export default function CalendarScreen() {
  const { events } = useSession();
  const addEvent = useAddEvent();
  const { t, locale } = useI18n();
  const [selected, setSelected] = useState(todayIso);
  const [filter, setFilter] = useState<CalendarFilter>('all');

  // Repeating events are spread over a window around today (a year back, two ahead).
  const shown = useMemo(() => {
    const now = new Date();
    return expandEvents(events, `${now.getFullYear() - 1}-01-01`, `${now.getFullYear() + 2}-12-31`);
  }, [events]);
  const visibleEvents = useMemo(
    () => shown.filter((event) => filter === 'all' || event.kind === filter),
    [shown, filter]
  );
  const marked = useMemo(() => new Set(visibleEvents.map((event) => event.date)), [visibleEvents]);
  const [view, setView] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const shift = (delta: number) => {
    const next = new Date(view.year, view.month + delta, 1);
    setView({ year: next.getFullYear(), month: next.getMonth() });
  };
  const dayEvents = useMemo(
    () =>
      visibleEvents
        .filter((event) => event.date === selected)
        .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? '')),
    [visibleEvents, selected]
  );
  const dayRaw = new Date(`${selected}T12:00:00`).toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const dayTitle = dayRaw.charAt(0).toUpperCase() + dayRaw.slice(1);
  const monthTitle = new Date(view.year, view.month, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' });

  return (
    <Screen underMenu>
      <Text accessibilityRole="header">{monthTitle}</Text>
      <Button title={t('calendar.prev')} onPress={() => shift(-1)} />
      <Button title={t('calendar.next')} onPress={() => shift(1)} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {WEEKDAY_KEYS.map((key) => (
          <View key={key} style={CELL}>
            <Text>{t(key)}</Text>
          </View>
        ))}
        {monthGrid(view.year, view.month).map((cell) => (
          <Pressable key={cell.iso} accessibilityRole="button" accessibilityState={{ selected: cell.iso === selected }} onPress={() => setSelected(cell.iso)} style={CELL}>
            {/* The chosen day is in brackets; a dot marks a day with events. */}
            <Text>{cell.inMonth ? (cell.iso === selected ? `[${cell.day}]` : cell.day) : ' '}</Text>
            <Text>{cell.inMonth && marked.has(cell.iso) ? '•' : ' '}</Text>
          </Pressable>
        ))}
      </View>
      {FILTERS.map((value) => (
        <Button key={value} title={`${filter === value ? '● ' : '○ '}${value === 'all' ? t('calendar.filterAll') : t(kindKey(value))}`} onPress={() => setFilter(value)} />
      ))}
      <Text accessibilityRole="header">{dayTitle}</Text>
      <Button title={t('tab.add')} onPress={() => addEvent(filter === 'all' ? { date: selected } : { date: selected, kind: filter })} />
      <EventList events={dayEvents} />
    </Screen>
  );
}
