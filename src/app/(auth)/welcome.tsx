import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Backdrop } from '@/components/backdrop';
import { Text } from '@/components/text';
import { useI18n } from '@/i18n';
import { useColors } from '@/lib/theme';

/** First screen: the name, and the two ways in. */
export default function WelcomeScreen() {
  const c = useColors();
  const router = useRouter();
  const { t } = useI18n();
  const go = (mode: 'sign-up' | 'sign-in') => router.push({ pathname: '/auth', params: { mode } });

  return (
    <View style={{ flex: 1 }}>
      <Backdrop />
      <SafeAreaView style={{ flex: 1, padding: 16 }}>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={{ marginBottom: 16 }}>Lappka</Text>
          <Text>{t('welcome.title')}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable accessibilityRole="button" onPress={() => go('sign-in')} style={[styles.button, { borderWidth: 1, borderColor: c.ink }]}>
            <Text style={{ fontSize: 17 }}>{t('welcome.signIn')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => go('sign-up')} style={[styles.button, { backgroundColor: c.ink }]}>
            <Text style={{ fontSize: 17, color: c.onInk }}>{t('welcome.signUp')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  button: { flex: 1, height: 52, borderRadius: 12, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
});
