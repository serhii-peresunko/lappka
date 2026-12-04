/**
 * Below are the colors that are used in the app. The app is light only.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

/** The one fill for every card, tile and control: the ink brown at 4%. */
export const SOFT_FILL = 'rgba(66,38,31,0.04)';

/** A cream page, black ink and buttons, and one soft fill for everything that sits on the page. */
export const Colors = {
  light: {
    text: '#000000',
    textSecondary: '#6B6B6B',
    textTertiary: '#A3A3A3',
    background: '#FFFFFF',
    /** Round header buttons and the tab bar. */
    control: SOFT_FILL,
    /** Neutral cards, rows and fields. */
    surface: SOFT_FILL,
    /** Small pieces that sit on a surface. */
    raised: SOFT_FILL,
    backgroundElement: SOFT_FILL,
    backgroundSelected: '#EBDDD0',
    /** The edge of fields and controls; they have none where a soft fill already shows them. */
    outline: 'transparent',
    /** The empty part of a progress bar. */
    track: '#EBDDD0',
    border: '#EEE1D5',
    primary: '#000000',
    primaryText: '#000000',
    /** Screen headings, and the small coloured touches (progress, selection, the handwritten notes). */
    heading: '#000000',
    highlight: '#000000',
    onPrimary: '#FFFFFF',
    primarySoft: SOFT_FILL,
    hero: SOFT_FILL,
    accent: SOFT_FILL,
    gold: '#000000',
    blue: '#000000',
    blueSoft: SOFT_FILL,
    pink: '#000000',
    pinkSoft: SOFT_FILL,
    danger: '#A3281F',
    dangerSoft: SOFT_FILL,
  },
} as const;

/** One very soft shadow, for the few floating pieces (the tab bar, the add button). */
export const CARD_SHADOW = {
  shadowColor: '#000000',
  shadowOpacity: 0.06,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
} as const;

/** The faint edge of the white menus (the tab bar, the popup menu), which would melt into the white page. */
export const MENU_EDGE = { borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)' } as const;

/** Corner radii. */
export const Radius = { card: 20, tile: 12, control: 16, pill: 999 } as const;

/** Bottom space a scroll view needs so its last item clears the floating tab bar. */
export const TAB_BAR_SPACE = 120;

export type ThemeColor = keyof typeof Colors.light;

export type Palette = Record<ThemeColor, string>;

/** The first screen's colours: a warm cream page, black buttons, and the app icon's cocoa and sand. */
export const Brand = { page: '#FFFDF5', ink: '#000000', cocoa: '#4A2D05', sand: '#F0B466' } as const;

/** The warm thin lines of the registration screens. */
const LINE = '#EFE4D0';
const INK = Brand.ink;

/** Registration looks like the first screen: its cream page and black buttons, cocoa headings and sand touches. */
export const REGISTRATION_COLORS: Palette = {
  ...Colors.light,
  text: INK,
  heading: Brand.cocoa,
  highlight: Brand.sand,
  textSecondary: '#7A7064',
  textTertiary: '#A89F93',
  background: Brand.page,
  control: '#FFFFFF',
  surface: '#FFFFFF',
  raised: '#FFFFFF',
  backgroundElement: '#FFFFFF',
  backgroundSelected: '#FFFFFF',
  primary: INK,
  primaryText: INK,
  onPrimary: '#FFFFFF',
  primarySoft: '#FFFFFF',
  hero: '#FFF4E2',
  accent: '#FFFFFF',
  gold: INK,
  blue: INK,
  pink: INK,
  border: LINE,
  outline: LINE,
  track: '#F6E9D3',
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
