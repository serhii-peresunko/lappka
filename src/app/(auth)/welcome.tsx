import { useRouter } from 'expo-router';

import { Button, Text } from '@/components/text';
import { Screen } from '@/components/plain';
import { useI18n } from '@/i18n';

/** First screen: the app's name and the two ways in. */
export default function WelcomeScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const go = (mode: 'sign-up' | 'sign-in') => router.push({ pathname: '/auth', params: { mode } });

  return (
    <Screen>
      <Text accessibilityRole="header">Lappka</Text>
      <Text>{t('welcome.title')}</Text>
      <Button title={t('welcome.signIn')} onPress={() => go('sign-in')} />
      <Button title={t('welcome.signUp')} onPress={() => go('sign-up')} />
    </Screen>
  );
}
