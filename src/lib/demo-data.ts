import { toIso } from '@/lib/dates';
import type { EventKind, Pet, PetEvent } from '@/providers/session';

/** Fills a new local account (UI-only mode) with two dogs and events of every kind. Set to false for an empty start. */
export const DEMO_DATA = true;

const PET_ID = 'demo-chelsea';
const SECOND_ID = 'demo-rex';

export const demoPets = (): Pet[] => [
  { id: PET_ID, type: 'dog', name: 'Челсі', sex: 'female', birthDate: null, approxAgeMonths: 28, breed: 'Cocker Spaniel', bio: '', instagram: null, country: 'UA', photo: null, chipped: false, verified: false },
  { id: SECOND_ID, type: 'dog', name: 'Рекс', sex: 'male', birthDate: null, approxAgeMonths: 14, breed: 'French Bulldog', bio: '', instagram: null, country: 'UA', photo: null, chipped: false, verified: false },
];

/** Events of every kind from today on, so that they stay upcoming. */
export const demoEvents = (): PetEvent[] => {
  const rows: [EventKind, number, string | null, string][] = [
    // Several on one day (today), to see how a busy day looks.
    ['medication', 0, '09:00', 'Вітаміни'],
    ['vet', 0, '11:00', 'Консультація'],
    ['grooming', 0, '14:30', 'Купання'],
    ['training', 0, '19:00', 'Вечірнє тренування'],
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
    ['other', 0, '08:00', 'Ранкова прогулянка в парку'],
    ['training', 0, '18:00', 'Команда «поруч»'],
    ['grooming', 1, '12:00', 'Почистити вуха'],
    ['vet', 3, '16:00', 'Аналізи'],
    ['medication', 0, '13:00', 'Омега-3'],
    ['other', 0, '21:00', 'Прогулянка перед сном'],
    ['grooming', 1, '15:00', 'Підстригти кігті'],
    ['vaccine', 2, '12:30', 'Щеплення від лептоспірозу'],
    ['training', 5, '17:30', 'Заняття з кінологом'],
  ];
  const secondRows: typeof rows = [
    ['vaccine', 0, '10:00', 'Друге щеплення'],
    ['training', 1, '17:00', 'Курс слухняності'],
    ['grooming', 5, '13:00', 'Догляд за складками'],
    ['vet', 12, '09:30', 'Зважування та огляд'],
    ['medication', 0, '09:30', 'Вітаміни'],
    ['other', 0, '20:00', 'Вечірня прогулянка'],
    ['medication', 2, '09:30', 'Краплі від кліщів'],
    ['other', 3, '11:00', 'Новий нашийник'],
    ['vet', 0, '15:30', 'Огляд вух'],
    ['grooming', 0, '17:00', 'Купання'],
    ['training', 1, '09:00', 'Команда «сидіти»'],
    ['other', 4, null, 'Купити іграшку'],
  ];
  const toEvents = (list: typeof rows, petId: string, prefix: string) =>
    list.map(([kind, inDays, time, description], index) => {
      const date = new Date();
      date.setDate(date.getDate() + inDays);
      return { id: `${prefix}-${index}`, petId, kind, date: toIso(date), time, description };
    });
  return [...toEvents(rows, PET_ID, 'demo-event'), ...toEvents(secondRows, SECOND_ID, 'demo-rex-event')];
};
