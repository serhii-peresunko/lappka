import { StyleSheet, View } from 'react-native';

import { BreedArt } from '@/components/ui/breed-art';
import { useTheme } from '@/hooks/use-theme';

const PETS = [
  { type: 'dog', breed: 'Corgi (Pembroke)', size: 86, tilt: '-8deg' },
  { type: 'dog', breed: 'Golden Retriever', size: 116, tilt: '0deg' },
  { type: 'cat', breed: 'British Shorthair', size: 86, tilt: '8deg' },
] as const;

/** Three friends in round frames: fills the empty top of the sign-in screen. */
export function PetTrio() {
  const theme = useTheme();
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.row}>
      {PETS.map((pet, index) => (
        <View
          key={pet.breed}
          style={[
            styles.circle,
            {
              width: pet.size,
              height: pet.size,
              borderRadius: pet.size / 2,
              backgroundColor: theme.hero,
              borderColor: theme.background,
              transform: [{ rotate: pet.tilt }],
              // The middle one stands in front of its neighbours.
              zIndex: index === 1 ? 1 : 0,
              marginHorizontal: -7,
            },
          ]}>
          <BreedArt type={pet.type} breed={pet.breed} size={pet.size * 0.94} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  circle: { alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden', borderWidth: 3 },
});
