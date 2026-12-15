import type { PropsWithChildren, Ref } from 'react';
import { ScrollView, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Text } from '@/components/text';
import { useEventActions } from '@/hooks/use-event-actions';
import { useI18n } from '@/i18n';
import { isoToInput } from '@/lib/dates';
import { doneKey, toggleDone, useDoneEvents } from '@/lib/done-events';
import { kindKey } from '@/lib/event-kinds';
import { useSession, type PetEvent } from '@/providers/session';

// No design here on purpose: system controls and only the layout needed to use them.

/** A scrolling screen. `underMenu`: it runs on behind the floating bottom menu, so the glass has something to show. */
export function Screen({ children, underMenu }: PropsWithChildren<{ underMenu?: boolean }>) {
  return (
    <SafeAreaView style={{ flex: 1 }} edges={underMenu ? ['top', 'left', 'right'] : undefined}>
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 12 }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

/** A text field: its label above a system text box. */
export function Field({ label, error, ref, ...props }: TextInputProps & { label: string; error?: string; ref?: Ref<TextInputInstance> }) {
  return (
    <View>
      <Text>{label}</Text>
      <TextInput ref={ref} aria-label={label} style={{ borderWidth: 1, padding: 8 }} {...props} />
      {error ? <Text>{error}</Text> : null}
    </View>
  );
}

/** One option of a choice: a button with a filled or empty mark. */
export function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Button title={`${selected ? '● ' : '○ '}${label}`} onPress={onPress} />;
}

/** Events as lines: a tap on the line opens the event, the box marks it done. */
export function EventList({ events }: { events: PetEvent[] }) {
  const { t } = useI18n();
  const open = useEventActions();
  const done = useDoneEvents();
  const pets = useSession().session?.pets ?? [];
  // With one pet its name on every line would only be noise.
  const petName = (id: string) => (pets.length > 1 ? pets.find((pet) => pet.id === id)?.name : undefined);

  if (events.length === 0) return <Text>{t('events.nothingPlanned')}</Text>;

  return events.map((event) => (
    <View key={event.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Button title={done.has(doneKey(event)) ? '☑' : '☐'} accessibilityLabel={t('event.done')} onPress={() => toggleDone(event)} />
      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        <Button title={[`${isoToInput(event.date)} ${event.time ?? t('event.allDay')}`, t(kindKey(event.kind)), petName(event.petId)].filter(Boolean).join(' · ')} onPress={() => open(event)} />
        {event.description ? <Text>{event.description}</Text> : null}
      </View>
    </View>
  ));
}
