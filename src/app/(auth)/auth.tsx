import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Platform, Pressable, View, type TextInputInstance } from 'react-native';

import { SymbolView } from 'expo-symbols';

import { GoogleMark } from '@/components/google-mark';
import { ActionButton, Field, Screen, Title } from '@/components/plain';
import { Button, Text } from '@/components/text';
import { useI18n } from '@/i18n';
import { AuthFailure, sendPasswordReset } from '@/lib/auth';
import type { StringKey } from '@/i18n/en';
import { UI_ONLY } from '@/lib/ui-only';
import { useSession, type AuthMethod } from '@/providers/session';
import { useColors } from '@/lib/theme';

type Mode = 'sign-up' | 'sign-in';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

// A one-tap sign-in for development. The developer puts their own test account in .env (never committed).
// Read only under __DEV__, so a release build drops both values.
const TEST_LOGIN =
  __DEV__ && process.env.EXPO_PUBLIC_TEST_EMAIL && process.env.EXPO_PUBLIC_TEST_PASSWORD
    ? {
        email: process.env.EXPO_PUBLIC_TEST_EMAIL,
        password: process.env.EXPO_PUBLIC_TEST_PASSWORD,
      }
    : null;

/** One screen for everyone: sign in or create an account with Apple, Google or email. */
export default function AuthScreen() {
  const c = useColors();
  const { t } = useI18n();
  const params = useLocalSearchParams<{ mode?: string }>();
  const { signIn, signUp } = useSession();
  const passwordRef = useRef<TextInputInstance>(null);

  const [mode, setMode] = useState<Mode>(params.mode === 'sign-in' ? 'sign-in' : 'sign-up');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState<AuthMethod | null>(null);

  const isSignUp = mode === 'sign-up';

  const emailError = !email.trim() ? t('auth.errEmailEmpty') : !EMAIL.test(email.trim()) ? t('auth.errEmailInvalid') : undefined;
  const passwordError = !password
    ? t('auth.errPasswordEmpty')
    : isSignUp && password.length < MIN_PASSWORD
      ? t('auth.errPasswordShort', { n: MIN_PASSWORD })
      : undefined;

  async function run(method: AuthMethod, withEmail?: string, withPassword?: string, signingUp = isSignUp) {
    setPending(method);
    try {
      if (signingUp) {
        if ((await signUp(method, withEmail, withPassword)) === 'confirm') {
          Alert.alert(t('auth.confirmTitle'), t('auth.confirmBody', { email: withEmail ?? '' }));
          setMode('sign-in');
          setPassword('');
          setSubmitted(false);
        }
      } else {
        await signIn(method, withEmail, withPassword);
      }
    } catch (error) {
      const code = error instanceof AuthFailure ? error.code : 'unknown';
      console.warn('Sign-in failed', code, error instanceof Error ? error.message : error);
      Alert.alert(t('auth.failedTitle'), t(`auth.fail.${code}` as StringKey));
    } finally {
      setPending(null);
    }
  }

  function submit() {
    // In design mode there is nothing to check against, so the empty form goes through too.
    if (!UI_ONLY) {
      setSubmitted(true);
      if (emailError || passwordError) return;
    }
    run('email', email.trim(), password);
  }

  async function forgot() {
    if (emailError) {
      setSubmitted(true);
      return;
    }
    try {
      if (!UI_ONLY) await sendPasswordReset(email.trim());
      Alert.alert(t('auth.resetSentTitle'), t('auth.resetSentBody', { email: email.trim() }));
    } catch (error) {
      const code = error instanceof AuthFailure ? error.code : 'unknown';
      Alert.alert(t('auth.failedTitle'), t(`auth.fail.${code}` as StringKey));
    }
  }

  return (
    <Screen gap={28}>
      <Title gap={28}>{isSignUp ? t('auth.titleSignUp') : t('auth.titleSignIn')}</Title>
      <View style={{ gap: 20 }}>
        <Field
          label={t('auth.email')}
          placeholder={t('auth.emailPlaceholder')}
          value={email}
          onChangeText={setEmail}
          error={submitted ? emailError : undefined}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <Field
          ref={passwordRef}
          trailing={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}
              hitSlop={8}
              onPress={() => setShowPassword((value) => !value)}
              style={{ padding: 12 }}
            >
              <SymbolView name={showPassword ? 'eye.slash' : 'eye'} tintColor={c.muted} size={22} />
            </Pressable>
          }
          label={t('auth.password')}
          placeholder={isSignUp ? t('auth.passwordPlaceholderUp', { n: MIN_PASSWORD }) : t('auth.passwordPlaceholderIn')}
          value={password}
          onChangeText={setPassword}
          error={submitted ? passwordError : undefined}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          textContentType={isSignUp ? 'newPassword' : 'password'}
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        {isSignUp ? null : (
          <Pressable accessibilityRole="button" onPress={forgot} hitSlop={8} style={{ alignSelf: 'flex-end', marginTop: -8 }}>
            <Text style={{ fontSize: 14, color: c.muted }}>{t('auth.forgot')}</Text>
          </Pressable>
        )}
        <ActionButton filled title={isSignUp ? t('auth.createAccount') : t('auth.signIn')} disabled={pending !== null} onPress={submit} />
      </View>

      <View style={{ gap: 12 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            marginBottom: 4,
          }}
        >
          <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
          <Text style={{ color: c.muted }}>{t('or')}</Text>
          <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
        </View>
        {/* Sign in with Apple is iOS-first, so Android shows Google and email only. */}
        {Platform.OS !== 'android' ? (
          <ActionButton
            icon={<SymbolView name="apple.logo" tintColor={c.ink} size={20} />}
            title={isSignUp ? t('auth.appleUp') : t('auth.appleIn')}
            disabled={pending !== null}
            onPress={() => run('apple')}
          />
        ) : null}
        <ActionButton
          icon={<GoogleMark size={20} />}
          title={isSignUp ? t('auth.googleUp') : t('auth.googleIn')}
          disabled={pending !== null}
          onPress={() => run('google')}
        />
      </View>

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <Text style={{ color: c.muted }}>{isSignUp ? t('auth.hasAccount') : t('auth.newHere')}</Text>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => {
            setMode(isSignUp ? 'sign-in' : 'sign-up');
            setSubmitted(false);
          }}
        >
          <Text
            style={{
              fontWeight: '600',
              color: c.ink,
              textDecorationLine: 'underline',
            }}
          >
            {isSignUp ? t('auth.signIn') : t('auth.createAccount')}
          </Text>
        </Pressable>
      </View>
      {TEST_LOGIN ? (
        <Button title={t('auth.testSignIn')} onPress={() => run('email', TEST_LOGIN.email, TEST_LOGIN.password, false)} />
      ) : null}
    </Screen>
  );
}
