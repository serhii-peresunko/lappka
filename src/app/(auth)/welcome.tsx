import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Backdrop } from '@/components/backdrop';
import { KindIcon, KINDS } from '@/components/event-card';
import { PetIcon } from '@/components/pet-icons';
import { Text } from '@/components/text';
import { useI18n } from '@/i18n';
import { kindKey } from '@/lib/event-kinds';
import { useColors } from '@/lib/theme';

/** First screen: the name, a glimpse of the app and the two ways in. */
export default function WelcomeScreen() {
  const c = useColors();
  const router = useRouter();
  const { t } = useI18n();
  const go = (mode: 'sign-up' | 'sign-in') => router.push({ pathname: '/auth', params: { mode } });
  const samples = [
    { kind: 'vaccine', title: t('welcome.demoVaccineTitle'), when: t('welcome.demoVaccine') },
    { kind: 'grooming', title: t(kindKey('grooming')), when: t('welcome.demoGrooming') },
    { kind: 'medication', title: t(kindKey('medication')), when: t('welcome.demoMedication') },
  ] as const;

  return (
    <View style={{ flex: 1 }}>
      <Backdrop />
      <SafeAreaView style={{ flex: 1, padding: 16 }}>
        <View style={{ flex: 1, justifyContent: 'center', gap: 40 }}>
          <View style={{ alignItems: 'center', gap: 16 }}>
            <View style={{ width: 88, height: 88, borderRadius: 24, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: c.ink }}>
              <PetIcon type="dog" color={c.onInk} size={52} />
            </View>
            <View style={{ alignItems: 'center', gap: 4 }}>
              <Text accessibilityRole="header" style={{ fontSize: 40, fontWeight: '700' }}>
                Lappka
              </Text>
              <Text style={{ fontSize: 17, color: c.muted, textAlign: 'center' }}>{t('welcome.title')}</Text>
            </View>
          </View>
          {/* What the app is for, shown rather than told: a few events as the home tab draws them. */}
          <View style={{ gap: 8 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {samples.map((sample, index) => (
              <Animated.View
                key={sample.kind}
                entering={FadeInDown.delay(150 * index).duration(400)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, backgroundColor: c.card }}>
                <View style={{ width: 4, height: 32, borderRadius: 2, backgroundColor: KINDS[sample.kind].color }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '500' }}>{sample.title}</Text>
                  <Text style={{ fontSize: 12, color: c.muted }}>{sample.when}</Text>
                </View>
                <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: KINDS[sample.kind].pale }}>
                  <KindIcon kind={sample.kind} />
                </View>
              </Animated.View>
            ))}
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <Pressable accessibilityRole="button" onPress={() => go('sign-up')} style={[styles.button, { backgroundColor: c.ink }]}>
            <Text style={{ fontSize: 17, color: c.onInk }}>{t('welcome.signUp')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => go('sign-in')} style={[styles.button, { borderWidth: 1, borderColor: c.ink }]}>
            <Text style={{ fontSize: 17 }}>{t('welcome.signIn')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  button: { height: 52, borderRadius: 12, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
});
