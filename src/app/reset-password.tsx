import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { ActionButton, Field, Screen, Title } from '@/components/plain';
import { Text } from '@/components/text';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/en';
import { AuthFailure, openRecovery, setNewPassword } from '@/lib/auth';
import { useColors } from '@/lib/theme';
import { UI_ONLY } from '@/lib/ui-only';

const MIN_PASSWORD = 8;

/**
 * Where the link from the "forgot password" email lands. It lies outside the signed-in and signed-out groups, because
 * opening the link signs the person in and the screen has to stay while they choose a new password.
 */
export default function ResetPasswordScreen() {
  const c = useColors();
  const { t } = useI18n();
  const router = useRouter();
  const { code } = useLocalSearchParams<{ code?: string }>();
  // In design mode there is no server and so no code to check.
  const [state, setState] = useState<'checking' | 'ready' | 'bad'>(UI_ONLY ? 'ready' : code ? 'checking' : 'bad');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  // A code works once.
  const used = useRef(false);

  useEffect(() => {
    if (UI_ONLY || !code || used.current) return;
    used.current = true;
    openRecovery(code).then(
      () => setState('ready'),
      () => setState('bad'),
    );
  }, [code]);

  const error = password.length < MIN_PASSWORD ? t('auth.errPasswordShort', { n: MIN_PASSWORD }) : undefined;
  const leave = () => router.replace('/');

  async function save() {
    setSubmitted(true);
    if (error) return;
    setPending(true);
    try {
      if (!UI_ONLY) await setNewPassword(password);
      Alert.alert(t('reset.done'));
      leave();
    } catch (failure) {
      const reason = failure instanceof AuthFailure ? failure.code : 'unknown';
      Alert.alert(t('auth.failedTitle'), t(`auth.fail.${reason}` as StringKey));
    } finally {
      setPending(false);
    }
  }

  return (
    <Screen>
      <Title>{t('reset.title')}</Title>
      {state === 'ready' ? (
        <>
          <Field
            label={t('auth.password')}
            placeholder={t('auth.passwordPlaceholderUp', { n: MIN_PASSWORD })}
            value={password}
            onChangeText={setPassword}
            error={submitted ? error : undefined}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={save}
          />
          <ActionButton filled title={t('reset.save')} disabled={pending} onPress={save} />
        </>
      ) : (
        <>
          <Text style={{ fontSize: 16, color: c.muted }}>{state === 'bad' ? t('reset.badLink') : '…'}</Text>
          {state === 'bad' ? <ActionButton title={t('close')} onPress={leave} /> : null}
        </>
      )}
    </Screen>
  );
}
