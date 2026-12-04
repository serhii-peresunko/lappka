import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { SymbolIcon } from '@/components/ui/symbol-icon';
import { Colors } from '@/constants/theme';
import { useEventActions } from '@/hooks/use-event-actions';
import { useI18n } from '@/i18n';
import { KIND_CARD, KIND_ICONS, kindKey } from '@/lib/event-kinds';
import type { PetEvent } from '@/providers/session';

type Group = { date: string; items: PetEvent[] };

/** Events in the order given, one group per day. */
export function groupByDay(events: PetEvent[]): Group[] {
  const list: Group[] = [];
  for (const event of events) {
    const last = list[list.length - 1];
    if (last && last.date === event.date) last.items.push(event);
    else list.push({ date: event.date, items: [event] });
  }
  return list;
}

/**
 * Events as a list of cards that match the home screen: the kind's pale colour, its icon in a white circle,
 * the name with the note under it, and the time on the right. A tap opens the event (change or delete).
 * `withDate` adds the day to each card, for lists that span several days.
 */
export function EventTimeline({ groups, withDate = false }: { groups: Group[]; withDate?: boolean }) {
  const { t, locale } = useI18n();
  const openEvent = useEventActions();

  return (
    <View style={styles.list}>
      {groups.flatMap((group) =>
        group.items.map((event) => {
          const day = new Date(`${event.date}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' }).replace('.', '');
          const note = [withDate ? day : '', event.description].filter(Boolean).join(' · ');
          return (
            <Pressable
              key={event.id}
              accessibilityRole="button"
              onPress={() => openEvent(event)}
              style={({ pressed }) => [styles.card, { backgroundColor: KIND_CARD[event.kind] }, pressed && { opacity: 0.7 }]}>
              <View style={styles.circle}>
                <SymbolIcon {...KIND_ICONS[event.kind]} color={Colors.light.text} size={20} />
              </View>
              <View style={styles.what}>
                <ThemedText style={styles.title} numberOfLines={2}>
                  {t(kindKey(event.kind))}
                </ThemedText>
                {note ? (
                  <ThemedText style={styles.note} numberOfLines={2}>
                    {note}
                  </ThemedText>
                ) : null}
              </View>
              <ThemedText style={event.time ? styles.time : styles.allDay} numberOfLines={1}>
                {event.time ?? t('event.allDay')}
              </ThemedText>
            </Pressable>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 80, padding: 16, borderRadius: 12 },
  circle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  what: { flex: 1, gap: 2 },
  title: { fontSize: 17, lineHeight: 21, fontWeight: '700', letterSpacing: -0.4 },
  note: { color: Colors.light.textSecondary, fontSize: 12, lineHeight: 16, fontWeight: '500' },
  time: { fontSize: 20, lineHeight: 24, fontWeight: '600', fontVariant: ['tabular-nums'] },
  allDay: { fontSize: 13, lineHeight: 17, fontWeight: '600' },
});
