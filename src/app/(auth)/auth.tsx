import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View, type TextInputInstance } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { FormScreen } from '@/components/ui/form-screen';
import { GoogleMark } from '@/components/ui/google-mark';
import { PetTrio } from '@/components/ui/pet-trio';
import { SymbolIcon } from '@/components/ui/symbol-icon';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { useTheme } from '@/hooks/use-theme';
import { AuthFailure } from '@/lib/auth';
import type { StringKey } from '@/i18n/en';
import { UI_ONLY } from '@/lib/ui-only';
import { useSession, type AuthMethod } from '@/providers/session';

type Mode = 'sign-up' | 'sign-in';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

// A one-tap sign-in for development. The developer puts their own test account in .env (never committed).
// Read only under __DEV__, so a release build drops both values.
const TEST_LOGIN =
  __DEV__ && process.env.EXPO_PUBLIC_TEST_EMAIL && process.env.EXPO_PUBLIC_TEST_PASSWORD
    ? { email: process.env.EXPO_PUBLIC_TEST_EMAIL, password: process.env.EXPO_PUBLIC_TEST_PASSWORD }
    : null;

/** One screen for everyone: sign in or create an account with Apple, Google or email. */
export default function AuthScreen() {
  const theme = useTheme();
  const router = useRouter();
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

  const emailError = !email.trim()
    ? t('auth.errEmailEmpty')
    : !EMAIL.test(email.trim())
      ? t('auth.errEmailInvalid')
      : undefined;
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

  return (
    <FormScreen
      logo
      bottom
      art={<PetTrio />}
      onBack={() => router.back()}
      title={isSignUp ? t('auth.titleSignUp') : t('auth.titleSignIn')}>
      <View style={styles.group}>
        <TextField
          icon={{ ios: 'envelope.fill', material: 'mail' }}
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
        <TextField
          ref={passwordRef}
          icon={{ ios: 'lock.fill', material: 'lock' }}
          trailing={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}
              hitSlop={12}
              onPress={() => setShowPassword((value) => !value)}>
              <SymbolIcon
                ios={showPassword ? 'eye.slash' : 'eye'}
                material={showPassword ? 'visibility_off' : 'visibility'}
                color={theme.textSecondary}
                size={22}
              />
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
        <Button
          title={isSignUp ? t('auth.createAccount') : t('auth.signIn')}
          loading={pending === 'email'}
          disabled={pending !== null}
          onPress={submit}
        />
      </View>

      <View style={styles.divider}>
        <View style={[styles.line, { backgroundColor: theme.border }]} />
        <ThemedText type="small" themeColor="textSecondary">
          {t('or')}
        </ThemedText>
        <View style={[styles.line, { backgroundColor: theme.border }]} />
      </View>

      <View style={styles.providers}>
        {/* Sign in with Apple is iOS-first, so Android shows Google and email only. */}
        {Platform.OS !== 'android' && (
          <View style={styles.provider}>
            <Button
              // Apple's own button stays black, whatever the app's colours.
              variant="black"
              title="Apple"
              accessibilityLabel={isSignUp ? t('auth.appleUp') : t('auth.appleIn')}
              icon={
                <SymbolView name={{ ios: 'apple.logo' }} tintColor="#FFFFFF" size={18} fallback={<View />} />
              }
              loading={pending === 'apple'}
              disabled={pending !== null}
              onPress={() => run('apple')}
            />
          </View>
        )}
        <View style={styles.provider}>
          <Button
            variant="outline"
            title="Google"
            accessibilityLabel={isSignUp ? t('auth.googleUp') : t('auth.googleIn')}
            icon={<GoogleMark size={18} />}
            loading={pending === 'google'}
            disabled={pending !== null}
            onPress={() => run('google')}
          />
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setMode(isSignUp ? 'sign-in' : 'sign-up');
          setSubmitted(false);
        }}
        style={styles.switch}>
        <ThemedText type="small" themeColor="textSecondary">
          {isSignUp ? t('auth.hasAccount') : t('auth.newHere')}
          <ThemedText type="smallBold" style={{ color: theme.primaryText }}>
            {isSignUp ? t('auth.signIn') : t('auth.createAccount')}
          </ThemedText>
        </ThemedText>
      </Pressable>

      {TEST_LOGIN ? (
        <Pressable
          accessibilityRole="button"
          disabled={pending !== null}
          onPress={() => run('email', TEST_LOGIN.email, TEST_LOGIN.password, false)}
          style={styles.test}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.testText}>
            {t('auth.testSignIn')}
          </ThemedText>
        </Pressable>
      ) : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  switch: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  group: {
    gap: 12,
  },
  providers: { flexDirection: 'row', gap: 12 },
  provider: { flex: 1 },
  test: { minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  testText: { textDecorationLine: 'underline' },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  line: {
    flex: 1,
    height: 1,
  },
});
