import { useRouter } from 'expo-router';
import { useMemo } from 'react';

import { Button, Text } from '@/components/text';
import { EventList, Screen } from '@/components/plain';
import { useI18n } from '@/i18n';
import { upcomingEvents } from '@/lib/repeat';
import { useSession } from '@/providers/session';

/** All planned events on a screen of their own. */
export default function EventsScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { events } = useSession();
  const upcoming = useMemo(() => upcomingEvents(events), [events]);

  return (
    <Screen>
      <Button title={t('back')} onPress={() => router.back()} />
      <Text accessibilityRole="header">{t('home.comingUp')}</Text>
      <EventList events={upcoming} />
    </Screen>
  );
}
