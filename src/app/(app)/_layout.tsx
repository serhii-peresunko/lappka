import { Stack } from 'expo-router';
import { useEffect } from 'react';

import { useI18n } from '@/i18n';
import { useDoneEvents } from '@/lib/done-events';
import { syncReminders } from '@/lib/reminders';
import { useSession } from '@/providers/session';

export default function AppLayout() {
  const { events, session } = useSession();
  const { t, locale } = useI18n();
  const done = useDoneEvents();
  const pets = session?.pets;
  // Whenever the events, the ticks or the language change, the planned reminders are made again to match.
  useEffect(() => {
    void syncReminders(events, done, pets ?? [], t, locale);
  }, [events, done, pets, t, locale]);

  return (
    // The system back arrow on the pushed screens.
    <Stack screenOptions={{ headerTitle: '', headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false, headerTransparent: true }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="profile" />
      <Stack.Screen name="pet" />
      <Stack.Screen name="add-pet" />
      <Stack.Screen name="events" />
      <Stack.Screen name="add-event" options={{ headerShown: false, presentation: 'formSheet', sheetGrabberVisible: true, sheetAllowedDetents: [0.88] }} />
    </Stack>
  );
}
