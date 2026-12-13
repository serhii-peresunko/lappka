import Svg, { Path } from 'react-native-svg';

/**
 * The menu's icons, drawn as one family: outlines only, the same line, the same visual size on a 24×24 board,
 * rounded ends and no small details, so none looks heavier than another.
 */
const PATHS = {
  index: 'M3 10.5 12 3l9 7.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM9 21v-6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 15v6',
  // The circle around the plus is the menu's black button, not part of the drawing.
  add: 'M12 5v14M5 12h14',
  stats: 'M5 20v-7M12 20V4M19 20v-11',
  // Two sliders: simpler than a cogwheel, and as light as the others.
  profile: 'M3 7h9M18 7h3M15 4a3 3 0 1 1 0 6a3 3 0 0 1 0-6ZM3 17h3M12 17h9M9 14a3 3 0 1 1 0 6a3 3 0 0 1 0-6Z',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M8 3v4M16 3v4',
} as const;

export type TabName = keyof typeof PATHS;

export function TabIcon({ name, color }: { name: TabName; color: string }) {
  // The canvas has a margin around the 24×24 board: lines close to its edge get shaved off on the phone.
  return (
    <Svg width={32} height={32} viewBox="-3 -3 30 30" fill="none">
      <Path d={PATHS[name]} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
