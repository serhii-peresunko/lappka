import { createContext, useContext } from 'react';

import { Colors, REGISTRATION_COLORS, type Palette } from '@/constants/theme';

/** The palette in force. A navigator can hand its screens another one (registration wears the first screen's style). */
export const PaletteContext = createContext<Palette>(Colors.light);

/** The app is light only; the palette changes only where a PaletteContext says so. */
export function useTheme() {
  return useContext(PaletteContext);
}

/** True on the registration screens, whose fields and tiles are rounder, like the first screen's buttons. */
export function useRegistrationLook() {
  return useContext(PaletteContext) === REGISTRATION_COLORS;
}
