import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { Choice, Field, Screen } from '@/components/plain';
import { Button, Text } from '@/components/text';
import { useI18n } from '@/i18n';
import { setThemeMode, useThemeMode } from '@/lib/theme';
import { useSession } from '@/providers/session';

/** Settings: the account, the pets, the language and signing out. Opened from the owner's picture on the home tab. */
export default function ProfileScreen() {
  const router = useRouter();
  const { session, signOut, saveOwnerName } = useSession();
  const { t, lang, setLang } = useI18n();
  const themeMode = useThemeMode();
  const [name, setName] = useState(session?.ownerName ?? '');
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const trimmed = name.trim();
  const changed = !!trimmed && trimmed !== session?.ownerName;

  const askSignOut = () =>
    Alert.alert(t('settings.signOutTitle'), t('settings.signOutMessage'), [
      { text: t('petMenu.cancel'), style: 'cancel' },
      { text: t('settings.signOut'), style: 'destructive', onPress: () => void signOut() },
    ]);

  const save = async () => {
    setSaving(true);
    setFailed(false);
    try {
      await saveOwnerName(trimmed);
      setName(trimmed);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Text accessibilityRole="header" style={{ marginBottom: 4 }}>{t('settings.title')}</Text>
      <Field label={t('settings.name')} value={name} onChangeText={setName} autoCapitalize="words" maxLength={60} error={failed ? t('settings.saveFailed') : undefined} />
      {changed ? <Button title={t('settings.save')} disabled={saving} onPress={save} /> : null}
      <Text>{`${t('settings.email')}: ${session?.email ?? ''}`}</Text>
      <Text>{`${t('settings.signedInWith')}: ${session ? t(`method.${session.method}` as const) : ''}`}</Text>
      {session?.pets.length ? <Text accessibilityRole="header" style={{ marginBottom: 4 }}>{t('profile.myPets')}</Text> : null}
      {session?.pets.map((pet) => (
        <Button key={pet.id} title={pet.name} onPress={() => router.push({ pathname: '/pet', params: { id: pet.id } })} />
      ))}
      <Text>{t('settings.language')}</Text>
      {(['uk', 'en'] as const).map((value) => (
        <Choice key={value} label={t(`lang.${value}` as const)} selected={lang === value} onPress={() => setLang(value)} />
      ))}
      <Text>{t('settings.theme')}</Text>
      {(['auto', 'light', 'dark'] as const).map((value) => (
        <Choice key={value} label={t(`theme.${value}` as const)} selected={themeMode === value} onPress={() => setThemeMode(value)} />
      ))}
      <Button title={t('settings.signOut')} onPress={askSignOut} />
    </Screen>
  );
}
