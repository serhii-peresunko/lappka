import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/button';
import { FormScreen } from '@/components/ui/form-screen';
import { PhotoCircle } from '@/components/ui/photo-circle';
import { SymbolIcon } from '@/components/ui/symbol-icon';
import { TextField } from '@/components/ui/text-field';
import { Fonts } from '@/constants/theme';
import { useTask } from '@/hooks/use-task';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { useSession } from '@/providers/session';

/** Step 1 for new users: the pet owner's account. Only a name is needed. */
export default function OwnerScreen() {
  const { saveOwnerName } = useSession();
  const { t } = useI18n();
  const theme = useTheme();

  const { pending, run } = useTask();
  const [name, setName] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const initial = name.trim().charAt(0).toUpperCase();
  const error = name.trim() ? undefined : t('owner.error');

  function next() {
    setSubmitted(true);
    if (error) return;
    // Saving the name unlocks the pet step; the layout then shows it.
    void run(() => saveOwnerName(name.trim()));
  }

  return (
    <FormScreen
      logo
      step={1}
      steps={8}
      eyebrow={t('step', { n: 1, total: 8 })}
      title={t('owner.title')}
      footer={<Button title={t('continue')} loading={pending} onPress={next} />}>
      {/* The owner's own circle: a person at first, then the first letter of the name being typed. */}
      <PhotoCircle empty={!initial}>
        {initial ? (
          <Text style={[styles.initial, { color: theme.heading }]}>{initial}</Text>
        ) : (
          <SymbolIcon ios="person.fill" material="person" color={theme.highlight} size={54} />
        )}
      </PhotoCircle>

      <TextField
        icon={{ ios: 'person.fill', material: 'person' }}
        label={t('owner.label')}
        placeholder={t('owner.placeholder')}
        value={name}
        onChangeText={setName}
        error={submitted ? error : undefined}
        autoCapitalize="words"
        maxLength={80}
        autoComplete="name"
        textContentType="name"
        returnKeyType="done"
        onSubmitEditing={next}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  initial: { fontFamily: Fonts.rounded, fontSize: 52, fontWeight: '500' },
});
