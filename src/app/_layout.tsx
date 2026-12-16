import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { SessionGate } from '@/components/session-gate';
import { I18nProvider } from '@/i18n';
import { useColors } from '@/lib/theme';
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
  // Screens, headers and sheets take their colours from the navigation theme.
  const c = useColors();
  const base = c.dark ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, background: c.bg, card: c.bg, text: c.ink, primary: c.ink, border: c.line } };

  return (
    <ThemeProvider value={theme}>
      <StatusBar style={c.dark ? 'light' : 'dark'} />
      <I18nProvider>
        <SessionProvider>
          <RootNavigator />
        </SessionProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
