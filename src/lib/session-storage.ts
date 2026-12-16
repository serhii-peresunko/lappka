import 'expo-sqlite/localStorage/install';

import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Where Supabase keeps the sign-in: the phone's keychain (Android: Keystore), which is encrypted.
 * A session is longer than the 2048 bytes some iOS versions accept for one value, so it is stored in pieces:
 * `<key>.n` holds their number and `<key>.0`, `<key>.1`, … the text.
 */
const PIECE = 1000; // characters; at most 2 bytes each for what a session holds
// Readable after the first unlock, so the token can be refreshed when the app is woken with the screen locked.
const OPTIONS = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };

const count = async (key: string) => Number(await SecureStore.getItemAsync(`${key}.n`, OPTIONS)) || 0;

async function removePieces(key: string, from: number, to: number) {
  for (let i = from; i < to; i++) await SecureStore.deleteItemAsync(`${key}.${i}`, OPTIONS);
}

async function setItem(key: string, value: string) {
  const before = await count(key);
  const pieces = Math.ceil(value.length / PIECE);
  for (let i = 0; i < pieces; i++) await SecureStore.setItemAsync(`${key}.${i}`, value.slice(i * PIECE, (i + 1) * PIECE), OPTIONS);
  await SecureStore.setItemAsync(`${key}.n`, String(pieces), OPTIONS);
  await removePieces(key, pieces, before);
}

async function getItem(key: string) {
  const pieces = await count(key);
  if (!pieces) {
    // A sign-in saved by an earlier version lies in the unencrypted storage: move it over once.
    const old = localStorage.getItem(key);
    if (old !== null) {
      await setItem(key, old);
      localStorage.removeItem(key);
    }
    return old;
  }
  const parts: string[] = [];
  for (let i = 0; i < pieces; i++) {
    const part = await SecureStore.getItemAsync(`${key}.${i}`, OPTIONS);
    if (part === null) return null;
    parts.push(part);
  }
  return parts.join('');
}

async function removeItem(key: string) {
  const pieces = await count(key);
  await SecureStore.deleteItemAsync(`${key}.n`, OPTIONS);
  await removePieces(key, 0, pieces);
  localStorage.removeItem(key);
}

// There is no keychain on the web.
export const sessionStorage = Platform.OS === 'web' ? localStorage : { getItem, setItem, removeItem };
