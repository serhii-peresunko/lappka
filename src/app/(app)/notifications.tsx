import { useRouter } from 'expo-router';

import { Button, Text } from '@/components/text';
import { Screen } from '@/components/plain';
import { useI18n } from '@/i18n';

/**
 * Messages of any kind for the owner, from the app and from other people; an invitation to be a pet parent is one
 * example. Event reminders are the phone's own notifications. Nothing sends a message yet, so the list is empty.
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
