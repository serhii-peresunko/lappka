import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabIcon, type TabName } from '@/components/tab-icon';
import { useAddEvent } from '@/lib/add-event';
import { MENU_ACTIVE, MENU_ADD } from '@/lib/theme';

/** Room a scrolling tab screen leaves at its end, so the last line can be scrolled above the menu. */
export const TAB_BAR_SPACE = 88;

/** Tabs left out of the menu for now. Their screens stay; empty this list to bring the icons back. */
const HIDDEN = ['stats', 'profile'];

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** The bottom menu: a rounded pane of glass floating over the screen. "Add event" opens the sheet, not a tab. */
export function GlassTabBar({ state, descriptors, emitter, navigateToTab }: Props) {
  const addEvent = useAddEvent();
  const insets = useSafeAreaInsets();
  const glass = isLiquidGlassAvailable();

  return (
    <View pointerEvents="box-none" style={[styles.place, { bottom: Math.max(insets.bottom, 12) }]}>
      <GlassView glassEffectStyle="regular" style={[styles.bar, !glass && styles.noGlass]}>
        {state.routes.map((route, index) => {
          if (HIDDEN.includes(route.name)) return null;
          const selected = state.index === index;
          const title = descriptors[route.key].options.title ?? route.name;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              // The menu shows icons only; the name is for VoiceOver.
              accessibilityLabel={title}
              accessibilityState={{ selected }}
              style={styles.item}
              onPress={() => {
                if (route.name === 'add') {
                  addEvent();
                  return;
                }
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!selected && !event.defaultPrevented) navigateToTab(route.key);
              }}>
              <View style={[styles.circle, selected && styles.selected]}>
                {route.name === 'add' ? (
                  // Adding an event is the main action: a white plus on a filled black circle, the same size as the open tab's disc.
                  <View style={styles.add}>
                    <TabIcon name="add" color="#FFFFFF" />
                  </View>
                ) : (
                  <TabIcon name={route.name as TabName} color={selected ? '#000000' : '#3C3C43'} />
                )}
              </View>
            </Pressable>
          );
        })}
      </GlassView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Only as wide as its icons, in the middle of the screen.
  place: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: { flexDirection: 'row', borderRadius: 32, padding: 6, gap: 6 },
  // Android and iOS before 26 have no glass: a see-through white stands in.
  noGlass: { backgroundColor: 'rgba(255, 255, 255, 0.85)' },
  item: { alignItems: 'center', justifyContent: 'center' },
  circle: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: MENU_ACTIVE },
  add: { width: 52, height: 52, borderRadius: 26, backgroundColor: MENU_ADD, alignItems: 'center', justifyContent: 'center' },
});
