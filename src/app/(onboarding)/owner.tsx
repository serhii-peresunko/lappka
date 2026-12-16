import { useState } from 'react';
import { Field, Screen } from '@/components/plain';
import { Button, Text } from '@/components/text';
import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { useSession } from '@/providers/session';

/** The end of registration: the owner's name. The app opens on the home screen right after. */
export default function OwnerScreen() {
  const { saveOwnerName } = useSession();
  const { t } = useI18n();
  const { pending, run } = useTask();
  const [name, setName] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const error = name.trim() ? undefined : t('owner.error');

  function next() {
    setSubmitted(true);
    if (error) return;
    // Saving the name opens the app.
    void run(() => saveOwnerName(name.trim()));
  }

  return (
    <Screen>
      <Text accessibilityRole="header" style={{ marginBottom: 4 }}>{t('owner.title')}</Text>
      <Field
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
      <Button title={t('continue')} disabled={pending} onPress={next} />
    </Screen>
  );
}
