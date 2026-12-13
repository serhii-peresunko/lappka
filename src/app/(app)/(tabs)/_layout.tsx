import { Tabs } from 'expo-router';

import { GlassTabBar } from '@/components/glass-tab-bar';
import { useI18n } from '@/i18n';

/** Bottom navigation: Home, Calendar, [Add event], Statistics, Settings. The middle button opens the event sheet. */
export default function TabsLayout() {
  const { t } = useI18n();

  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <GlassTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: t('tab.home') }} />
      <Tabs.Screen name="calendar" options={{ title: t('tab.calendar') }} />
      <Tabs.Screen name="add" options={{ title: t('tab.add') }} />
      <Tabs.Screen name="stats" options={{ title: t('tab.stats') }} />
      <Tabs.Screen name="profile" options={{ title: t('settings.title') }} />
    </Tabs>
  );
}
