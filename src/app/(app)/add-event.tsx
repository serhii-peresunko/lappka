import { Image } from 'expo-image';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type PropsWithChildren, type ReactNode } from 'react';
import { Alert, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { DateField } from '@/components/date-field';
import { KindIcon } from '@/components/event-card';
import { PetIcon } from '@/components/pet-icons';
import { ActionButton, Field, Screen } from '@/components/plain';
import { Text } from '@/components/text';
import { useTask } from '@/hooks/use-task';
import { todayIso, toIso } from '@/lib/dates';
import { ensureReminderPermission } from '@/lib/reminders';
import { EVENT_KIND_ORDER, kindKey } from '@/lib/event-kinds';
import { useI18n } from '@/i18n';
import { useSession, type EventKind, type Repeat } from '@/providers/session';
import { useColors } from '@/lib/theme';

const pad = (n: number) => String(n).padStart(2, '0');
const timeToDate = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return date;
};
/** Noon, so the day never shifts with the time zone. */
const dayOf = (iso: string) => new Date(`${iso}T12:00:00`);
/** `minutes` after `hhmm`, at most 23:59: an event ends on the day it starts. */
const later = (hhmm: string, minutes: number) => {
  const date = timeToDate(hhmm);
  date.setMinutes(date.getMinutes() + minutes);
  return date.getDate() === new Date().getDate() ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : '23:59';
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
  const c = useColors();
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

  const minutesOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
  // A new start keeps the event as long as it was; an event without an end gets an hour.
  const moveStart = (next: string) => {
    setEndTime(later(next, time && endTime > time ? minutesOf(endTime) - minutesOf(time) : 60));
    setTime(next);
  };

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
    <Screen gap={20}>
      {/* The screen's 20pt gap less 4 makes 16pt under the title. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: -4 }}>
        <Text accessibilityRole="header" style={{ flex: 1, fontSize: 24, fontWeight: '500' }}>
          {t(editing ? 'event.editTitle' : 'event.title')}
        </Text>
        <RoundButton label={t('close')} path="m4 4 8 8M12 4l-8 8" onPress={() => router.back()} />
      </View>

      {pets.length > 1 ? (
        <Chips>
          {pets.map((item) => (
            <Chip
              key={item.id}
              label={item.name}
              selected={item.id === pet?.id}
              onPress={() => setPickedPet(item.id)}
              icon={
                <View style={{ width: 28, height: 28, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c.fill }}>
                  {item.photo ? <Image source={{ uri: item.photo }} style={{ width: 28, height: 28 }} contentFit="cover" /> : <PetIcon type={item.type} color={c.muted} size={18} />}
                </View>
              }
            />
          ))}
        </Chips>
      ) : null}

      <Section title={t('event.what', { name: pet?.name ?? '' })}>
        <Chips>
          {kinds.map((value) => (
            <Chip key={value} label={t(kindKey(value))} selected={value === kind} onPress={() => setKind(value)} icon={<KindIcon kind={value} size={16} />} />
          ))}
        </Chips>
      </Section>

      <View style={{ gap: 8, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: c.card }}>
        <DateField label={t('event.date')} mode="date" value={dayOf(date)} onChange={(picked) => setDate(toIso(picked))} />
        <Divider />
        {/* One line for the whole period; the cross makes it an all-day event again. */}
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 }}>
            <Text style={{ flex: 1, fontSize: 16 }}>{t('event.time')}</Text>
            {/* Always a pair, "00:00 – 00:00" while nothing is chosen; a tap on either gives it a time. */}
            <DateField bare label={t('event.time')} mode="time" value={time ? timeToDate(time) : null} initial={timeToDate('09:00')} emptyTitle="00:00" onChange={(picked) => moveStart(dateToTime(picked))} />
            <Text style={{ color: c.muted }}>–</Text>
            <DateField
              bare
              label={t('event.until')}
              mode="time"
              value={endTime ? timeToDate(endTime) : null}
              initial={timeToDate(later(time || '09:00', 60))}
              emptyTitle="00:00"
              onChange={(picked) => {
                if (!time) setTime('09:00');
                setEndTime(dateToTime(picked));
              }}
            />
            {time ? (
              <RoundButton
                filled
                label={t('event.clearTime')}
                path="m5 5 6 6M11 5l-6 6"
                onPress={() => {
                  setTime('');
                  setEndTime('');
                }}
              />
            ) : null}
          </View>
          {endError ? <Text style={{ fontSize: 12, color: c.accent }}>{endError}</Text> : null}
        </View>
      </View>

      <Field
        label={t('event.descLabel')}
        placeholder={t('event.descPlaceholder')}
        value={description}
        onChangeText={setDescription}
        autoCapitalize="sentences"
        maxLength={500}
        multiline
      />

      <Section title={t('event.repeat')}>
        <Chips>
          {REPEATS.map((item) => (
            <Chip key={item.value} label={item.label} selected={item.value === repeatMode} onPress={() => setRepeatMode(item.value)} />
          ))}
        </Chips>
        {openCustomRepeat ? (
          <View style={{ gap: 12, padding: 16, borderRadius: 12, backgroundColor: c.card }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 16 }}>{`${t('repeat.every')} ${custom.every}`}</Text>
              <RoundButton filled label="−" path="M3 8h10" onPress={() => setCustom((value) => ({ ...value, every: Math.max(1, value.every - 1) }))} />
              <RoundButton filled label="+" path="M8 3v10M3 8h10" onPress={() => setCustom((value) => ({ ...value, every: Math.min(99, value.every + 1) }))} />
            </View>
            <Chips>
              {UNITS.map((unit) => (
                <Chip key={unit} inCard label={t(`repeat.${unit}` as const)} selected={unit === custom.unit} onPress={() => setCustom((value) => ({ ...value, unit }))} />
              ))}
            </Chips>
          </View>
        ) : null}
      </Section>

      <Section title={t('event.reminder')}>
        <Chips>
          {REMINDERS.map((item) => (
            <Chip key={item.value} label={item.value === 'custom' && openCustomReminder ? reminderLabel : item.label} selected={item.value === reminderMode} onPress={() => void chooseReminder(item.value)} />
          ))}
        </Chips>
        {openCustomReminder ? (
          <View style={{ gap: 12 }}>
            <Field
              label={t('reminder.before')}
              value={customReminder.amount}
              onChangeText={(text) => setCustomReminder((value) => ({ ...value, amount: text.replace(/\D/g, '').slice(0, 5) }))}
              keyboardType="number-pad"
            />
            <Chips>
              {(['minutes', 'hours', 'days'] as const).map((unit) => (
                <Chip key={unit} label={t(`reminder.${unit}` as const)} selected={unit === customReminder.unit} onPress={() => setCustomReminder((value) => ({ ...value, unit }))} />
              ))}
            </Chips>
          </View>
        ) : null}
        {reminderMode !== 'none' && !time ? <Text style={{ fontSize: 12, color: c.muted }}>{t('reminder.note')}</Text> : null}
      </Section>

      <View style={{ gap: 8 }}>
        <ActionButton filled title={t(editing ? 'event.saveChanges' : 'event.save')} disabled={pending} onPress={save} />
        {editing ? (
          <Pressable accessibilityRole="button" disabled={pending} onPress={askDelete} style={{ height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card }}>
            <Text style={{ fontSize: 16, fontWeight: '500', color: c.accent }}>{t('event.delete')}</Text>
          </Pressable>
        ) : null}
      </View>
    </Screen>
  );
}

/** A named part of the form. */
function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={{ fontSize: 16, fontWeight: '500' }}>
        {title}
      </Text>
      {children}
    </View>
  );
}

/** Labels side by side, wrapping onto new lines. */
function Chips({ children }: PropsWithChildren) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>{children}</View>;
}

/** One choice as a label; `inCard` when it lies on a card and needs a tint of its own. */
function Chip({ label, selected, onPress, icon, inCard }: { label: string; selected: boolean; onPress: () => void; icon?: ReactNode; inCard?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: selected ? c.highlight : inCard ? c.fill : c.card }}>
      {icon}
      <Text style={{ fontSize: 14, fontWeight: '500', color: selected ? c.onHighlight : c.ink }}>{label}</Text>
    </Pressable>
  );
}

function Divider() {
  const c = useColors();
  return <View style={{ height: 1, backgroundColor: c.fill }} />;
}

/** A small round button with a drawn sign; `filled` when it lies on a card. */
function RoundButton({ label, path, onPress, filled }: { label: string; path: string; onPress: () => void; filled?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: filled ? c.fill : c.card }}>
      <Svg width={16} height={16} viewBox="0 0 16 16" fill="none" stroke={c.ink} strokeWidth={2} strokeLinecap="round">
        <Path d={path} />
      </Svg>
    </Pressable>
  );
}
