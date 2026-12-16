import { useState } from 'react';
import { Image, Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { PetIcon } from '@/components/pet-icons';
import { Text } from '@/components/text';
import { breedName } from '@/data/breeds';
import { useI18n } from '@/i18n';
import type { Pet } from '@/providers/session';

const AVATAR = 100;
// The avatar's width; its height stretches from above the card down to 16pt above the name.
const RADIUS = 12;
// How much of the avatar sticks out above the card.
const OVERHANG = 30;
const PLATE = 240;
/** The height of a card with its overhang; the home sections keep it whether they have content or not. */
export const SECTION_HEIGHT = OVERHANG + PLATE;

// Two of the four grid columns: half of the content width (the screen minus its 20pt sides) less half a 12pt gutter.
const useCardWidth = () => (useWindowDimensions().width - 40 - 12) / 2;

type Props = { pet: Pet; onPress: () => void; onMenu: () => void; onAddPhoto: () => void };

/** A pet on the home tab: the avatar sticks out of a white card with the name, the breed and the three-dot menu. */
export function PetCard({ pet, onPress, onMenu, onAddPhoto }: Props) {
  const { t, lang } = useI18n();
  const [height, setHeight] = useState(AVATAR);
  const width = useCardWidth();

  return (
    <View style={{ width, paddingTop: OVERHANG }}>
      <View style={{ minHeight: PLATE, borderRadius: RADIUS, backgroundColor: '#FFFFFF', padding: 16, paddingTop: 0 }}>
        {/* Without a photo a tap on the gray dashed block adds one. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={pet.photo ? pet.name : t('pet.addPhoto')}
          onPress={pet.photo ? onPress : onAddPhoto}
          onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
          style={{ flex: 1, minHeight: AVATAR, width: AVATAR, alignSelf: 'center', marginTop: -OVERHANG, marginBottom: 16 }}>
          {pet.photo ? (
            <Image source={{ uri: pet.photo }} style={{ width: AVATAR, height, borderRadius: RADIUS }} />
          ) : (
            <View style={{ width: AVATAR, height, alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={AVATAR} height={height} style={{ position: 'absolute' }}>
                <Rect x={1} y={1} width={AVATAR - 2} height={Math.max(height - 2, 0)} rx={RADIUS} fill="#E5E5E5" stroke="#9A9A9A" strokeWidth={1.5} strokeDasharray="10 5" />
              </Svg>
              <PetIcon type={pet.type} color="#6B6B6B" size={44} />
            </View>
          )}
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onPress} style={{ alignItems: 'center' }}>
          <Text numberOfLines={1} style={{ fontSize: 24, fontWeight: '500', color: '#000000' }}>
            {pet.name}
          </Text>
          {/* One block with the name; a breed of two words breaks after the first. */}
          {pet.breed ? (
            <Text numberOfLines={2} style={{ lineHeight: 15, textAlign: 'center', fontSize: 12, fontWeight: '500', color: '#000000', opacity: 0.5 }}>
              {breedName(pet.breed, lang).replace(' ', '\n')}
            </Text>
          ) : null}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('petMenu.settings')}
          onPress={onMenu}
          hitSlop={20}
          style={{ alignSelf: 'center', flexDirection: 'row', gap: 3, marginTop: 24, marginBottom: 8 }}>
          {[0, 1, 2].map((dot) => (
            <View key={dot} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(0,0,0,0.33)' }} />
          ))}
        </Pressable>
      </View>

    </View>
  );
}
