import { useRouter } from 'expo-router';
import { Alert } from 'react-native';

import { Button, Text } from '@/components/text';
import { Screen } from '@/components/plain';
import { useI18n } from '@/i18n';
import { useSession } from '@/providers/session';

/** The settings tab: the owner, the pets, and the settings. */
export default function ProfileScreen() {
  const router = useRouter();
  const { session, signOut } = useSession();
  const { t, lang, setLang } = useI18n();
  const askSignOut = () =>
    Alert.alert(t('settings.signOutTitle'), t('settings.signOutMessage'), [
      { text: t('petMenu.cancel'), style: 'cancel' },
      { text: t('settings.signOut'), style: 'destructive', onPress: () => void signOut() },
    ]);

  return (
    <Screen underMenu>
      <Text accessibilityRole="header">{t('settings.title')}</Text>
      <Text>{session?.ownerName}</Text>
      <Text>{session?.email}</Text>
      {session?.pets.length ? <Text accessibilityRole="header">{t('profile.myPets')}</Text> : null}
      {session?.pets.map((pet) => (
        <Button key={pet.id} title={pet.name} onPress={() => router.push({ pathname: '/pet', params: { id: pet.id } })} />
      ))}
      <Text>{`${t('settings.signedInWith')}: ${session ? t(`method.${session.method}` as const) : ''}`}</Text>
      <Text>{t('settings.language')}</Text>
      {(['uk', 'en'] as const).map((value) => (
        <Button key={value} title={`${lang === value ? '● ' : '○ '}${t(`lang.${value}` as const)}`} onPress={() => setLang(value)} />
      ))}
      <Button title={t('settings.signOut')} onPress={askSignOut} />
    </Screen>
  );
}
