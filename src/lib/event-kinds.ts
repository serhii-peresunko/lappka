import { Colors, SOFT_FILL } from '@/constants/theme';
import type { StringKey } from '@/i18n/en';
import type { EventKind } from '@/providers/session';

export const EVENT_KIND_ORDER: EventKind[] = ['vet', 'vaccine', 'grooming', 'medication', 'other'];


/** The icon's colour: the app's brown ink. */
export const KIND_COLORS: Record<EventKind, string> = {
  vet: Colors.light.text,
  vaccine: Colors.light.text,
  grooming: Colors.light.text,
  medication: Colors.light.text,
  other: Colors.light.text,
};

/** The fill behind each kind: the same for all, so the icons tell the kinds apart. */
export const KIND_SOFT: Record<EventKind, string> = {
  vet: SOFT_FILL,
  vaccine: SOFT_FILL,
  grooming: SOFT_FILL,
  medication: SOFT_FILL,
  other: SOFT_FILL,
};

/** Event cards only: very, very pale versions of the reference pastels. Opaque, so a card can cast a shadow. */
export const KIND_CARD: Record<EventKind, string> = {
  vet: '#ECF3FA',
  vaccine: '#EEF7E4',
  grooming: '#F6EEF7',
  medication: '#FFF5D6',
  other: '#FDEFE6',
};

/** The calendar's day dots: the same pastels, strong enough to be seen as a dot. */
export const KIND_DOT: Record<EventKind, string> = {
  vet: '#8DB4DE',
  vaccine: '#9CCB78',
  grooming: '#C79BCB',
  medication: '#EDC04F',
  other: '#EDA67E',
};

/** SF Symbol (iOS) and Material (Android / web) icon names for each kind. */
export const KIND_ICONS: Record<EventKind, { ios: string; material: string }> = {
  vet: { ios: 'stethoscope', material: 'stethoscope' },
  vaccine: { ios: 'syringe.fill', material: 'vaccines' },
  grooming: { ios: 'scissors', material: 'content_cut' },
  medication: { ios: 'pills.fill', material: 'medication' },
  other: { ios: 'star.fill', material: 'star' },
};

/** Dictionary key for a kind's name. */
export const kindKey = (kind: EventKind) => `kind.${kind}` as StringKey;
