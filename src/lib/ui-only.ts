/**
 * Design mode: the app is only its screens. Nothing is read from or written to the database; the account, the pet
 * and the events live in memory (see providers/local-session) and are gone after a reload.
 *
 * To bring the backend back, set this to `false`. A release build ignores it and always uses the backend.
 */
export const UI_ONLY = __DEV__ && true;
