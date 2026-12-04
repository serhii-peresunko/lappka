import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeInLeft, FadeInRight, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { MaterialGlyph } from '@/components/ui/material-glyph';
import { Colors } from '@/constants/theme';

/** How long the slide-in takes. */
const SLIDE_MS = 300;
/** How far a card floats, in points, and how long one way takes: slow enough to be barely noticed. */
const FLOAT_RISE = 5;
const FLOAT_MS = 3600;

type FloatingReminderProps = {
  icon: 'content_cut' | 'medication' | 'vaccines';
  /** The colour of the circle behind the icon. */
  tint: string;
  title: string;
  when: string;
  /** Tilt in degrees. */
  tilt: number;
  /** 1 is the designed size. Real sizes are multiplied (not a zoom), so text stays sharp. */
  size?: number;
  /** The side it slides in from. */
  from: 'left' | 'right';
  /** When it slides in, in milliseconds; the floating starts later by a share of it, so the cards move as a wave. */
  delay: number;
  style?: StyleProp<ViewStyle>;
};

/** A small reminder card that slides in and then floats very slowly: a taste of what the app does. */
export function FloatingReminder({ icon, tint, title, when, tilt, size = 1, from, delay, style }: FloatingReminderProps) {
  const px = (value: number) => value * size;
  const slide = from === 'left' ? FadeInLeft : FadeInRight;
  const wave = useSharedValue(0);
  useEffect(() => {
    // The slides are only 70 ms apart; stretched, the same gaps keep the cards well out of step.
    wave.set(withDelay(SLIDE_MS + delay * 6, withRepeat(withTiming(1, { duration: FLOAT_MS, easing: Easing.inOut(Easing.sin) }), -1, true)));
  }, [wave, delay]);
  const floating = useAnimatedStyle(() => ({ transform: [{ translateY: wave.get() * -FLOAT_RISE }, { rotate: `${tilt}deg` }] }));

  return (
    // Decoration only, so screen readers skip it. The outer view slides in; the inner one floats, tilted.
    <Animated.View
      entering={slide.delay(delay).duration(SLIDE_MS).easing(Easing.out(Easing.cubic))}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={style}>
      <Animated.View style={[styles.card, { gap: px(8), padding: px(6), paddingRight: px(15) }, floating]}>
        <View style={[styles.circle, { width: px(28), height: px(28), borderRadius: px(14), backgroundColor: tint }]}>
          <MaterialGlyph name={icon} color={Colors.light.text} size={px(14)} />
        </View>
        <View>
          <ThemedText allowFontScaling={false} style={[styles.title, { fontSize: px(12), lineHeight: px(15) }]}>
            {title}
          </ThemedText>
          <ThemedText allowFontScaling={false} style={[styles.when, { fontSize: px(9), lineHeight: px(12) }]}>
            {when}
          </ThemedText>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  circle: { alignItems: 'center', justifyContent: 'center' },
  title: { color: '#000000', fontWeight: '600' },
  when: { color: Colors.light.textSecondary, fontWeight: '500' },
});
