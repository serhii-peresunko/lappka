import type { StringKey } from '@/i18n/en';
import type { EventKind } from '@/providers/session';

/** The types an owner picks from. 'vaccine' is not one of them: it comes from the pet's vaccination buttons and form. */
export const EVENT_KIND_ORDER: EventKind[] = ['vet', 'medication', 'grooming', 'training', 'other'];

/** Dictionary key for a kind's name. */
export const kindKey = (kind: EventKind) => `kind.${kind}` as StringKey;
