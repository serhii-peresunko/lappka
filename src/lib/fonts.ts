import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { Geist_700Bold } from '@expo-google-fonts/geist/700Bold';
import type { TextStyle } from 'react-native';

/** The files of the app's font, loaded once by the root layout. */
export const FONT_FILES = { Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold };

/** A loaded font has one file per weight, so the weight is chosen by the family's name. */
export function fontFamily(weight: TextStyle['fontWeight']): keyof typeof FONT_FILES {
  if (weight === 'bold' || Number(weight) >= 700) return 'Geist_700Bold';
  if (Number(weight) >= 600) return 'Geist_600SemiBold';
  if (Number(weight) >= 500) return 'Geist_500Medium';
  return 'Geist_400Regular';
}
