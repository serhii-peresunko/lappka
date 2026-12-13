import { Tabs, useRouter } from 'expo-router';

import { useI18n } from '@/i18n';

const noIcon = () => null;

/** Bottom navigation: Home, [Add event], Calendar. The middle tab opens the event sheet. */
export default function TabsLayout() {
  const router = useRouter();
  const { t } = useI18n();

  return (
    <Tabs screenOptions={{ headerShown: false, tabBarIcon: noIcon }}>
      <Tabs.Screen name="index" options={{ title: t('tab.home') }} />
      <Tabs.Screen
        name="add"
        options={{ title: t('tab.add') }}
        listeners={{
          tabPress: (event) => {
            event.preventDefault();
            router.push('/add-event');
          },
        }}
      />
      <Tabs.Screen name="calendar" options={{ title: t('tab.calendar') }} />
    </Tabs>
  );
}
