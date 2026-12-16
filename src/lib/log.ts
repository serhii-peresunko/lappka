import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { UI_ONLY } from '@/lib/ui-only';

/**
 * Actions and errors, kept in the app_logs table. Only a signed-in user's rows are accepted.
 * Never pass personal data (emails, names, descriptions) as `name` or `detail`.
 * Logging is fire-and-forget: it never delays or breaks what it describes.
 */
function send(level: 'action' | 'error', name: string, detail?: string) {
  if (__DEV__) console.log(`[${level}] ${name}${detail ? ` ${detail}` : ''}`);
  if (UI_ONLY || !isSupabaseConfigured) return;
  void supabase
    .from('app_logs')
    .insert({
      level,
      name: name.slice(0, 80),
      detail: detail?.slice(0, 500) ?? null,
      platform: `${Platform.OS} ${Platform.Version}`,
      app_version: Constants.expoConfig?.version ?? null,
    })
    // The request is sent only once someone waits for it; a failure has nowhere to be reported.
    .then(undefined, () => undefined);
}

export const logAction = (name: string, detail?: string) => send('action', name, detail);

export function logError(name: string, error: unknown) {
  const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown };
  const text = [code, typeof message === 'string' ? message : String(error)].filter(Boolean).join(' ');
  // A server message can quote what was typed, so anything that looks like an email is blanked.
  send('error', name, text.replace(/\S+@\S+/g, '<email>'));
}

// Errors nobody caught: log them, then let React Native handle them as before.
// React Native's global error hook; absent on the web.
type Handler = (error: unknown, isFatal?: boolean) => void;
const hooks = (globalThis as { ErrorUtils?: { getGlobalHandler: () => Handler; setGlobalHandler: (handler: Handler) => void } }).ErrorUtils;
const previous = hooks?.getGlobalHandler();
hooks?.setGlobalHandler((error: unknown, isFatal?: boolean) => {
  logError(isFatal ? 'crash' : 'uncaught', error);
  previous?.(error, isFatal);
});
