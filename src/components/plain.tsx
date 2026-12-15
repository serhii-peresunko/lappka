import { useState, type PropsWithChildren, type ReactNode, type Ref } from 'react';
import { Pressable, ScrollView, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { TAB_BAR_SPACE } from '@/components/glass-tab-bar';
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
export function Screen({ children, underMenu, gap = 12 }: PropsWithChildren<{ underMenu?: boolean; gap?: number }>) {
  return (
    <SafeAreaView style={{ flex: 1 }} edges={underMenu ? ['top', 'left', 'right'] : ['left', 'right', 'bottom']}>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap, paddingBottom: underMenu ? TAB_BAR_SPACE + 20 : 20 }}
        keyboardShouldPersistTaps="handled"
        // Clears the status bar and the system header, where there is one.
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustKeyboardInsets
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

/** A text field: a small label above a white rounded box; the edge turns black on focus and red on an error. */
export function Field({
  label,
  error,
  trailing,
  ref,
  style,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & {
  label: string;
  error?: string;
  trailing?: ReactNode;
  ref?: Ref<TextInputInstance>;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 13, color: '#6B6B6B' }}>{label}</Text>
      <View style={{ justifyContent: 'center' }}>
        <TextInput
          ref={ref}
          aria-label={label}
          placeholderTextColor="#A3A3A3"
          selectionColor="#000000"
          style={[
            {
              minHeight: 52,
              paddingLeft: 16,
              paddingRight: trailing ? 56 : 16,
              paddingVertical: 12,
              borderRadius: 14,
              borderCurve: 'continuous',
              borderWidth: 1.5,
              borderColor: error ? '#D92D20' : focused ? '#000000' : 'transparent',
              backgroundColor: '#FFFFFF',
              fontSize: 17,
              color: '#000000',
            },
            style,
          ]}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...props}
        />
        {trailing ? <View style={{ position: 'absolute', right: 4 }}>{trailing}</View> : null}
      </View>
      {error ? <Text style={{ fontSize: 13, color: '#D92D20' }}>{error}</Text> : null}
    </View>
  );
}

/** A screen's big heading. */
export function Title({ children }: { children: ReactNode }) {
  return (
    <Text
      accessibilityRole="header"
      style={{ fontSize: 32, lineHeight: 38, fontWeight: '700', letterSpacing: -0.5, color: '#000000', marginTop: 8, marginBottom: 8 }}
    >
      {children}
    </Text>
  );
}

/** A full-width action: with a black edge, or filled black when `filled`. */
export function ActionButton({
  title,
  onPress,
  disabled,
  filled,
  icon,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  filled?: boolean;
  icon?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        height: 52,
        borderRadius: 12,
        borderCurve: 'continuous',
        flexDirection: 'row',
        gap: 8,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#000000',
        backgroundColor: filled ? '#000000' : 'transparent',
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {icon}
      <Text style={{ fontSize: 17, color: filled ? '#FFFFFF' : '#000000' }}>{title}</Text>
    </Pressable>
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
        <Button
          title={[`${isoToInput(event.date)} ${event.time ?? t('event.allDay')}`, t(kindKey(event.kind)), petName(event.petId)]
            .filter(Boolean)
            .join(' · ')}
          onPress={() => open(event)}
        />
        {event.description ? <Text>{event.description}</Text> : null}
      </View>
    </View>
  ));
}
