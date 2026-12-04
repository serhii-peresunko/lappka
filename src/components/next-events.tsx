import { useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, scrollTo, useAnimatedRef, useDerivedValue, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { NothingPlanned } from '@/components/nothing-planned';
import { ThemedText } from '@/components/themed-text';
import { SymbolIcon } from '@/components/ui/symbol-icon';
import { Colors, Spacing } from '@/constants/theme';
import { useEventActions } from '@/hooks/use-event-actions';
import { useI18n } from '@/i18n';
import { todayIso } from '@/lib/dates';
import { KIND_CARD, KIND_DOT, KIND_ICONS, kindKey } from '@/lib/event-kinds';
import { upcomingEvents } from '@/lib/repeat';
import { useSession } from '@/providers/session';

const MAX_CARDS = 20;
const CARD_WIDTH = 177;
// A square with 16 on every side: one block at the top, one at the bottom.
const CARD_HEIGHT = CARD_WIDTH;
const GAP = 8;
// The hint: the row slides this far left and returns once, to show that it scrolls.
const HINT_OFFSET = 56;

/**
 * The next events as square cards in a sideways row: the kind's name and the note at the top; at the bottom the
 * date and time on the left and the kind's icon on the right. A tap opens the event.
 */
export function NextEvents() {
  const { t, locale } = useI18n();
  const { events } = useSession();
  const openEvent = useEventActions();
  const upcoming = useMemo(() => upcomingEvents(events).slice(0, MAX_CARDS), [events]);

  const today = todayIso();
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const hintX = useSharedValue(0);
  const hasMore = upcoming.length > 2;
  // Drives the row's offset frame by frame, so the nudge eases in and out.
  useDerivedValue(() => {
    scrollTo(scroll, hintX.get(), 0, false);
  });
  useEffect(() => {
    if (!hasMore) return;
    // Once, a moment after the screen shows: a slow nudge sideways and back.
    hintX.set(
      withDelay(
        900,
        withSequence(withTiming(HINT_OFFSET, { duration: 800, easing: Easing.inOut(Easing.cubic) }), withTiming(0, { duration: 900, easing: Easing.inOut(Easing.cubic) })),
      ),
    );
    return () => cancelAnimation(hintX);
  }, [hasMore, hintX]);

  if (upcoming.length === 0) {
    return <NothingPlanned />;
  }

  return (
    <Animated.ScrollView
      ref={scroll}
      // A finger on the row ends the hint at once.
      onScrollBeginDrag={() => cancelAnimation(hintX)}
      horizontal
      // Responds to a swipe even when there are too few cards to move.
      alwaysBounceHorizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={CARD_WIDTH + GAP}
      style={styles.scroll}
      contentContainerStyle={styles.row}>
      {upcoming.map((event, index) => {
        const date = new Date(`${event.date}T12:00:00`);
        const shortDay = date.toLocaleDateString(locale, { weekday: 'short' }).replace('.', '');
        const weekday = shortDay.charAt(0).toUpperCase() + shortDay.slice(1).toLowerCase();
        const dayMonth = date.toLocaleDateString(locale, { day: 'numeric', month: 'short' }).replace('.', '');
        return (
          <Pressable
            key={event.id}
            accessibilityRole="button"
            onPress={() => openEvent(event)}
            style={({ pressed }) => [
              styles.card,
              // Every card wears a very pale shade of its kind's colour.
              { backgroundColor: KIND_CARD[event.kind] },
              pressed && { opacity: 0.7 },
            ]}>
            {/* The very next event stands out: a flat, stronger shade of its kind's colour over the pale one. */}
            {index === 0 ? (
              <View pointerEvents="none" style={[styles.gradient, { backgroundColor: `${KIND_DOT[event.kind]}26` }]} />
            ) : null}
            {/* Top: what it is, with the owner's note under it (two lines at most; the rest shows when opened). */}
            <View style={styles.what}>
              <ThemedText style={styles.title} numberOfLines={2}>
                {t(kindKey(event.kind))}
              </ThemedText>
              {event.description ? (
                <ThemedText style={styles.note} numberOfLines={2}>
                  {event.description}
                </ThemedText>
              ) : null}
            </View>
            {/* Bottom: the date (or "Today") over the time on the left, the kind's icon on the right. */}
            <View style={styles.bottom}>
              <View style={styles.when}>
                <ThemedText style={styles.date} numberOfLines={1}>
                  {/* Today is named; every other day shows its short weekday and date: "Нд, 29 лист". */}
                  {event.date === today ? t('today') : `${weekday}, ${dayMonth}`}
                </ThemedText>
                <ThemedText style={event.time ? styles.time : styles.allDay} numberOfLines={1}>
                  {event.time ?? t('event.allDay')}
                </ThemedText>
              </View>
              <View style={styles.kindCircle}>
                <SymbolIcon {...KIND_ICONS[event.kind]} color={Colors.light.text} size={20} />
              </View>
            </View>
          </Pressable>
        );
      })}
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  // The row runs to the screen edges, so the next card peeks in.
  scroll: { marginHorizontal: -Spacing.three, flexGrow: 0 },
  row: { gap: GAP, paddingHorizontal: Spacing.three },
  // Inside the card's edge, so its corners are one point tighter.
  gradient: { ...(StyleSheet.absoluteFill as object), borderRadius: 11 },
  // The edge is faint: just enough to part a pale card from the pale page.
  card: { width: CARD_WIDTH, height: CARD_HEIGHT, padding: 16, justifyContent: 'space-between', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(0,0,0,0.03)' },
  what: { gap: 4 },
  note: { color: Colors.light.textSecondary, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  bottom: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  // As tall as the icon circle beside it.
  when: { flex: 1, height: 48, justifyContent: 'center' },
  // A little see-through, so the card's colour shows in the circle too. Only the circle fades, not the icon.
  kindCircle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.75)' },
  time: { fontSize: 28, lineHeight: 32, fontWeight: '600', letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  // Words are wider than digits, so "All day" is set smaller, on the same line height.
  allDay: { fontSize: 15, lineHeight: 32, fontWeight: '600' },
  date: { color: Colors.light.textSecondary, fontSize: 12, lineHeight: 15, fontWeight: '500' },
  title: { fontSize: 17, lineHeight: 20, fontWeight: '700', letterSpacing: -0.4 },
});
