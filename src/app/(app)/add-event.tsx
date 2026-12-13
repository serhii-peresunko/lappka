import DateTimePicker from '@react-native-community/datetimepicker';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { Button, Text } from '@/components/text';
import { Field, Screen } from '@/components/plain';
import { useTask } from '@/hooks/use-task';
import {
  isoToInput,
  parseDateInput,
  todayIso,
  toIso,
} from '@/lib/dates';
import { ensureReminderPermission } from '@/lib/reminders';
import { EVENT_KIND_ORDER, kindKey } from '@/lib/event-kinds';
import { useI18n } from '@/i18n';
import { useSession, type EventKind, type Repeat } from '@/providers/session';

const pad = (n: number) => String(n).padStart(2, '0');
const timeToDate = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return date;
};
const dateToTime = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

type RepeatMode = 'none' | 'daily' | 'weekly' | 'custom';

function repeatFor(mode: RepeatMode, custom: Repeat): Repeat | null {
  if (mode === 'daily') return { every: 1, unit: 'day' };
  if (mode === 'weekly') return { every: 1, unit: 'week' };
  if (mode === 'custom') return custom;
  return null;
}

/** Which repeat button an existing repeat matches (anything else is "custom"). */
function modeOf(repeat: Repeat | null | undefined): RepeatMode {
  if (!repeat) return 'none';
  if (repeat.every === 1 && repeat.unit === 'day') return 'daily';
  if (repeat.every === 1 && repeat.unit === 'week') return 'weekly';
  return 'custom';
}

const UNITS: Repeat['unit'][] = ['day', 'week', 'month', 'year'];

type ReminderMode = 'none' | 'quarter' | 'hour' | 'custom';
type ReminderUnit = 'minutes' | 'hours' | 'days';

const UNIT_MINUTES: Record<ReminderUnit, number> = { minutes: 1, hours: 60, days: 1440 };
/** Four weeks, the most the database keeps. */
const MAX_REMINDER = 40320;

/** Which reminder button an existing reminder matches (anything else is "custom"). */
function reminderModeOf(minutes: number | null | undefined): ReminderMode {
  if (minutes == null) return 'none';
  if (minutes === 15) return 'quarter';
  if (minutes === 60) return 'hour';
  return 'custom';
}

/** A custom reminder in the biggest unit that divides it: 2880 minutes reads as 2 days. */
function customReminderOf(minutes: number | null | undefined): { amount: string; unit: ReminderUnit } {
  if (!minutes) return { amount: '30', unit: 'minutes' };
  const unit: ReminderUnit = minutes % 1440 === 0 ? 'days' : minutes % 60 === 0 ? 'hours' : 'minutes';
  return { amount: String(minutes / UNIT_MINUTES[unit]), unit };
}

/** Add an event to the calendar: its type, day (and time or period), description, repeat and reminder. */
export default function AddEventScreen() {
  const router = useRouter();
  const { date: dateParam, id, kind: kindParam, petId: petParam } = useLocalSearchParams<{ date?: string; id?: string; kind?: string; petId?: string }>();
  const { session, addEvent, updateEvent, removeEvent, events } = useSession();
  // With an id the form edits that event; without one it creates a new one.
  const editing = id ? events.find((item) => item.id === id) : undefined;
  const { t, locale } = useI18n();

  const { pending, run } = useTask();
  const pets = session?.pets ?? [];
  const [pickedPet, setPickedPet] = useState(editing?.petId ?? petParam);
  const pet = pets.find((item) => item.id === pickedPet) ?? pets[0];
  const [description, setDescription] = useState(editing?.description ?? '');
  // A vaccination keeps its own type on the list, so it can be added and edited as one.
  const kinds: EventKind[] = (editing?.kind ?? kindParam) === 'vaccine' ? ['vaccine', ...EVENT_KIND_ORDER] : EVENT_KIND_ORDER;
  const [kind, setKind] = useState<EventKind>(editing?.kind ?? kinds.find((value) => value === kindParam) ?? 'vet');
  const [dateText, setDateText] = useState(isoToInput(editing?.date ?? dateParam ?? todayIso()));
  // Empty while the event is a single day.
  const [endText, setEndText] = useState(editing?.endDate ? isoToInput(editing.endDate) : '');
  const [time, setTime] = useState(editing?.time ?? '');
  const [pickingEnd, setPickingEnd] = useState(false);
  const [pickingTime, setPickingTime] = useState(false);
  const [pickingDate, setPickingDate] = useState(false);
  const [pickingRepeat, setPickingRepeat] = useState(false);
  const [pickingReminder, setPickingReminder] = useState(false);
  const [reminderMode, setReminderMode] = useState<ReminderMode>(() => reminderModeOf(editing?.reminder));
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(() => modeOf(editing?.repeat));
  const [customReminder, setCustomReminder] = useState(() => customReminderOf(editing?.reminder));
  const [custom, setCustom] = useState<Repeat>(editing?.repeat ?? { every: 2, unit: 'week' });

  const customMinutes = Math.min(MAX_REMINDER, Number(customReminder.amount || 0) * UNIT_MINUTES[customReminder.unit]);
  const reminder: number | null =
    reminderMode === 'quarter' ? 15 : reminderMode === 'hour' ? 60 : reminderMode === 'custom' ? customMinutes : null;

  async function chooseReminder(mode: ReminderMode) {
    setReminderMode(mode);
    // "Custom" stays open for its settings; the ready-made ones close the list.
    if (mode !== 'custom') setPickingReminder(false);
    // The first reminder asks the phone for permission to notify; a refusal is told once, not on every save.
    if (mode !== 'none' && !(await ensureReminderPermission())) Alert.alert(t('event.reminder'), t('reminder.denied'));
  }

  const date = parseDateInput(dateText);
  // The picker works with a real date; the form keeps the day as DD.MM.YYYY text.
  const pickedDate = new Date(`${date ?? todayIso()}T12:00:00`);
  const endDate = endText ? parseDateInput(endText) : null;
  // The period ends on the first day or later; the start can be moved past an end chosen before.
  const periodError = endText && date && (!endDate || endDate < date) ? t('event.errPeriod') : undefined;
  const errors = {
    date: date ? undefined : t('event.errDate'),
  };

  async function save() {
    if (errors.date || !date || periodError || !pet) return;
    const fields = { petId: pet.id, description: description.trim(), kind, date, endDate: endDate === date ? null : endDate, time: time || null, repeat: repeatFor(repeatMode, custom), reminder };
    // The sheet closes only once the server has the event; on a failure the form stays filled.
    if (await run(() => (editing ? updateEvent(editing.id, fields) : addEvent(fields)))) router.back();
  }

  function askDelete() {
    if (!editing) return;
    Alert.alert(t('event.deleteTitle'), editing.repeat ? t('event.deleteRepeating') : t('event.deleteMessage'), [
      { text: t('petMenu.cancel'), style: 'cancel' },
      {
        text: t('event.delete'),
        style: 'destructive',
        onPress: async () => {
          if (await run(() => removeEvent(editing.id))) router.back();
        },
      },
    ]);
  }

  const REPEATS: { value: RepeatMode; label: string }[] = [
    { value: 'none', label: t('repeat.none') },
    { value: 'daily', label: t('repeat.daily') },
    { value: 'weekly', label: t('repeat.weekly') },
    { value: 'custom', label: t('repeat.custom') },
  ];

  const REMINDERS: { value: ReminderMode; label: string }[] = [
    { value: 'none', label: t('reminder.none') },
    { value: 'quarter', label: t('reminder.quarter') },
    { value: 'hour', label: t('reminder.hour') },
    { value: 'custom', label: t('repeat.custom') },
  ];
  const reminderLabel =
    reminderMode === 'custom'
      ? `${customReminder.amount || 0} · ${t(`reminder.${customReminder.unit}` as const)}`
      : (REMINDERS.find((item) => item.value === reminderMode)?.label ?? '');

  // The row shows the chosen repeat; a custom one is spelled out ("Every 2 · Week").
  const repeatLabel =
    repeatMode === 'custom'
      ? `${t('repeat.every')} ${custom.every} · ${t(`repeat.${custom.unit}` as const)}`
      : (REPEATS.find((item) => item.value === repeatMode)?.label ?? '');

  if (session && pets.length === 0) return <Redirect href="/add-pet" />;

  const toggle = (which: 'date' | 'end' | 'time' | 'repeat' | 'reminder') => {
    setPickingEnd((open) => which === 'end' && !open);
    setPickingDate((open) => which === 'date' && !open);
    setPickingTime((open) => which === 'time' && !open);
    setPickingRepeat((open) => which === 'repeat' && !open);
    setPickingReminder((open) => which === 'reminder' && !open);
  };
  const mark = (selected: boolean) => (selected ? '● ' : '○ ');

  return (
    <Screen>
      <Button title={t('close')} onPress={() => router.back()} />
      <Text accessibilityRole="header">{t(editing ? 'event.editTitle' : 'event.title')}</Text>
      {pets.length > 1 ? (
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row' }}>
          {pets.map((item) => (
            <Button key={item.id} title={`${mark(item.id === pet?.id)}${item.name}`} onPress={() => setPickedPet(item.id)} />
          ))}
        </View>
      ) : null}
      <Text>{t('event.what', { name: pet?.name ?? '' })}</Text>
      {kinds.map((value) => (
        <Button key={value} title={`${mark(value === kind)}${t(kindKey(value))}`} onPress={() => setKind(value)} />
      ))}

      <Button title={`${t('event.date')}: ${dateText}`} onPress={() => toggle('date')} />
      {pickingDate ? (
        <DateTimePicker
          mode="date"
          locale={locale}
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          value={pickedDate}
          onValueChange={(_, picked) => setDateText(isoToInput(toIso(picked)))}
          onDismiss={() => setPickingDate(false)}
        />
      ) : null}

      <Button
        title={`${t('event.time')}: ${time || t('event.allDay')}`}
        onPress={() => {
          if (!time) setTime('09:00');
          toggle('time');
        }}
      />
      {time ? (
        <Button
          title={t('event.clearTime')}
          onPress={() => {
            setTime('');
            setPickingTime(false);
          }}
        />
      ) : null}
      {pickingTime ? (
        <DateTimePicker
          mode="time"
          locale={locale}
          is24Hour
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          value={timeToDate(time || '09:00')}
          onValueChange={(_, picked) => setTime(dateToTime(picked))}
          onDismiss={() => setPickingTime(false)}
        />
      ) : null}

      {endText ? (
        <>
          <Button title={`${t('event.until')}: ${endText}`} onPress={() => toggle('end')} />
          <Button
            title={t('event.clearPeriod')}
            onPress={() => {
              setEndText('');
              setPickingEnd(false);
            }}
          />
        </>
      ) : (
        <Button
          title={t('event.addPeriod')}
          onPress={() => {
            const next = new Date(pickedDate);
            next.setDate(next.getDate() + 1);
            setEndText(isoToInput(toIso(next)));
            toggle('end');
          }}
        />
      )}
      {pickingEnd ? (
        <DateTimePicker
          mode="date"
          locale={locale}
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          minimumDate={pickedDate}
          value={new Date(`${endDate ?? date ?? todayIso()}T12:00:00`)}
          onValueChange={(_, picked) => setEndText(isoToInput(toIso(picked)))}
          onDismiss={() => setPickingEnd(false)}
        />
      ) : null}
      {periodError ? <Text>{periodError}</Text> : null}

      <Field label={t('event.descLabel')} placeholder={t('event.descPlaceholder')} value={description} onChangeText={setDescription} autoCapitalize="sentences" maxLength={500} multiline />

      <Button title={`${t('event.repeat')}: ${repeatLabel}`} onPress={() => toggle('repeat')} />
      {pickingRepeat ? (
        <>
          {REPEATS.map((item) => (
            <Button
              key={item.value}
              title={`${mark(item.value === repeatMode)}${item.label}`}
              onPress={() => {
                setRepeatMode(item.value);
                // "Custom" stays open for its settings; the ready-made ones close the list.
                if (item.value !== 'custom') setPickingRepeat(false);
              }}
            />
          ))}
          {repeatMode === 'custom' ? (
            <>
              <Text>{`${t('repeat.every')} ${custom.every}`}</Text>
              <Button title="−" onPress={() => setCustom((c) => ({ ...c, every: Math.max(1, c.every - 1) }))} />
              <Button title="+" onPress={() => setCustom((c) => ({ ...c, every: Math.min(99, c.every + 1) }))} />
              {UNITS.map((unit) => (
                <Button key={unit} title={`${mark(unit === custom.unit)}${t(`repeat.${unit}` as const)}`} onPress={() => setCustom((c) => ({ ...c, unit }))} />
              ))}
            </>
          ) : null}
        </>
      ) : null}

      <Button title={`${t('event.reminder')}: ${reminderLabel}`} onPress={() => toggle('reminder')} />
      {pickingReminder ? REMINDERS.map((item) => <Button key={item.value} title={`${mark(item.value === reminderMode)}${item.label}`} onPress={() => void chooseReminder(item.value)} />) : null}
      {pickingReminder && reminderMode === 'custom' ? (
        <>
          <Field
            label={t('reminder.before')}
            value={customReminder.amount}
            onChangeText={(text) => setCustomReminder((c) => ({ ...c, amount: text.replace(/\D/g, '').slice(0, 5) }))}
            keyboardType="number-pad"
          />
          {(['minutes', 'hours', 'days'] as const).map((unit) => (
            <Button key={unit} title={`${mark(unit === customReminder.unit)}${t(`reminder.${unit}` as const)}`} onPress={() => setCustomReminder((c) => ({ ...c, unit }))} />
          ))}
        </>
      ) : null}
      {reminderMode !== 'none' && !time ? <Text>{t('reminder.note')}</Text> : null}

      <Button title={t(editing ? 'event.saveChanges' : 'event.save')} disabled={pending} onPress={save} />
      {editing ? <Button title={t('event.delete')} disabled={pending} onPress={askDelete} /> : null}
    </Screen>
  );
}
