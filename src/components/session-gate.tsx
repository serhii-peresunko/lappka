import { StyleSheet, View } from 'react-native';

import { Button, Text } from '@/components/text';
import { useI18n } from '@/i18n';
import { isSupabaseConfigured } from '@/lib/supabase';
import { UI_ONLY } from '@/lib/ui-only';
import { useSession } from '@/providers/session';
import { useColors } from '@/lib/theme';

/**
 * Covers the app while the account is not ready: restoring the sign-in, a failed load, or a missing setup.
 * It lies over the navigator (rather than replacing it) so the navigator keeps its state.
 */
export function SessionGate() {
  const c = useColors();
  const { status, reload, signOut } = useSession();
  const { t } = useI18n();

  if ((UI_ONLY || isSupabaseConfigured) && status === 'ready') return null;

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: c.card, justifyContent: 'center', padding: 16 }]}>
      {!isSupabaseConfigured ? (
        <>
          <Text>{t('setup.title')}</Text>
          <Text>{t('setup.body')}</Text>
        </>
      ) : status === 'loading' ? (
        <Text>…</Text>
      ) : (
        <>
          <Text>{t('error.title')}</Text>
          <Text>{t('error.load')}</Text>
          <Button title={t('error.retry')} onPress={reload} />
          <Button title={t('settings.signOut')} onPress={() => void signOut()} />
        </>
      )}
    </View>
  );
}
