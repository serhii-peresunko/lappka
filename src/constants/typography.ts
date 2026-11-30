/**
 * Onest (it has full Ukrainian Cyrillic), one family name per weight (custom fonts on React Native are picked by
 * family name, not by fontWeight).
 */
export const FONT_FAMILIES = {
  400: 'Onest_400Regular',
  500: 'Onest_500Medium',
  600: 'Onest_600SemiBold',
  700: 'Onest_700Bold',
} as const;

type Weight = keyof typeof FONT_FAMILIES;

/** The font family for a style's fontWeight ("600", 600, "bold", undefined ...). */
export function fontFamilyFor(weight: string | number | undefined): string {
  const n = weight === 'bold' ? 700 : weight === 'normal' || weight === undefined ? 400 : Number(weight);
  const w = (n >= 650 ? 700 : n >= 550 ? 600 : n >= 450 ? 500 : 400) as Weight;
  return FONT_FAMILIES[w];
}

/** The handwritten face (also with full Ukrainian Cyrillic), only for the app's name on the first screen. */
export const HANDWRITTEN_FONT = 'Caveat_700Bold';
