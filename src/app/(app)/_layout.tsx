import { Stack } from 'expo-router';
import { useEffect } from 'react';

import { Colors } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { syncReminders } from '@/lib/reminders';
import { useSession } from '@/providers/session';

export default function AppLayout() {
  const { events, session } = useSession();
  const { t, locale } = useI18n();
  const petName = session?.pet?.name ?? '';
  // Whenever the events (or the language) change, the planned reminders are made again to match.
  useEffect(() => {
    void syncReminders(events, petName, t, locale);
  }, [events, petName, t, locale]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="pet" />
      <Stack.Screen name="events" />
      <Stack.Screen
        name="add-event"
        options={{
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.88],
          sheetCornerRadius: 28,
          contentStyle: { backgroundColor: Colors.light.background },
        }}
      />
    </Stack>
  );
}
