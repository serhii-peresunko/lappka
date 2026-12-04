import { StyleSheet, View } from 'react-native';

import type { PetType } from '@/providers/session';

import { BreedArt } from './breed-art';

/** The pale sand disc the portraits sit on, so white and black coats both read. */
const BACKDROP = '#FFF1DA';

type BreedIconProps = {
  type: PetType;
  /** Breed name; unknown names get the mixed-breed portrait. */
  breed: string;
  size?: number;
};

/** A small round portrait of a breed. */
export function BreedIcon({ type, breed, size = 40 }: BreedIconProps) {
  return (
    <View style={[styles.disc, { width: size, height: size, borderRadius: size / 2 }]}>
      <BreedArt type={type} breed={breed} size={size * 0.96} />
    </View>
  );
}

const styles = StyleSheet.create({
  disc: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
    backgroundColor: BACKDROP,
  },
});
