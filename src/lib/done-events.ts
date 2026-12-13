import 'expo-sqlite/localStorage/install';

import { useSyncExternalStore } from 'react';

import type { PetEvent } from '@/providers/session';

// Which events the owner has ticked off. Kept on this device only; a repeating event is ticked day by day.
const KEY = 'lappka.done-events';

function load(): ReadonlySet<string> {
  try {
    return new Set<string>(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
  } catch {
    return new Set<string>();
  }
}

let done = load();
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** One occurrence: the stored event and the day it falls on (so moving it to another day unticks it). */
export const doneKey = (event: PetEvent) => `${event.id.split('@')[0]}@${event.date}`;

export function toggleDone(event: PetEvent) {
  const next = new Set(done);
  const key = doneKey(event);
  if (!next.delete(key)) next.add(key);
  done = next;
  localStorage.setItem(KEY, JSON.stringify([...next]));
  listeners.forEach((listener) => listener());
}

export const useDoneEvents = () => useSyncExternalStore(subscribe, () => done);
