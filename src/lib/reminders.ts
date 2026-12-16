import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { toIso } from '@/lib/dates';
import { doneKey } from '@/lib/done-events';
import { kindKey } from '@/lib/event-kinds';
import { expandEvents, lastVaccination, upcomingEvents } from '@/lib/repeat';
import { yearLater } from '@/lib/vaccination';
import type { TFunction } from '@/i18n';
import type { Pet, PetEvent } from '@/providers/session';

/** iOS keeps at most 64 scheduled notifications, so only the soonest ones are planned and the rest wait. */
const MAX_SCHEDULED = 50;
const HORIZON_DAYS = 120;
/** An all-day event has no time of its own; its reminder counts back from this hour. */
const ALL_DAY_HOUR = 9;
const CHANNEL = 'reminders';
/** The app's own vaccination reminder comes this many days before the yearly date. */
const VACCINE_NOTICE_DAYS = 7;

// A reminder that comes while the app is open still shows as a banner.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/** Asks for permission to notify, once. Returns whether reminders can be shown. */
export async function ensureReminderPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Reminders',
      importance: AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** When the reminder for the occurrence of `event` on its `date` goes off. */
function fireDate(event: PetEvent) {
  const start = new Date(`${event.date}T${event.time ?? `${String(ALL_DAY_HOUR).padStart(2, '0')}:00`}:00`);
  return new Date(start.getTime() - (event.reminder ?? 0) * 60_000);
}

// Syncs run one after another, so two quick edits never plan the same reminders twice.
let queue: Promise<void> = Promise.resolve();

/** Replaces every planned reminder with the ones the events ask for (the soonest few, repeats included). */
export function syncReminders(events: PetEvent[], done: ReadonlySet<string>, pets: Pet[], t: TFunction, locale: string) {
  queue = queue.then(() => run(events, done, pets, t, locale)).catch(() => undefined);
  return queue;
}

/** Forgets every planned reminder, so none with a pet's name shows once its owner has signed out. */
export function cancelReminders() {
  // In the same queue, so a sync still running cannot plan them again afterwards.
  queue = queue.then(() => Notifications.cancelAllScheduledNotificationsAsync()).catch(() => undefined);
  return queue;
}

async function run(events: PetEvent[], done: ReadonlySet<string>, pets: Pet[], t: TFunction, locale: string) {
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  await Notifications.cancelAllScheduledNotificationsAsync();

  // Each pet has its own yearly vaccination.
  for (const pet of pets) {
    await planVaccineReminder(events.filter((event) => event.petId === pet.id), pet.name, t, locale);
  }

  const wanted = events.filter((event) => event.reminder != null);
  if (!wanted.length) return;

  const today = toIso(new Date());
  const end = new Date();
  end.setDate(end.getDate() + HORIZON_DAYS);
  // The reminder can fall a day or more before the event, so look a little past today on both sides.
  const upcoming = expandEvents(wanted, today, toIso(end))
    .filter((event) => !done.has(doneKey(event)))
    .map((event) => ({ event, at: fireDate(event) }))
    .filter(({ at }) => at.getTime() > Date.now())
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_SCHEDULED);

  for (const { event, at } of upcoming) {
    const petName = pets.find((pet) => pet.id === event.petId)?.name;
    const day = new Date(`${event.date}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'long' });
    const when = event.time ? t('reminder.bodyAt', { date: day, time: event.time }) : t('reminder.bodyAllDay', { date: day });
    await Notifications.scheduleNotificationAsync({
      content: {
        title: petName ? `${t(kindKey(event.kind))} · ${petName}` : t(kindKey(event.kind)),
        body: event.description ? `${when}\n${event.description}` : when,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    });
  }
}

/**
 * The app's own reminder, not an event: a year after the last vaccination, a notice goes out a week ahead. It is
 * skipped when a vaccination is already planned (that one has its own reminder) or when the notice time has passed.
 */
async function planVaccineReminder(events: PetEvent[], petName: string, t: TFunction, locale: string) {
  const last = lastVaccination(events);
  if (!last) return;
  if (upcomingEvents(events).some((event) => event.kind === 'vaccine')) return;
  const due = yearLater(last.date);
  const at = new Date(`${due}T${String(ALL_DAY_HOUR).padStart(2, '0')}:00:00`);
  at.setDate(at.getDate() - VACCINE_NOTICE_DAYS);
  if (at.getTime() <= Date.now()) return;
  const day = new Date(`${due}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'long' });
  await Notifications.scheduleNotificationAsync({
    content: {
      title: petName ? `${t(kindKey('vaccine'))} · ${petName}` : t(kindKey('vaccine')),
      subtitle: t('reminder.autoBy'),
      body: t('reminder.vaccineWeek', { date: day }),
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
  });
}
