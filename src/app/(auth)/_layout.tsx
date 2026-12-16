import { Stack } from 'expo-router';

export const unstable_settings = {
  anchor: 'welcome',
};

export default function AuthLayout() {
  // The system back arrow on every screen but the first.
  return (
    <Stack screenOptions={{ headerTitle: '', headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false, headerTransparent: true }}>
      <Stack.Screen name="welcome" options={{ headerShown: false }} />
    </Stack>
  );
}
