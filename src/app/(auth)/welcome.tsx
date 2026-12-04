import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FloatingReminder } from '@/components/floating-reminder';
import { Button } from '@/components/ui/button';
import { PawMark } from '@/components/ui/paw-mark';
import { Brand, Fonts, Spacing } from '@/constants/theme';
import { HANDWRITTEN_FONT } from '@/constants/typography';
import { useI18n } from '@/i18n';

// The size of the photo on the design's 402 pt wide screen. Smaller screens scale it down with its cards.
const STAGE_WIDTH = 402;
const STAGE_HEIGHT = 466;
/** A card is centred in a box this wide, so its spot does not depend on how long its words are. */
const CARD_BOX = 280;
/** The cards are drawn this much bigger than in the first design. */
const CARD_SIZE = 1.14;

// The sand and the cocoa of the app's icon.
const TAGLINE_COLOR = '#F0B466';
const NAME_COLOR = '#4A2D05';

// The photo's white is tinted to the page's colour. Credit is in assets/images/CREDITS.md.
const PHOTO = require('../../../assets/images/welcome-pets.png');

/** Where each card's centre sits, as a share of the photo's width and height. */
const CARDS = [
  { id: 'grooming', icon: 'content_cut', tint: '#ECCFFF', title: 'kind.grooming', when: 'welcome.demoGrooming', x: 0.219, y: 0.516, tilt: -10, from: 'left', delay: 150 },
  { id: 'vaccine', icon: 'vaccines', tint: '#E8F8E0', title: 'welcome.demoVaccineTitle', when: 'welcome.demoVaccine', x: 0.428, y: 0.776, tilt: 6, from: 'left', delay: 220 },
  { id: 'medication', icon: 'medication', tint: '#FDF6CD', title: 'kind.medication', when: 'welcome.demoMedication', x: 0.808, y: 0.65, tilt: 11, from: 'right', delay: 290 },
] as const;

/** First screen: the app's name, a dog and a kitten with a few reminders around them, and the two buttons. */
export default function WelcomeScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { width } = useWindowDimensions();
  // The height left between the name and the buttons, known after the first layout.
  const [room, setRoom] = useState(0);
  const scale = Math.min(width / STAGE_WIDTH, room / STAGE_HEIGHT);
  const stage = { width: STAGE_WIDTH * scale, height: STAGE_HEIGHT * scale };
  const go = (mode: 'sign-up' | 'sign-in') => router.push({ pathname: '/auth', params: { mode } });

  return (
    <SafeAreaView style={styles.root}>
      <Animated.View entering={FadeInDown.duration(300)} style={styles.header}>
        <Text allowFontScaling={false} accessibilityRole="header" style={styles.name}>
          Lappka
        </Text>
        {/* Plain Text with no lineHeight: a tight one cuts the tops off this face's tall letters on iOS. */}
        <Text allowFontScaling={false} style={styles.tagline}>
          {t('welcome.title')}
        </Text>
      </Animated.View>

      <View style={styles.middle} onLayout={(event) => setRoom(event.nativeEvent.layout.height)}>
        {room > 0 ? (
          <View style={stage}>
            {/* Set a touch lower than the cards' frame, as in the design. */}
            <Image source={PHOTO} style={[stage, { transform: [{ translateY: 4 * scale }] }]} resizeMode="contain" accessible={false} />
            {CARDS.map((card) => (
              <View key={card.id} pointerEvents="none" style={[styles.spot, { left: card.x * stage.width - CARD_BOX / 2, top: card.y * stage.height - 20 * scale }]}>
                <FloatingReminder icon={card.icon} tint={card.tint} title={t(card.title)} when={t(card.when)} tilt={card.tilt} size={scale * CARD_SIZE} from={card.from} delay={card.delay} />
              </View>
            ))}
          </View>
        ) : null}
      </View>

      <Animated.View entering={FadeInDown.delay(100).duration(300)} style={styles.actions}>
        <Button
          variant="blackOutline"
          title={t('welcome.signIn')}
          icon={<PawMark width={20} color={Brand.ink} />}
          onPress={() => go('sign-in')}
        />
        <Button variant="black" title={t('welcome.signUp')} onPress={() => go('sign-up')} />
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Brand.page },
  // A fixed height: the photo's place below does not depend on how the two lines are set.
  header: { height: 120, alignItems: 'center' },
  // The name stands straight, in the system's rounded face (iOS); the handwritten line under it leans.
  name: { color: NAME_COLOR, fontFamily: Fonts.rounded, fontSize: 40.5, fontWeight: '500', marginTop: 20 },
  // The side padding leaves room for the strokes' overhang.
  tagline: { color: TAGLINE_COLOR, fontFamily: HANDWRITTEN_FONT, fontSize: 44, paddingHorizontal: 10, marginTop: -13, transform: [{ translateX: -1 }, { rotate: '-6deg' }] },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  spot: { position: 'absolute', width: CARD_BOX, alignItems: 'center' },
  actions: { gap: 6, paddingHorizontal: Spacing.three, paddingBottom: 22 },
});
