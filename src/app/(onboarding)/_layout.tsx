import { Stack } from 'expo-router';

/** The one thing asked of a new user after the account: their name. */
export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
