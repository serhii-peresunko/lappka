import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, kindIcon } from '@/components/icons';
import { PetAvatar } from '@/components/pet-card';
import { FONT_MEDIUM, Text } from '@/components/text';
import { useEventActions } from '@/hooks/use-event-actions';
import { useI18n } from '@/i18n';
import { doneKey, toggleDone, useDoneEvents } from '@/lib/done-events';
import { kindKey } from '@/lib/event-kinds';
import { PURPLE_LINE, PURPLE_SOFT, RED } from '@/lib/theme';
import type { Pet, PetEvent } from '@/providers/session';

const DATE_WIDTH = 72;

/** The day card at the left of a day's first event: month, day of the month, weekday. */
function DateCard({ date }: { date: string }) {
  const { locale } = useI18n();
  const day = new Date(`${date}T12:00:00`);
  return (
    <View style={styles.date}>
      <View>
        <Text style={[styles.dateText, styles.month]}>{day.toLocaleDateString(locale, { month: 'short' }).replace('.', '').toUpperCase()}</Text>
        <Text style={[styles.dateText, styles.dayNumber]}>{day.getDate()}</Text>
        <Text style={[styles.dateText, styles.weekday]} numberOfLines={1}>
          {day.toLocaleDateString(locale, { weekday: 'short' }).replace('.', '').toUpperCase()}
        </Text>
      </View>
    </View>
  );
}

/**
 * One event on the home list: the day (only at the first event of a day), then a card with the pet, the type,
 * the time and the type's icon. The tick before the line marks the event done.
 */
export function EventRow({ event, pet, showDate }: { event: PetEvent; pet?: Pet; showDate: boolean }) {
  const { t } = useI18n();
  const open = useEventActions();
  const done = useDoneEvents().has(doneKey(event));

  return (
    <View style={styles.row}>
      {showDate ? <DateCard date={event.date} /> : <View style={{ width: DATE_WIDTH }} />}
      <Pressable accessibilityRole="button" onPress={() => open(event)} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={t('event.done')}
          accessibilityState={{ checked: done }}
          hitSlop={10}
          onPress={() => toggleDone(event)}
          style={[styles.check, done && styles.checkDone]}>
          {done ? <Icon name="check" color="#FFFFFF" size={18} stroke={2} /> : null}
        </Pressable>
        <View style={styles.line} />
        {pet ? (
          <View style={styles.avatar}>
            <PetAvatar pet={pet} size={40} />
          </View>
        ) : null}
        <View style={[styles.text, done && styles.done]}>
          <Text style={styles.title} numberOfLines={1}>
            {t(kindKey(event.kind))}
          </Text>
          <Text style={styles.time} numberOfLines={1}>
            {event.time ?? t('event.allDay')}
          </Text>
        </View>
        <View style={styles.kind}>
          <Icon name={kindIcon(event.kind)} color="#000000" size={26} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  // A 72×72 card with the day number in the exact middle; the month sits right above it and the weekday right below it.
  date: { width: DATE_WIDTH, height: DATE_WIDTH, borderRadius: 12, borderCurve: 'continuous', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  dateText: { fontFamily: FONT_MEDIUM, textAlign: 'center' },
  month: { position: 'absolute', bottom: '100%', left: -20, right: -20, marginBottom: -2, fontSize: 10, color: RED },
  dayNumber: { fontSize: 24, color: '#000000' },
  weekday: { position: 'absolute', top: '100%', left: -20, right: -20, marginTop: -2, fontSize: 11, color: 'rgba(0, 0, 0, 0.5)' },
  // 72 high, 16 in from both sides and 16 between all the blocks: tick, line, avatar, text, icon.
  card: { flex: 1, height: DATE_WIDTH, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 16, borderRadius: 12, borderCurve: 'continuous', backgroundColor: '#FFFFFF' },
  pressed: { opacity: 0.6 },
  line: { width: 2, height: 42, borderRadius: 40, backgroundColor: PURPLE_LINE },
  avatar: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: '#DBD5D0', backgroundColor: '#FFFFFF', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  // The tick to mark the event done.
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: '#C9C5BF', alignItems: 'center', justifyContent: 'center' },
  checkDone: { borderColor: '#000000', backgroundColor: '#000000' },
  done: { opacity: 0.45 },
  title: { fontFamily: FONT_MEDIUM, fontSize: 20, lineHeight: 26, color: '#000000' },
  time: { fontFamily: FONT_MEDIUM, fontSize: 12, lineHeight: 20, color: 'rgba(0, 0, 0, 0.5)' },
  kind: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: PURPLE_SOFT },
});
