import 'expo-sqlite/localStorage/install';

import { useSyncExternalStore } from 'react';
import { Appearance, useColorScheme } from 'react-native';

/** What the owner picked in the settings; 'auto' follows the system. Kept on this device only. */
export type ThemeMode = 'auto' | 'light' | 'dark';

const KEY = 'lappka.theme';
const listeners = new Set<() => void>();
const stored = localStorage.getItem(KEY);
let mode: ThemeMode = stored === 'light' || stored === 'dark' ? stored : 'auto';

// Overrides the app's appearance as a whole, so the keyboard, the glass and the system controls match too.
const apply = () => Appearance.setColorScheme(mode === 'auto' ? 'unspecified' : mode);
apply();

export function setThemeMode(next: ThemeMode) {
  mode = next;
  localStorage.setItem(KEY, next);
  apply();
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useThemeMode = () => useSyncExternalStore(subscribe, () => mode);

// The colours of the background's glows: the top one, then the bottom one.
type Glow = readonly [string, string];

const light = {
  dark: false,
  /** The screen behind the cards. */
  bg: '#F2F2F2', glow: ['#B9D5FF', '#FFEC9E'] as Glow,
  card: '#FFFFFF',
  /** Text, icons and filled buttons. */
  ink: '#000000',
  /** What sits on an `ink` fill. */
  onInk: '#FFFFFF',
  muted: '#6B6B6B',
  faint: '#A3A3A3',
  line: '#D4D4D8',
  /** Empty avatars and pills inside a card. */
  fill: '#EBEBEB',
  /** The pale yellow of what is picked. */
  highlight: '#000000', onHighlight: '#FFFFFF', selectedDay: '#E4E4E7',
  accent: '#E5322D',
  dots: 'rgba(0,0,0,0.33)',
  switchOn: '#000000',
  link: '#007AFF',
};

const dark: typeof light = {
  dark: true,
  bg: '#0F0F10', glow: ['#2D4A85', '#5C4C12'] as Glow,
  card: '#1C1C1E',
  ink: '#F5F5F5',
  onInk: '#0F0F10',
  muted: '#9B9BA1',
  faint: '#6E6E73',
  line: '#38383A',
  fill: '#2C2C2E',
  highlight: '#F5F5F5', onHighlight: '#0F0F10', selectedDay: '#3A3A3D',
  accent: '#FF6B64',
  dots: 'rgba(255,255,255,0.4)',
  switchOn: '#34C759',
  link: '#0A84FF',
};

/** The colours of the current theme, light or dark. */
export const useColors = () => (useColorScheme() === 'dark' ? dark : light);
