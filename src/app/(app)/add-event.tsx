import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { DateField } from '@/components/date-field';
import { Choice, Field, Screen } from '@/components/plain';
import { Button, Text } from '@/components/text';
import { useTask } from '@/hooks/use-task';
import { todayIso, toIso } from '@/lib/dates';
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
/** Noon, so the day never shifts with the time zone. */
const dayOf = (iso: string) => new Date(`${iso}T12:00:00`);
/** An hour after `hhmm` (at most 23:59), where an empty end time starts. */
const afterHour = (hhmm: string) => {
  const date = timeToDate(hhmm);
  date.setHours(date.getHours() + 1);
  return date.getDate() === new Date().getDate() ? date : timeToDate('23:59');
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
  const { t } = useI18n();

  const { pending, run } = useTask();
  const pets = session?.pets ?? [];
  const [pickedPet, setPickedPet] = useState(editing?.petId ?? petParam);
  const pet = pets.find((item) => item.id === pickedPet) ?? pets[0];
  const [description, setDescription] = useState(editing?.description ?? '');
  // A vaccination keeps its own type on the list, so it can be added and edited as one.
  const kinds: EventKind[] = (editing?.kind ?? kindParam) === 'vaccine' ? ['vaccine', ...EVENT_KIND_ORDER] : EVENT_KIND_ORDER;
  const [kind, setKind] = useState<EventKind>(editing?.kind ?? kinds.find((value) => value === kindParam) ?? 'vet');
  const [date, setDate] = useState(editing?.date ?? dateParam ?? todayIso());
  const [time, setTime] = useState(editing?.time ?? '');
  // Empty while the event has no end; only possible with a start time.
  const [endTime, setEndTime] = useState(editing?.endTime ?? '');
  const [reminderMode, setReminderMode] = useState<ReminderMode>(() => reminderModeOf(editing?.reminder));
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(() => modeOf(editing?.repeat));
  const [customReminder, setCustomReminder] = useState(() => customReminderOf(editing?.reminder));
  const [custom, setCustom] = useState<Repeat>(editing?.repeat ?? { every: 2, unit: 'week' });

  const customMinutes = Math.min(MAX_REMINDER, Number(customReminder.amount || 0) * UNIT_MINUTES[customReminder.unit]);
  const reminder: number | null =
    reminderMode === 'quarter' ? 15 : reminderMode === 'hour' ? 60 : reminderMode === 'custom' ? customMinutes : null;

  async function chooseReminder(mode: ReminderMode) {
    setReminderMode(mode);
    // The first reminder asks the phone for permission to notify; a refusal is told once, not on every save.
    if (mode !== 'none' && !(await ensureReminderPermission())) Alert.alert(t('event.reminder'), t('reminder.denied'));
  }

  // The event ends after it starts.
  const endError = time && endTime && endTime <= time ? t('event.errEnd') : undefined;

  async function save() {
    if (endError || !pet) return;
    const fields = { petId: pet.id, description: description.trim(), kind, date, time: time || null, endTime: time && endTime ? endTime : null, repeat: repeatFor(repeatMode, custom), reminder };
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

  if (session && pets.length === 0) return <Redirect href="/add-pet" />;

  const openCustomRepeat = repeatMode === 'custom';
  const openCustomReminder = reminderMode === 'custom';

  return (
    <Screen>
      <Button title={t('close')} onPress={() => router.back()} />
      <Text accessibilityRole="header" style={{ marginBottom: 4 }}>{t(editing ? 'event.editTitle' : 'event.title')}</Text>

      {pets.length > 1
        ? pets.map((item) => <Choice key={item.id} label={item.name} selected={item.id === pet?.id} onPress={() => setPickedPet(item.id)} />)
        : null}

      <Text>{t('event.what', { name: pet?.name ?? '' })}</Text>
      {kinds.map((value) => (
        <Choice key={value} label={t(kindKey(value))} selected={value === kind} onPress={() => setKind(value)} />
      ))}

      <DateField label={t('event.date')} mode="date" value={dayOf(date)} onChange={(picked) => setDate(toIso(picked))} />
      <DateField
        label={t('event.time')}
        mode="time"
        value={time ? timeToDate(time) : null}
        initial={timeToDate('09:00')}
        emptyTitle={t('event.allDay')}
        onChange={(picked) => setTime(dateToTime(picked))}
        onClear={() => {
          setTime('');
          setEndTime('');
        }}
        clearTitle={t('event.clearTime')}
      />
      {time ? (
        <DateField
          label={t('event.until')}
          mode="time"
          value={endTime ? timeToDate(endTime) : null}
          initial={afterHour(time)}
          emptyTitle={t('event.addEnd')}
          onChange={(picked) => setEndTime(dateToTime(picked))}
          onClear={() => setEndTime('')}
          clearTitle={t('event.clearEnd')}
          error={endError}
        />
      ) : null}

      <Field
        label={t('event.descLabel')}
        placeholder={t('event.descPlaceholder')}
        value={description}
        onChangeText={setDescription}
        autoCapitalize="sentences"
        maxLength={500}
        multiline
      />

      <Text>{t('event.repeat')}</Text>
      {REPEATS.map((item) => (
        <Choice key={item.value} label={item.label} selected={item.value === repeatMode} onPress={() => setRepeatMode(item.value)} />
      ))}
      {openCustomRepeat ? (
        <>
          <Text>{`${t('repeat.every')} ${custom.every}`}</Text>
          <Button title="−" onPress={() => setCustom((c) => ({ ...c, every: Math.max(1, c.every - 1) }))} />
          <Button title="+" onPress={() => setCustom((c) => ({ ...c, every: Math.min(99, c.every + 1) }))} />
          {UNITS.map((unit) => (
            <Choice key={unit} label={t(`repeat.${unit}` as const)} selected={unit === custom.unit} onPress={() => setCustom((c) => ({ ...c, unit }))} />
          ))}
        </>
      ) : null}

      <Text>{t('event.reminder')}</Text>
      {REMINDERS.map((item) => (
        <Choice key={item.value} label={item.value === 'custom' && openCustomReminder ? reminderLabel : item.label} selected={item.value === reminderMode} onPress={() => void chooseReminder(item.value)} />
      ))}
      {openCustomReminder ? (
        <>
          <Field
            label={t('reminder.before')}
            value={customReminder.amount}
            onChangeText={(text) => setCustomReminder((c) => ({ ...c, amount: text.replace(/\D/g, '').slice(0, 5) }))}
            keyboardType="number-pad"
          />
          {(['minutes', 'hours', 'days'] as const).map((unit) => (
            <Choice key={unit} label={t(`reminder.${unit}` as const)} selected={unit === customReminder.unit} onPress={() => setCustomReminder((c) => ({ ...c, unit }))} />
          ))}
        </>
      ) : null}
      {reminderMode !== 'none' && !time ? <Text>{t('reminder.note')}</Text> : null}

      <Button title={t(editing ? 'event.saveChanges' : 'event.save')} disabled={pending} onPress={save} />
      {editing ? <Button title={t('event.delete')} disabled={pending} onPress={askDelete} /> : null}
    </Screen>
  );
}
