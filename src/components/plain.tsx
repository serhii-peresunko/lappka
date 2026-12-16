import { useState, type PropsWithChildren, type ReactNode, type Ref } from 'react';
import { Pressable, ScrollView, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { Backdrop } from '@/components/backdrop';
import { TAB_BAR_SPACE } from '@/components/glass-tab-bar';
import { SymbolView } from 'expo-symbols';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Text } from '@/components/text';
import { useEventActions } from '@/hooks/use-event-actions';
import { useI18n } from '@/i18n';
import { isoToInput } from '@/lib/dates';
import { doneKey, toggleDone, useDoneEvents } from '@/lib/done-events';
import { kindKey } from '@/lib/event-kinds';
import { useSession, type PetEvent } from '@/providers/session';
import { fontFamily } from '@/lib/fonts';
import { useColors } from '@/lib/theme';

// No design here on purpose: system controls and only the layout needed to use them.

/** A scrolling screen. `underMenu`: it runs on behind the floating bottom menu, so the glass has something to show. */
export function Screen({ children, underMenu, gap = 12 }: PropsWithChildren<{ underMenu?: boolean; gap?: number }>) {
  return (
    <View style={{ flex: 1 }}>
      <Backdrop />
      <SafeAreaView style={{ flex: 1 }} edges={underMenu ? ['top', 'left', 'right'] : ['left', 'right', 'bottom']}>
        <ScrollView
          contentContainerStyle={{
            // Fills the screen when short, so an empty state can sit in the middle of what is left.
            flexGrow: 1,
            padding: 20,
            gap,
            paddingBottom: underMenu ? TAB_BAR_SPACE + 20 : 20,
          }}
          keyboardShouldPersistTaps="handled"
          // Clears the status bar and the system header, where there is one.
          contentInsetAdjustmentBehavior="automatic"
          automaticallyAdjustKeyboardInsets
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    </View>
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
  const c = useColors();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 13, color: c.muted }}>{label}</Text>
      <View style={{ justifyContent: 'center' }}>
        <TextInput
          ref={ref}
          aria-label={label}
          placeholderTextColor={c.faint}
          selectionColor={c.ink}
          style={[
            {
              fontFamily: fontFamily('400'),
              minHeight: 52,
              paddingLeft: 16,
              paddingRight: trailing ? 56 : 16,
              paddingVertical: 12,
              borderRadius: 14,
              borderCurve: 'continuous',
              borderWidth: 1.5,
              borderColor: error ? '#D92D20' : focused ? c.ink : 'transparent',
              backgroundColor: c.card,
              fontSize: 17,
              color: c.ink,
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

/** A choice as a pill; the chosen one is filled black. */
export function Chip({
  label,
  selected,
  onPress,
  icon,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: (color: string) => ReactNode;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        height: 44,
        paddingHorizontal: 18,
        borderRadius: 22,
        flexDirection: 'row',
        gap: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: selected ? c.ink : c.card,
      }}
    >
      {icon?.(selected ? c.onInk : c.ink)}
      <Text style={{ fontSize: 16, color: selected ? c.onInk : c.ink }}>{label}</Text>
    </Pressable>
  );
}

/** A big choice card for two side by side: the picture above the name; the chosen one is filled black. */
export function ChoiceCard({
  label,
  selected,
  onPress,
  icon,
  height = 104,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: (color: string) => ReactNode;
  height?: number;
}) {
  const c = useColors();
  const color = selected ? c.onInk : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        flex: 1,
        height,
        borderRadius: 14,
        borderCurve: 'continuous',
        gap: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: selected ? c.ink : c.card,
      }}
    >
      {icon?.(color)}
      <Text style={{ fontSize: 16, color }}>{label}</Text>
    </Pressable>
  );
}

/** Chips in a wrapping row. */
export function Chips({ children }: PropsWithChildren) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}

/** A white rounded block for a group of related controls. */
export function Card({ children }: PropsWithChildren) {
  const c = useColors();
  return (
    <View
      style={{
        padding: 16,
        borderRadius: 14,
        borderCurve: 'continuous',
        backgroundColor: c.card,
      }}
    >
      {children}
    </View>
  );
}

/** A white row that opens a list: small label, the chosen value, an arrow. */
export function PickerRow({
  label,
  value,
  placeholder,
  onPress,
  error,
}: {
  label: string;
  value?: string;
  placeholder: string;
  onPress: () => void;
  error?: string;
}) {
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ?? placeholder}`}
        onPress={onPress}
        style={{
          minHeight: 64,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 16,
          borderRadius: 14,
          borderCurve: 'continuous',
          backgroundColor: c.card,
          borderWidth: 1.5,
          borderColor: error ? '#D92D20' : 'transparent',
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 13, color: c.muted }}>{label}</Text>
          <Text numberOfLines={1} style={{ fontSize: 17, color: value ? c.ink : c.faint }}>
            {value ?? placeholder}
          </Text>
        </View>
        <SymbolView name="chevron.right" tintColor={c.faint} size={16} />
      </Pressable>
      {error ? <Text style={{ fontSize: 13, color: '#D92D20' }}>{error}</Text> : null}
    </View>
  );
}

/** A screen's big heading, with 16pt under it. `gap` is the space the screen already puts between its parts. */
export function Title({ children, gap = 12 }: { children: ReactNode; gap?: number }) {
  const c = useColors();
  return (
    <Text
      accessibilityRole="header"
      style={{
        fontSize: 32,
        lineHeight: 38,
        fontWeight: '700',
        letterSpacing: -0.5,
        color: c.ink,
        marginTop: 8,
        marginBottom: 16 - gap,
      }}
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
  const c = useColors();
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
        borderColor: c.ink,
        backgroundColor: filled ? c.ink : 'transparent',
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {icon}
      <Text style={{ fontSize: 17, color: filled ? c.onInk : c.ink }}>{title}</Text>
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
