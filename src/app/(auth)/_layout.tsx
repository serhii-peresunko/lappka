import { Stack } from 'expo-router';

import { REGISTRATION_COLORS } from '@/constants/theme';
import { PaletteContext } from '@/hooks/use-theme';

export const unstable_settings = {
  anchor: 'welcome',
};

export default function AuthLayout() {
  return (
    <PaletteContext value={REGISTRATION_COLORS}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: REGISTRATION_COLORS.background } }} />
    </PaletteContext>
  );
}
