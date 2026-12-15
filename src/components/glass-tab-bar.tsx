import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/text';
import { useAddEvent } from '@/lib/add-event';

/** Tabs left out of the menu for now. Their screens stay; empty this list to bring them back. */
const HIDDEN = ['stats', 'profile'];

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** The bottom menu: one button per tab. "Add event" opens the sheet, not a tab. */
export function GlassTabBar({ state, descriptors, emitter, navigateToTab }: Props) {
  const addEvent = useAddEvent();

  return (
    <SafeAreaView edges={['bottom']}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        {state.routes.map((route, index) => {
          if (HIDDEN.includes(route.name)) return null;
          const selected = state.index === index;
          const title = descriptors[route.key].options.title ?? route.name;
          return (
            <Button
              key={route.key}
              title={selected ? `[${title}]` : title}
              onPress={() => {
                if (route.name === 'add') {
                  addEvent();
                  return;
                }
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!selected && !event.defaultPrevented) navigateToTab(route.key);
              }}
            />
          );
        })}
      </View>
    </SafeAreaView>
  );
}
