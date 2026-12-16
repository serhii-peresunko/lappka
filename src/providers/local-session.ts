import { DEMO_DATA, demoEvents, demoPets } from '@/lib/demo-data';
import { MAX_PETS } from '@/lib/pets';
import { cancelReminders } from '@/lib/reminders';
import { lastVaccinationEvent } from '@/lib/vaccination';
import { useMemo, useState } from 'react';

import type { Pet, PetEvent, Session, SessionContextValue } from '@/providers/session';

/** The session without a server: signing in or up starts a new, empty account, kept in memory only. */
export function useLocalSession(): SessionContextValue {
  const [session, setSession] = useState<Session | null>(null);
  const [events, setEvents] = useState<PetEvent[]>([]);

  // The setters never change, so these are made once.
  const actions = useMemo(() => {
    const patch = (change: Partial<Session>) => setSession((current) => (current ? { ...current, ...change } : current));
    const changePets = (change: (pets: Pet[]) => Pet[]) =>
      setSession((current) => (current ? { ...current, pets: change(current.pets) } : current));
    let made = 0;
    const newId = () => `local-${Date.now()}-${made++}`;
    const start = (method: Session['method'], email?: string) => {
      setEvents(DEMO_DATA ? demoEvents() : []);
      setSession({ method, email: email || 'demo@lappka.test', ownerName: '', pets: DEMO_DATA ? demoPets() : [] });
    };
    return {
      signIn: async (method: Session['method'], email?: string) => start(method, email),
      signUp: async (method: Session['method'], email?: string) => {
        start(method, email);
        return 'signed-in' as const;
      },
      signOut: async () => {
        void cancelReminders();
        setSession(null);
        setEvents([]);
      },
      // Nothing is stored in this mode, so deleting is forgetting.
      deleteAccount: async () => {
        void cancelReminders();
        setSession(null);
        setEvents([]);
      },
      reload: () => {},
      saveOwnerName: async (ownerName: string) => patch({ ownerName }),
      savePet: async (pet: Omit<Pet, 'id'>, lastVaccination?: string | null) => {
        const petId = newId();
        changePets((pets) => (pets.length < MAX_PETS ? [...pets, { ...pet, id: petId }] : pets));
        if (lastVaccination) setEvents((all) => [...all, { ...lastVaccinationEvent(petId, lastVaccination), id: newId() }]);
      },
      setPetPhoto: async (petId: string, photo: string | null) =>
        changePets((pets) => pets.map((pet) => (pet.id === petId ? { ...pet, photo } : pet))),
      removePet: async (petId: string) => {
        setEvents((all) => all.filter((item) => item.petId !== petId));
        changePets((pets) => pets.filter((pet) => pet.id !== petId));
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
    () => ({ status: 'ready' as const, session, events, ...actions }),
    [session, events, actions]
  );
}
