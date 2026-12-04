import { memo } from 'react';
import { SvgXml } from 'react-native-svg';

import { BREED_ART } from '@/data/breed-art';
import { MIXED_BREED } from '@/data/breeds';
import type { PetType } from '@/providers/session';

const find = (type: PetType, breed: string) => {
  const wanted = breed.trim().toLowerCase();
  const name = Object.keys(BREED_ART[type]).find((key) => key.toLowerCase() === wanted);
  return BREED_ART[type][name ?? MIXED_BREED];
};

/** The breed's own colour portrait; a typed-in breed gets the mixed-breed one. */
export const BreedArt = memo(function BreedArt({ type, breed, size }: { type: PetType; breed: string; size: number }) {
  return <SvgXml xml={find(type, breed)} width={size} height={size} />;
});
