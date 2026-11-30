import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { SymbolIcon } from '@/components/ui/symbol-icon';
import { Colors } from '@/constants/theme';
import { KIND_CARD, KIND_ICONS } from '@/lib/event-kinds';
import type { EventKind } from '@/providers/session';

type FloatingReminderProps = {
  kind: EventKind;
  title: string;
  when: string;
  /** Tilt in degrees. */
  tilt: number;
  /** How big the card is: 1 is the middle size. Real sizes are multiplied (not a zoom), so text stays sharp. */
  size?: number;
  /** When it flies in, in milliseconds; it also offsets the drifting, so the cards do not move in step. */
  delay: number;
  style?: StyleProp<ViewStyle>;
};

/** A small reminder card that flies in and then drifts up and down: a taste of what the app does. */
export function FloatingReminder({ kind, title, when, tilt, size = 1, delay, style }: FloatingReminderProps) {
  const px = (value: number) => Math.round(value * size);
  const drift = useSharedValue(0);
  useEffect(() => {
    drift.set(withDelay(delay, withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }), -1, true)));
  }, [drift, delay]);
  const moving = useAnimatedStyle(() => ({ transform: [{ translateY: drift.get() * -9 }, { rotate: `${tilt}deg` }] }));

  return (
    // Decoration only, so screen readers skip it. The outer view flies in; the inner one drifts.
    <Animated.View
      entering={FadeInDown.delay(delay).springify().damping(14)}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.place, style]}>
      <Animated.View style={[styles.card, { gap: px(10), padding: px(8), paddingRight: px(16) }, moving]}>
        <View style={[styles.circle, { width: px(40), height: px(40), borderRadius: px(20), backgroundColor: KIND_CARD[kind] }]}>
          <SymbolIcon {...KIND_ICONS[kind]} color={Colors.light.text} size={px(18)} />
        </View>
        <View>
          <ThemedText style={[styles.title, { fontSize: px(14), lineHeight: px(18) }]}>{title}</ThemedText>
          <ThemedText style={[styles.when, { fontSize: px(12), lineHeight: px(15) }]}>{when}</ThemedText>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.95)',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  circle: { alignItems: 'center', justifyContent: 'center' },
  title: { color: '#000000', fontWeight: '700' },
  when: { color: Colors.light.textSecondary, fontWeight: '500' },
});
