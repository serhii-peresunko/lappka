import { useMemo } from 'react';

import { Text } from '@/components/text';
import { EventList, Screen } from '@/components/plain';
import { useI18n } from '@/i18n';
import { upcomingEvents } from '@/lib/repeat';
import { useSession } from '@/providers/session';

/** All planned events on a screen of their own. */
export default function EventsScreen() {
  const { t } = useI18n();
  const { events } = useSession();
  const upcoming = useMemo(() => upcomingEvents(events), [events]);

  return (
    <Screen>
      <Text accessibilityRole="header" style={{ marginBottom: 4 }}>{t('home.comingUp')}</Text>
      <EventList events={upcoming} />
    </Screen>
  );
}
