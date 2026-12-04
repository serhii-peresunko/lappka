import { lastVaccinationEvent } from '@/lib/vaccination';
import { useMemo, useState } from 'react';

import { toIso } from '@/lib/dates';
import type { Pet, PetEvent, PetType, Session, SessionContextValue } from '@/providers/session';

/** A made-up owner with a pet and a few events, so "Sign in" shows the app's screens filled in. */
const DEMO_PET: Pet = {
  type: 'dog',
  name: 'Бублик',
  sex: 'male',
  birthDate: '2023-04-12',
  approxAgeMonths: null,
  breed: 'Cocker Spaniel',
  bio: '',
  instagram: null,
  photo: null,
  chipped: true,
  verified: false,
};

const inDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toIso(date);
};

const demoEvents = (): PetEvent[] => [
  { id: 'demo-1', kind: 'medication', description: 'Таблетка після вечері, разом з їжею', date: inDays(0), time: '20:00', repeat: { every: 1, unit: 'day' }, reminder: 60 },
  { id: 'demo-2', kind: 'grooming', description: 'Стрижка та купання. Взяти свій шампунь і нагадати про чутливу шкіру', date: inDays(0), time: null },
  { id: 'demo-3', kind: 'vaccine', description: '', date: inDays(6), time: '17:15', reminder: 10080 },
];

/** The session without a server: "Sign up" starts an empty account, "Sign in" opens the demo one. */
export function useLocalSession(): SessionContextValue {
  const [session, setSession] = useState<Session | null>(null);
  const [events, setEvents] = useState<PetEvent[]>([]);
  const [draftPetType, setDraftPetType] = useState<PetType | null>(null);

  // The setters never change, so these are made once.
  const actions = useMemo(() => {
    const patch = (change: Partial<Session>) => setSession((current) => (current ? { ...current, ...change } : current));
    let made = 0;
    const newId = () => `local-${Date.now()}-${made++}`;
    return {
      signIn: async (method: Session['method'], email?: string) => {
        setEvents(demoEvents());
        setSession({ method, email: email || 'demo@lappka.test', ownerName: 'Демо', pet: DEMO_PET });
      },
      signUp: async (method: Session['method'], email?: string) => {
        setEvents([]);
        setSession({ method, email: email || 'demo@lappka.test', ownerName: '', pet: null });
        return 'signed-in' as const;
      },
      signOut: async () => {
        setSession(null);
        setEvents([]);
        setDraftPetType(null);
      },
      reload: () => {},
      saveOwnerName: async (ownerName: string) => patch({ ownerName }),
      savePet: async (pet: Pet, lastVaccination?: string | null) => {
        patch({ pet });
        if (lastVaccination) setEvents((all) => [...all, { ...lastVaccinationEvent(lastVaccination), id: newId() }]);
      },
      setPetPhoto: async (photo: string | null) =>
        setSession((current) => (current?.pet ? { ...current, pet: { ...current.pet, photo } } : current)),
      removePet: async () => {
        setDraftPetType(null);
        setEvents([]);
        patch({ pet: null });
      },
      addEvent: async (event: Omit<PetEvent, 'id'>) => {
        const id = newId();
        setEvents((all) => [...all, { ...event, id }]);
      },
      updateEvent: async (id: string, event: Omit<PetEvent, 'id'>) =>
        setEvents((all) => all.map((item) => (item.id === id ? { ...event, id } : item))),
      removeEvent: async (id: string) => setEvents((all) => all.filter((item) => item.id !== id)),
    };
  }, []);

  return useMemo(
    () => ({ status: 'ready' as const, session, draftPetType, setDraftPetType, events, ...actions }),
    [session, draftPetType, events, actions]
  );
}
