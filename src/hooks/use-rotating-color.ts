import 'expo-sqlite/localStorage/install';

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

import { KIND_CARD } from '@/lib/event-kinds';

// The very shades of the medication, vaccine and grooming cards (the icon circles on the first screen).
const COLORS: readonly string[] = [KIND_CARD.medication, KIND_CARD.vaccine, KIND_CARD.grooming];
const KEY = 'lappka.welcomeColor';

/** The next pastel in turn. The place is saved, so a restart does not repeat the last colour. */
function takeNext(): string {
  const last = Number(localStorage.getItem(KEY) ?? -1);
  const next = (Number.isInteger(last) ? last + 1 : 0) % COLORS.length;
  localStorage.setItem(KEY, String(next));
  return COLORS[next];
}

/** A pastel, a new one each time the screen is entered or the app returns to the front. */
export function useRotatingColor() {
  const [color, setColor] = useState(COLORS[0]);
  useFocusEffect(
    useCallback(() => {
      setColor(takeNext());
      let away = false;
      const watch = AppState.addEventListener('change', (state) => {
        // Only a real trip to the background counts; Control Center and alerts merely make the app inactive.
        if (state === 'background') away = true;
        else if (state === 'active' && away) {
          away = false;
          setColor(takeNext());
        }
      });
      return () => watch.remove();
    }, [])
  );
  return color;
}
