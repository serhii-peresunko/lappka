import { toIso } from '@/lib/dates';
import type { EventKind, Pet, PetEvent } from '@/providers/session';

/** Fills a new local account (UI-only mode) with one pet and events of every kind. Set to false for an empty start. */
export const DEMO_DATA = true;

const PET_ID = 'demo-chelsea';

export const demoPets = (): Pet[] => [
  { id: PET_ID, type: 'dog', name: 'Челсі', sex: 'female', birthDate: null, approxAgeMonths: 28, breed: 'Cocker Spaniel', bio: '', instagram: null, country: 'UA', photo: null, chipped: false, verified: false },
];

/** Two events of each kind, on the days after today so that they stay upcoming. */
export const demoEvents = (): PetEvent[] => {
  const rows: [EventKind, number, string | null, string][] = [
    ['vet', 1, '10:30', 'Плановий огляд'],
    ['vet', 21, '15:00', 'Аналізи крові'],
    ['medication', 2, '09:00', 'Краплі від бліх'],
    ['medication', 14, '20:00', 'Таблетка від глистів'],
    ['grooming', 4, '12:00', 'Стрижка та купання'],
    ['grooming', 32, '11:00', 'Чистка вух і кігтів'],
    ['training', 3, '18:30', 'Команди «поруч» і «чекай»'],
    ['training', 10, '18:30', 'Групове заняття'],
    ['other', 6, null, 'Купити корм'],
    ['other', 45, null, 'Нова шлейка'],
    ['vaccine', 8, '11:30', 'Комплексне щеплення'],
    ['vaccine', 60, null, 'Щеплення від сказу'],
  ];
  return rows.map(([kind, inDays, time, description], index) => {
    const date = new Date();
    date.setDate(date.getDate() + inDays);
    return { id: `demo-event-${index}`, petId: PET_ID, kind, date: toIso(date), time, description };
  });
};
