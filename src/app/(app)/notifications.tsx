import { useRouter } from 'expo-router';
import { Button, Text } from 'react-native';

import { Screen } from '@/components/plain';
import { useI18n } from '@/i18n';

/**
 * Messages for the owner from the app and other people, e.g. an invitation to be a pet parent. Not the event reminders:
 * those are the phone's own notifications. Nothing sends a message yet (sharing a pet is not built), so it is empty.
 */
export default function NotificationsScreen() {
  const router = useRouter();
  const { t } = useI18n();

  return (
    <Screen>
      <Button title={t('back')} onPress={() => router.back()} />
      <Text accessibilityRole="header">{t('notifications.title')}</Text>
      <Text>{t('notifications.empty')}</Text>
      <Text>{t('notifications.hint')}</Text>
    </Screen>
  );
}
