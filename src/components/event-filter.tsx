import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Pressable, Switch, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { PetIcon } from '@/components/pet-icons';
import { Button, Text } from '@/components/text';
import { useI18n } from '@/i18n';
import type { Pet } from '@/providers/session';
import { useColors } from '@/lib/theme';

/** The filter icon next to the events title; its popup picks the pet and whether ticked-off events show. */
export function EventFilter({
  pets,
  petId,
  onPet,
  showDone,
  onShowDone,
}: {
  pets: Pet[];
  /** null: every pet. */
  petId: string | null;
  onPet: (petId: string | null) => void;
  showDone: boolean;
  onShowDone: (show: boolean) => void;
}) {
  const c = useColors();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const options = [{ id: null, name: t('filter.allPets'), pet: null }, ...pets.map((pet) => ({ id: pet.id, name: pet.name, pet }))];

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('home.filter')}
        onPress={() => setOpen(true)}
        hitSlop={8}
        style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c.ink} strokeWidth={2} strokeLinecap="round">
          <Path d="M3 6h18M7 12h10M10.5 18h3" />
        </Svg>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
          {/* A tap outside the card closes the popup. */}
          <Pressable
            accessibilityLabel={t('close')}
            onPress={() => setOpen(false)}
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.4)' }}
          />
          <View style={{ gap: 12, padding: 20, borderRadius: 20, backgroundColor: c.card }}>
            <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '600' }}>
              {t('home.filter')}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {options.map((option) => {
                const selected = option.id === petId;
                return (
                  <Pressable
                    key={option.id ?? 'all'}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => onPet(option.id)}
                    style={{
                      height: 40,
                      paddingLeft: option.pet ? 4 : 16,
                      paddingRight: 16,
                      borderRadius: 20,
                      flexDirection: 'row',
                      gap: 8,
                      alignItems: 'center',
                      backgroundColor: selected ? c.highlight : c.fill,
                    }}>
                    {option.pet ? (
                      <View style={{ width: 32, height: 32, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c.card }}>
                        {option.pet.photo ? (
                          <Image source={{ uri: option.pet.photo }} style={{ width: 32, height: 32 }} contentFit="cover" />
                        ) : (
                          <PetIcon type={option.pet.type} color={c.muted} size={22} />
                        )}
                      </View>
                    ) : null}
                    <Text style={{ fontSize: 16, color: selected ? c.onHighlight : c.ink }}>{option.name}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <Text style={{ flex: 1, fontSize: 16 }}>{t('filter.showDone')}</Text>
              <Switch accessibilityLabel={t('filter.showDone')} value={showDone} onValueChange={onShowDone} trackColor={{ true: c.switchOn }} />
            </View>
            <Button title={t('close')} onPress={() => setOpen(false)} />
          </View>
        </View>
      </Modal>
    </>
  );
}
