import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { useI18n } from '@/i18n';

/** First screen: the name, and the two ways in. */
export default function WelcomeScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const go = (mode: 'sign-up' | 'sign-in') => router.push({ pathname: '/auth', params: { mode } });

  return (
    <SafeAreaView style={{ flex: 1, padding: 16 }}>
      <View style={{ flex: 1 }}>
        <Text accessibilityRole="header">Lappka</Text>
        <Text>{t('welcome.title')}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable accessibilityRole="button" onPress={() => go('sign-in')} style={[styles.button, { borderWidth: 1, borderColor: '#000000' }]}>
          <Text style={{ fontSize: 17, color: '#000000' }}>{t('welcome.signIn')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => go('sign-up')} style={[styles.button, { backgroundColor: '#000000' }]}>
          <Text style={{ fontSize: 17, color: '#FFFFFF' }}>{t('welcome.signUp')}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  button: { flex: 1, height: 52, borderRadius: 12, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
});
