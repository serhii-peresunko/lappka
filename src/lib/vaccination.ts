import { toIso } from '@/lib/dates';
import type { PetEvent } from '@/providers/session';

/** The same day a year on (29 February becomes 28 February). */
export function yearLater(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const last = new Date(y + 1, m, 0).getDate();
  return toIso(new Date(y + 1, m - 1, Math.min(d, last)));
}

/** The vaccination the owner named when adding the pet: an ordinary event in the calendar. */
export function lastVaccinationEvent(petId: string, date: string): Omit<PetEvent, 'id'> {
  return { petId, kind: 'vaccine', description: '', date, time: null, repeat: null, reminder: null };
}
