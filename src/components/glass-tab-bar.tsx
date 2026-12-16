import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Tabs } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAddEvent } from '@/lib/add-event';
import { useColors } from '@/lib/theme';

/** Room a scrolling tab screen leaves at its end, so the last line can be scrolled above the menu. */
export const TAB_BAR_SPACE = 104;

/** Tabs left out of the menu for now. Their screens stay; empty this list to bring them back. */
const HIDDEN = ['stats'];

/** Thin line icons, the same weight and size for every tab. */
function TabGlyph({ name, color, bold }: { name: string; color: string; bold: boolean }) {
  const line = {
    fill: 'none',
    stroke: color,
    strokeWidth: bold ? 2.2 : 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;
  if (name === 'index') {
    // The home icon as drawn by the designer.
    const home = { fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
    return (
      <Svg width={22} height={23} viewBox="0 0 20 21">
        <Path
          d="M19 17.24V10.507C19 9.96445 18.8896 9.42757 18.6756 8.92903C18.4616 8.43048 18.1483 7.98068 17.755 7.607L11.378 1.55C11.0063 1.19689 10.5132 1 10.0005 1C9.48781 1 8.9947 1.19689 8.623 1.55L2.245 7.607C1.85165 7.98068 1.53844 8.43048 1.3244 8.92903C1.11037 9.42757 0.999999 9.96445 1 10.507V17.24C1 17.7704 1.21071 18.2791 1.58579 18.6542C1.96086 19.0293 2.46957 19.24 3 19.24H17C17.5304 19.24 18.0391 19.0293 18.4142 18.6542C18.7893 18.2791 19 17.7704 19 17.24Z"
          {...home}
        />
        <Path
          d="M7 13.24C7 12.7096 7.21071 12.2008 7.58579 11.8258C7.96086 11.4507 8.46957 11.24 9 11.24H11C11.5304 11.24 12.0391 11.4507 12.4142 11.8258C12.7893 12.2008 13 12.7096 13 13.24V19.24H7V13.24Z"
          {...home}
        />
      </Svg>
    );
  }
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24">
      {name === 'index' ? (
        <>
          <Path d="M4 11 12 4l8 7" {...line} />
          <Path d="M6 9.5V20h12V9.5" {...line} />
          <Path d="M10 20v-5.5h4V20" {...line} />
        </>
      ) : name === 'calendar' ? (
        <>
          <Rect x={4} y={5.5} width={16} height={14.5} rx={3} {...line} />
          <Path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" {...line} />
        </>
      ) : (
        <Path d="M12 5v14M5 12h14" {...line} />
      )}
    </Svg>
  );
}

// The pill's glass: Liquid Glass where the system has it (iOS 26 and later), a blur of what is behind elsewhere.
const LIQUID = isLiquidGlassAvailable();
const pill = { flexDirection: 'row', gap: 8, padding: 8, borderRadius: 40, borderCurve: 'continuous' } as const;

function Glass({ children }: { children: ReactNode }) {
  const c = useColors();
  return LIQUID ? (
    <GlassView style={pill}>{children}</GlassView>
  ) : (
    <BlurView intensity={60} tint={c.dark ? 'dark' : 'light'} style={[pill, { overflow: 'hidden', backgroundColor: c.dark ? 'rgba(28,28,30,0.4)' : 'rgba(255,255,255,0.4)' }]}>
      {children}
    </BlurView>
  );
}

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** The bottom menu: a glass pill floating over the screen, one round button per tab. "Add event" opens the sheet, not a tab. */
export function GlassTabBar({ state, descriptors, emitter, navigateToTab }: Props) {
  const c = useColors();
  const addEvent = useAddEvent();
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: Math.max(insets.bottom, 16),
        alignItems: 'center',
      }}
    >
      <Glass>
        {state.routes.map((route, index) => {
          if (HIDDEN.includes(route.name)) return null;
          const selected = state.index === index;
          const isAdd = route.name === 'add';
          const title = descriptors[route.key].options.title ?? route.name;
          const color = isAdd ? c.onInk : c.ink;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              // The menu shows icons only; the name is for VoiceOver.
              accessibilityLabel={title}
              accessibilityState={{ selected }}
              onPress={() => {
                if (isAdd) {
                  addEvent();
                  return;
                }
                const event = emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!selected && !event.defaultPrevented) navigateToTab(route.key);
              }}
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isAdd ? c.ink : 'transparent',
                // The tab you are on is ringed, so it is not taken for the filled "add" button.
                borderWidth: 1,
                borderColor: selected && !isAdd ? c.ink : 'transparent',
              }}
            >
              <TabGlyph name={route.name} color={color} bold={isAdd} />
            </Pressable>
          );
        })}
      </Glass>
    </View>
  );
}
