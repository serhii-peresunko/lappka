import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState, type PropsWithChildren } from 'react';
import { Alert, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { PetIcon } from '@/components/pet-icons';
import { ActionButton, Field, Screen } from '@/components/plain';
import { Text } from '@/components/text';
import { breedName } from '@/data/breeds';
import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { setThemeMode, useColors, useThemeMode } from '@/lib/theme';
import { useSession } from '@/providers/session';

/** Settings: the account, the pets, the language and signing out. Opened from the owner's picture on the home tab. */
export default function ProfileScreen() {
  const router = useRouter();
  const c = useColors();
  const { session, signOut, deleteAccount, saveOwnerName } = useSession();
  const { pending: deleting, run } = useTask();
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

  const askDelete = () =>
    Alert.alert(t('settings.deleteTitle'), t('settings.deleteMessage'), [
      { text: t('petMenu.cancel'), style: 'cancel' },
      { text: t('settings.deleteConfirm'), style: 'destructive', onPress: () => void run(deleteAccount) },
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
    <Screen gap={20}>
      {/* The screen's 20pt gap less 4 makes 16pt under the title. */}
      <Text accessibilityRole="header" style={{ fontSize: 24, fontWeight: '500', marginBottom: -4 }}>
        {t('settings.title')}
      </Text>

      {/* The owner, laid out as at the top of the home tab. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: c.ink }}>
          <Text style={{ fontSize: 24, fontWeight: '500', color: c.onInk }}>{(session?.ownerName ?? '').slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontSize: 20, fontWeight: '500' }}>
            {session?.ownerName}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 12, color: c.muted }}>
            {session?.email}
          </Text>
          <Text style={{ fontSize: 12, color: c.muted }}>{`${t('settings.signedInWith')} ${session ? t(`method.${session.method}` as const) : ''}`}</Text>
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <Field label={t('settings.name')} value={name} onChangeText={setName} autoCapitalize="words" maxLength={60} error={failed ? t('settings.saveFailed') : undefined} />
        {changed ? <ActionButton filled title={t('settings.save')} disabled={saving} onPress={save} /> : null}
      </View>

      {session?.pets.length ? (
        <Section title={t('profile.myPets')}>
          <View style={{ borderRadius: 12, backgroundColor: c.card, paddingHorizontal: 16 }}>
            {session.pets.map((pet, index) => (
              <Pressable
                key={pet.id}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/pet', params: { id: pet.id } })}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: index ? 1 : 0, borderTopColor: c.fill }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c.fill }}>
                  {pet.photo ? <Image source={{ uri: pet.photo }} style={{ width: 40, height: 40 }} contentFit="cover" /> : <PetIcon type={pet.type} color={c.muted} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '500' }}>
                    {pet.name}
                  </Text>
                  {pet.breed ? (
                    <Text numberOfLines={1} style={{ fontSize: 12, color: c.muted }}>
                      {breedName(pet.breed, lang)}
                    </Text>
                  ) : null}
                </View>
                <Svg width={16} height={16} viewBox="0 0 16 16" fill="none" stroke={c.faint} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="m6 3 5 5-5 5" />
                </Svg>
              </Pressable>
            ))}
          </View>
        </Section>
      ) : null}

      <Section title={t('settings.language')}>
        <Segments options={(['uk', 'en'] as const).map((value) => ({ value, label: t(`lang.${value}` as const) }))} value={lang} onChange={setLang} />
      </Section>

      <Section title={t('settings.theme')}>
        <Segments options={(['auto', 'light', 'dark'] as const).map((value) => ({ value, label: t(`theme.${value}` as const) }))} value={themeMode} onChange={setThemeMode} />
      </Section>

      <Pressable accessibilityRole="button" onPress={askSignOut} style={{ height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card }}>
        <Text style={{ fontSize: 16, fontWeight: '500', color: c.accent }}>{t('settings.signOut')}</Text>
      </Pressable>

      <Pressable accessibilityRole="button" disabled={deleting} onPress={askDelete} style={{ height: 44, alignItems: 'center', justifyContent: 'center', opacity: deleting ? 0.4 : 1 }}>
        <Text style={{ fontSize: 14, color: c.muted }}>{t('settings.deleteAccount')}</Text>
      </Pressable>
    </Screen>
  );
}

/** A named group of settings. */
function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={{ fontSize: 16, fontWeight: '500' }}>
        {title}
      </Text>
      {children}
    </View>
  );
}

/** One choice out of a few, side by side; the picked one is highlighted. */
function Segments<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 12, backgroundColor: c.card }}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            onPress={() => onChange(option.value)}
            style={{ flex: 1, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? c.highlight : 'transparent' }}>
            <Text style={{ fontSize: 14, fontWeight: '500', color: active ? c.onHighlight : c.ink }}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
