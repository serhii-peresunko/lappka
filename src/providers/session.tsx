import type { User } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import { lastVaccinationEvent } from '@/lib/vaccination';
import * as api from '@/lib/api';
import { MAX_PETS } from '@/lib/pets';
import { logAction, logError } from '@/lib/log';
import { cancelReminders } from '@/lib/reminders';
import { signInWithEmail, signInWithProvider, signUpWithEmail, type AuthMethod } from '@/lib/auth';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { UI_ONLY } from '@/lib/ui-only';
import { useLocalSession } from '@/providers/local-session';

export type { AuthMethod };

export type PetType = 'dog' | 'cat';

export type PetSex = 'male' | 'female';

export type Pet = {
  id: string;
  /** Dogs and cats for now; more pet types are planned. */
  type: PetType;
  name: string;
  sex: PetSex;
  /** ISO date (YYYY-MM-DD) when the owner knows it, otherwise null. */
  birthDate: string | null;
  /** Approximate age in months when the birth date is unknown, otherwise null. */
  approxAgeMonths: number | null;
  breed: string;
  bio: string;
  /** Instagram handle without the @, or null. */
  instagram: string | null;
  /** ISO 3166-1 alpha-2 code of the pet's home country, e.g. "UA". Missing means Ukraine. */
  country?: string;
  /** Local uri of the pet's photo (already cropped by the owner), or null. */
  photo: string | null;
  /** Has a microchip implanted. */
  chipped: boolean;
  /** Identity confirmed (e.g. by a vet). A mock flag until there is a backend to set it. */
  verified: boolean;
  /** Someone else created the pet and shared it with this user, who can disconnect it but not delete it. */
  shared?: boolean;
};

export type EventKind = 'vet' | 'vaccine' | 'grooming' | 'medication' | 'training' | 'other';

/** How often an event comes back: every `every` days / weeks / months / years. */
export type Repeat = { every: number; unit: 'day' | 'week' | 'month' | 'year' };

export type PetEvent = {
  id: string;
  /** Which pet the event is for. */
  petId: string;
  /** Optional note about the event; may be empty. */
  description: string;
  kind: EventKind;
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  /** HH:MM the event ends at, on the same day; null or missing when it has no end. Only with a `time`. */
  endTime?: string | null;
  /** HH:MM, or null for an all-day event. */
  time: string | null;
  /** Repeats after the first date; null or missing for a one-off event. */
  repeat?: Repeat | null;
  /** Minutes before the event to remind the owner; null or missing for no reminder. */
  reminder?: number | null;
  /** Added by the app itself (not by the owner), e.g. the yearly vaccination reminder. */
};

export type Session = {
  method: AuthMethod;
  email: string;
  ownerName: string;
  /** In the order they were added; at most MAX_PETS. */
  pets: Pet[];
};

/** loading: restoring the saved sign-in or fetching the account. error: signed in, but the account could not be read. */
export type SessionStatus = 'loading' | 'ready' | 'error';

export type SessionContextValue = {
  status: SessionStatus;
  session: Session | null;
  /** Signs in to an existing account. Throws AuthFailure. */
  signIn: (method: AuthMethod, email?: string, password?: string) => Promise<void>;
  /** Creates an account. 'confirm' means the user has to confirm their email first. Throws AuthFailure. */
  signUp: (method: AuthMethod, email?: string, password?: string) => Promise<'signed-in' | 'confirm'>;
  signOut: () => Promise<void>;
  /** Deletes the account with its pets, events and photos, then signs out. Cannot be undone. */
  deleteAccount: () => Promise<void>;
  /** Fetches the account again after a failure. */
  reload: () => void;
  // Everything below is saved on the server first; the app changes only when that worked, and throws if not.
  saveOwnerName: (name: string) => Promise<void>;
  /** Adds a pet. With the date of its last vaccination, the next one is planned for a year later by the app. */
  savePet: (pet: Omit<Pet, 'id'>, lastVaccination?: string | null) => Promise<void>;
  setPetPhoto: (petId: string, uri: string | null) => Promise<void>;
  /** Deletes a pet and its events. A shared pet is only disconnected: it stays with its owner. */
  removePet: (petId: string) => Promise<void>;
  events: PetEvent[];
  addEvent: (event: Omit<PetEvent, 'id'>) => Promise<void>;
  /** Changes an event. A repeating event is changed as a whole (all its repeats). */
  updateEvent: (id: string, event: Omit<PetEvent, 'id'>) => Promise<void>;
  /** Deletes an event (and, if it repeats, all its repeats). */
  removeEvent: (id: string) => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

type Account = {
  /** Whose data this is; compared with the signed-in user so one account never shows another's data. */
  userId: string;
  ownerName: string;
  pets: api.StoredPet[];
  events: PetEvent[];
};

const methodOf = (user: User): AuthMethod => {
  const provider = user.app_metadata?.provider;
  return provider === 'google' || provider === 'apple' ? provider : 'email';
};

function ServerSessionProvider({ children }: PropsWithChildren) {
  // undefined: the saved sign-in is not read yet. null: signed out.
  const [user, setUser] = useState<User | null | undefined>(isSupabaseConfigured ? undefined : null);
  const [account, setAccount] = useState<Account | null>(null);
  const [failedFor, setFailedFor] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    // Only state is set here: calling Supabase from inside this callback can deadlock it.
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setUser(next?.user ?? null);
      if (event === 'SIGNED_OUT') {
        void cancelReminders();
        setAccount(null);
        setFailedFor(null);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    let stale = false;
    api.loadAccount(userId).then(
      (loaded) => {
        if (!stale) setAccount({ userId, ...loaded });
      },
      (error: unknown) => {
        console.warn('Could not load the account', error);
        logError('load_account', error);
        if (!stale) setFailedFor(userId);
      }
    );
    return () => {
      stale = true;
    };
  }, [userId, attempt]);

  const mine = account && account.userId === userId ? account : null;
  const status: SessionStatus = user === undefined ? 'loading' : !user || mine ? 'ready' : failedFor === user.id ? 'error' : 'loading';

  const session = useMemo<Session | null>(
    () => (user && mine ? { method: methodOf(user), email: user.email ?? '', ownerName: mine.ownerName, pets: mine.pets } : null),
    [user, mine]
  );
  const events = useMemo(() => mine?.events ?? [], [mine]);

  const signIn = useCallback(async (method: AuthMethod, email?: string, password?: string) => {
    if (method === 'email') await signInWithEmail(email ?? '', password ?? '');
    else await signInWithProvider(method);
  }, []);

  const signUp = useCallback(async (method: AuthMethod, email?: string, password?: string) => {
    if (method === 'email') return signUpWithEmail(email ?? '', password ?? '');
    await signInWithProvider(method);
    return 'signed-in' as const;
  }, []);

  const signOut = useCallback(async () => {
    // "local" still signs this phone out when the server cannot be reached.
    await supabase.auth.signOut({ scope: 'local' });
  }, []);

  const deleteAccount = useCallback(async () => {
    if (!userId) throw new Error('Not signed in');
    await api.deleteAccount(userId);
    await supabase.auth.signOut({ scope: 'local' });
  }, [userId]);

  const reload = useCallback(() => {
    setFailedFor(null);
    setAttempt((n) => n + 1);
  }, []);

  /** Applies a change to the account it was made for (not to another one signed in meanwhile). */
  const patch = useCallback((id: string, change: (current: Account) => Partial<Account>) => {
    setAccount((current) => (current && current.userId === id ? { ...current, ...change(current) } : current));
  }, []);

  const requireAccount = useCallback(() => {
    if (!mine) throw new Error('Not signed in');
    return mine;
  }, [mine]);

  const saveOwnerName = useCallback(
    async (name: string) => {
      const { userId: id } = requireAccount();
      await api.saveProfile(id, name);
      patch(id, () => ({ ownerName: name }));
    },
    [requireAccount, patch]
  );

  const savePet = useCallback(
    async (pet: Omit<Pet, 'id'>, lastVaccination?: string | null) => {
      const { userId: id, pets } = requireAccount();
      if (pets.length >= MAX_PETS) throw new Error('Pet limit reached');
      const saved = await api.createPet(id, pet);
      patch(id, (current) => ({ pets: [...current.pets, saved] }));
      if (!lastVaccination) return;
      // The pet is saved; a failure here only means the vaccination is missing from the calendar, and it can be added by hand.
      try {
        const added: PetEvent[] = [];
        added.push(await api.createEvent(lastVaccinationEvent(saved.id, lastVaccination)));
        patch(id, (current) => ({ events: [...current.events, ...added] }));
      } catch (error) {
        console.warn('Could not add the vaccination', error);
        logError('add_vaccination', error);
      }
    },
    [requireAccount, patch]
  );

  const setPetPhoto = useCallback(
    async (petId: string, uri: string | null) => {
      const { userId: id, pets } = requireAccount();
      const pet = pets.find((item) => item.id === petId);
      if (!pet) return;
      const saved = await api.replacePetPhoto(id, pet, uri);
      patch(id, (current) => ({ pets: current.pets.map((item) => (item.id === petId ? saved : item)) }));
    },
    [requireAccount, patch]
  );

  const removePet = useCallback(
    async (petId: string) => {
      const { userId: id, pets } = requireAccount();
      const pet = pets.find((item) => item.id === petId);
      if (!pet) return;
      // Nothing is shared on the server yet; a shared pet must never go down the delete path.
      if (pet.shared) throw new Error('Disconnecting a shared pet is not available yet');
      await api.deletePet(pet);
      patch(id, (current) => ({
        pets: current.pets.filter((item) => item.id !== petId),
        events: current.events.filter((item) => item.petId !== petId),
      }));
    },
    [requireAccount, patch]
  );

  const addEvent = useCallback(
    async (event: Omit<PetEvent, 'id'>) => {
      const { userId: id } = requireAccount();
      const saved = await api.createEvent(event);
      patch(id, (current) => ({ events: [...current.events, saved] }));
    },
    [requireAccount, patch]
  );

  const updateEvent = useCallback(
    async (eventId: string, event: Omit<PetEvent, 'id'>) => {
      const { userId: id } = requireAccount();
      const saved = await api.changeEvent(eventId, event);
      patch(id, (current) => ({ events: current.events.map((item) => (item.id === eventId ? saved : item)) }));
    },
    [requireAccount, patch]
  );

  const removeEvent = useCallback(
    async (eventId: string) => {
      const { userId: id } = requireAccount();
      await api.deleteEvent(eventId);
      patch(id, (current) => ({ events: current.events.filter((item) => item.id !== eventId) }));
    },
    [requireAccount, patch]
  );

  const value = useMemo(
    () => ({ status, session, signIn, signUp, signOut, deleteAccount, reload, saveOwnerName, savePet, setPetPhoto, removePet, events, addEvent, updateEvent, removeEvent }),
    [status, session, signIn, signUp, signOut, deleteAccount, reload, saveOwnerName, savePet, setPetPhoto, removePet, events, addEvent, updateEvent, removeEvent]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

function LocalSessionProvider({ children }: PropsWithChildren) {
  return <SessionContext.Provider value={useLocalSession()}>{children}</SessionContext.Provider>;
}

/** Logs how an action went, under its name. The arguments stay out: they hold personal data. */
function logged<A extends unknown[], R>(name: string, action: (...args: A) => Promise<R>) {
  return async (...args: A) => {
    try {
      const result = await action(...args);
      logAction(name);
      return result;
    } catch (error) {
      logError(name, error);
      throw error;
    }
  };
}

/** The session as the screens see it: every action of the one underneath is logged. */
function LoggedSession({ children }: PropsWithChildren) {
  const inner = useSession();
  const value = useMemo<SessionContextValue>(
    () => ({
      ...inner,
      signIn: logged('sign_in', inner.signIn),
      signUp: logged('sign_up', inner.signUp),
      // Logged first: afterwards there is no signed-in user to log as.
      signOut: () => {
        logAction('sign_out');
        return inner.signOut();
      },
      deleteAccount: logged('delete_account', inner.deleteAccount),
      saveOwnerName: logged('save_name', inner.saveOwnerName),
      savePet: logged('add_pet', inner.savePet),
      setPetPhoto: logged('set_pet_photo', inner.setPetPhoto),
      removePet: logged('remove_pet', inner.removePet),
      addEvent: logged('add_event', inner.addEvent),
      updateEvent: logged('update_event', inner.updateEvent),
      removeEvent: logged('remove_event', inner.removeEvent),
    }),
    [inner]
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

const BaseSessionProvider = UI_ONLY ? LocalSessionProvider : ServerSessionProvider;

export function SessionProvider({ children }: PropsWithChildren) {
  return (
    <BaseSessionProvider>
      <LoggedSession>{children}</LoggedSession>
    </BaseSessionProvider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used inside <SessionProvider>');
  }
  return context;
}
