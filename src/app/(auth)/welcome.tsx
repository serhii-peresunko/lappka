import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback, useEffect } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FloatingReminder } from '@/components/floating-reminder';
import { Button } from '@/components/ui/button';
import { LogoMark } from '@/components/ui/logo-mark';
import { Spacing } from '@/constants/theme';
import { HANDWRITTEN_FONT } from '@/constants/typography';
import { useRotatingColor } from '@/hooks/use-rotating-color';
import { useI18n } from '@/i18n';
import { kindKey } from '@/lib/event-kinds';

/** The colour of the app's name. */
const TITLE_COLOR = '#FFFFFF';

// Credit for the photo is in assets/images/CREDITS.md.
const PHOTO = require('../../../assets/images/welcome-dog-color.jpg');

/** First screen: a full-screen photo, with the app's name, its paw and the two buttons at the bottom. */
export default function WelcomeScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { height } = useWindowDimensions();
  const pawColor = useRotatingColor();
  // The photo breathes: a slow zoom in and back out.
  const zoom = useSharedValue(1);
  useEffect(() => {
    zoom.set(withRepeat(withTiming(1.1, { duration: 9000, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [zoom]);
  const zooming = useAnimatedStyle(() => ({ transform: [{ scale: zoom.get() }] }));
  // White clock and battery over the photo, only while this screen is in front.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, [])
  );
  const go = (mode: 'sign-up' | 'sign-in') => router.push({ pathname: '/auth', params: { mode } });

  return (
    <View style={styles.root}>
      <Animated.Image source={PHOTO} style={[styles.photo, zooming]} resizeMode="cover" />
      {/* Darkens the top and the bottom, so the white logo and text read on the photo. */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(0,0,0,0.45)', 'transparent', 'transparent', 'rgba(0,0,0,0.78)', 'rgba(0,0,0,0.97)']}
        locations={[0, 0.22, 0.36, 0.66, 0.9]}
        style={StyleSheet.absoluteFill}
      />
      {/* On and around the dog, clear of the eye: medication sits on the cheek. */}
      <FloatingReminder
        kind="vaccine"
        title={t(kindKey('vaccine'))}
        when={t('welcome.demoVaccine')}
        tilt={-4}
        size={0.94}
        delay={500}
        style={{ top: height * 0.2, right: 56 }}
      />
      <FloatingReminder
        kind="grooming"
        title={t(kindKey('grooming'))}
        when={t('welcome.demoGrooming')}
        tilt={4}
        size={0.88}
        delay={750}
        style={{ top: height * 0.47, right: 44 }}
      />
      <FloatingReminder
        kind="medication"
        title={t(kindKey('medication'))}
        when={t('welcome.demoMedication')}
        tilt={-4}
        size={0.74}
        delay={1000}
        style={{ top: height * 0.36, left: 44 }}
      />
      <SafeAreaView style={styles.safe}>
        <View style={styles.bottom}>
          <Animated.View entering={FadeInDown.delay(150).duration(600)} >
            {/*
              One Text per line, pulled together by a negative margin: a lineHeight tighter than the face's own
              cuts the tops off tall letters on iOS. Plain Text, as ThemedText would swap the face.
            */}
            <View accessible accessibilityRole="header" accessibilityLabel={t('welcome.title').replace('\n', ' ')} style={styles.title}>
              {t('welcome.title')
                .split('\n')
                .map((line, index) => (
                  <View key={line} style={[styles.titleLine, index > 0 && styles.nextLine]}>
                    <Text style={styles.headline}>{line}</Text>
                    {/* The paw follows the first word's last letter like a doodle, in a new pastel on every visit
                      (the sign-up button wears the same one). */}
                    {index === 0 ? (
                      <View style={styles.paw}>
                        <LogoMark width={60} color={pawColor} />
                      </View>
                    ) : null}
                  </View>
                ))}
            </View>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(350).duration(600)} style={styles.actions}>
            <Button variant="onPhoto" title={t('welcome.signIn')} onPress={() => go('sign-in')} />
            {/* The main action is solid, in the same pastel as the paw. */}
            <Button variant="outline" fill={pawColor} title={t('welcome.signUp')} onPress={() => go('sign-up')} />
          </Animated.View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  // A bundled image carries its own size, so the width and height must be set to fill the screen.
  photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  safe: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: Spacing.four },
  bottom: { gap: Spacing.four, paddingBottom: Spacing.three },
  // Set a little askew, like a note written by hand.
  title: { alignSelf: 'flex-start', marginLeft: -6, transform: [{ rotate: '-4deg' }] },
  // No lineHeight: each line keeps the face's full height. The side padding leaves room for the strokes' overhang.
  headline: { color: TITLE_COLOR, fontFamily: HANDWRITTEN_FONT, fontSize: 100, paddingHorizontal: 10 },
  titleLine: { flexDirection: 'row', alignItems: 'center' },
  nextLine: { marginTop: -57 },
  // Tipped, so it looks drawn by the same hand.
  paw: { marginTop: -14, marginLeft: -2, transform: [{ rotate: '14deg' }] },
  actions: { gap: 10 },
});
