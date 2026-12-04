import { Stack } from 'expo-router';

import { REGISTRATION_COLORS } from '@/constants/theme';
import { PaletteContext } from '@/hooks/use-theme';
import { useSession } from '@/providers/session';

export const unstable_settings = {
  anchor: 'owner',
};

/** Three steps in a fixed order: owner name, pet type, pet details. */
export default function OnboardingLayout() {
  const { session, draftPetType } = useSession();
  const hasOwner = !!session?.ownerName;

  return (
    <PaletteContext value={REGISTRATION_COLORS}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: REGISTRATION_COLORS.background } }}>
        <Stack.Protected guard={!hasOwner}>
          <Stack.Screen name="owner" />
        </Stack.Protected>
        <Stack.Protected guard={hasOwner && !draftPetType}>
          <Stack.Screen name="pet-type" />
        </Stack.Protected>
        <Stack.Protected guard={hasOwner && !!draftPetType}>
          <Stack.Screen name="pet" />
        </Stack.Protected>
      </Stack>
    </PaletteContext>
  );
}
