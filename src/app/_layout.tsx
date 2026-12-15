import { Onest_400Regular } from '@expo-google-fonts/onest/400Regular';
import { Onest_500Medium } from '@expo-google-fonts/onest/500Medium';
import { Onest_600SemiBold } from '@expo-google-fonts/onest/600SemiBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';

import { SessionGate } from '@/components/session-gate';
import { FONT, FONT_MEDIUM, FONT_SEMIBOLD } from '@/components/text';
import { I18nProvider } from '@/i18n';
import { SessionProvider, useSession } from '@/providers/session';

/**
 * Flow:
 *   signed out                  -> (auth)        sign in / sign up
 *   signed in, no owner name    -> (onboarding)  owner
 *   otherwise                   -> (app)         home; a pet is added from there
 */
function RootNavigator() {
  const { session } = useSession();

  const signedIn = session !== null;
  const needsOwner = signedIn && !session.ownerName;

  const fallback = !signedIn ? '/welcome' : needsOwner ? '/owner' : '/';

  return (
    <>
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!signedIn} redirectTo={fallback}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={needsOwner} redirectTo={fallback}>
        <Stack.Screen name="(onboarding)" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !needsOwner} redirectTo={fallback}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
    <SessionGate />
    </>
  );
}

export default function RootLayout() {
  const [fontLoaded, fontError] = useFonts({ [FONT]: Onest_400Regular, [FONT_MEDIUM]: Onest_500Medium, [FONT_SEMIBOLD]: Onest_600SemiBold });
  // Nothing is drawn until the font is ready, so text never changes face on screen; a failed load uses the system font.
  if (!fontLoaded && !fontError) return null;

  return (
    <I18nProvider>
      <SessionProvider>
        <RootNavigator />
      </SessionProvider>
    </I18nProvider>
  );
}
