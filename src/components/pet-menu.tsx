import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Alert, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { PetIcon } from '@/components/pet-icons';
import { Text } from '@/components/text';
import { breedName } from '@/data/breeds';
import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { useColors } from '@/lib/theme';
import { useSession, type Pet } from '@/providers/session';

// The signs before the rows: an id card, a person with a plus, a bin.
const PROFILE = 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM8.500 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM6 16c0-3 5-3 5 0M14 10h4M14 14h4';
const CO_OWNER = 'M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM3 21c0-4 3-7 7-7 1.500 0 2.900.4 4 1.200M18 14v6M15 17h6';
const REMOVE = 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5';

/** The sheet behind a pet card's three dots: the pet's profile, a co-owner and, set apart, deleting it. */
export function PetMenu({ pet, onClose }: { pet: Pet | null; onClose: () => void }) {
  const c = useColors();
  const { t, lang } = useI18n();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { removePet } = useSession();
  const task = useTask();
  if (!pet) return null;

  // The creator deletes the pet for good; someone it was shared with can only disconnect it.
  const action = pet.shared ? 'leave' : 'delete';
  // The question is asked over the sheet, so cancelling it returns to the menu.
  const askRemove = () =>
    Alert.alert(t(`petMenu.${action}Title` as const), t(`petMenu.${action}Message` as const), [
      { text: t('petMenu.cancel'), style: 'cancel' },
      {
        text: t(`petMenu.${action}` as const),
        style: 'destructive',
        onPress: () => {
          onClose();
          void task.run(() => removePet(pet.id));
        },
      },
    ]);

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        {/* A tap outside the sheet closes it. */}
        <Pressable
          accessibilityLabel={t('close')}
          onPress={onClose}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.4)' }}
        />
        <View style={{ gap: 12, padding: 20, paddingBottom: Math.max(insets.bottom, 20), borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: c.bg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 48, height: 48, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c.card }}>
              {pet.photo ? <Image source={{ uri: pet.photo }} style={{ width: 48, height: 48 }} contentFit="cover" /> : <PetIcon type={pet.type} color={c.muted} size={28} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text accessibilityRole="header" numberOfLines={1} style={{ fontSize: 20, fontWeight: '500' }}>
                {pet.name}
              </Text>
              {pet.breed ? (
                <Text numberOfLines={1} style={{ fontSize: 12, color: c.muted }}>
                  {breedName(pet.breed, lang)}
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('close')}
              onPress={onClose}
              hitSlop={8}
              style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card }}>
              <Svg width={16} height={16} viewBox="0 0 16 16" stroke={c.ink} strokeWidth={2} strokeLinecap="round">
                <Path d="m4 4 8 8M12 4l-8 8" />
              </Svg>
            </Pressable>
          </View>

          <View style={{ borderRadius: 12, backgroundColor: c.card, paddingHorizontal: 16 }}>
            <Row
              icon={PROFILE}
              title={t('petMenu.settings')}
              onPress={() => {
                onClose();
                router.push({ pathname: '/pet', params: { id: pet.id } });
              }}
            />
            <View style={{ height: 1, backgroundColor: c.fill }} />
            <Row icon={CO_OWNER} title={t('petMenu.addCoOwner')} onPress={() => Alert.alert(t('petMenu.addCoOwner'), t('petMenu.coOwnerSoon'), [{ text: t('petMenu.ok') }])} />
          </View>

          <View style={{ borderRadius: 12, backgroundColor: c.card, paddingHorizontal: 16 }}>
            <Row icon={REMOVE} title={t(`petMenu.${action}` as const)} onPress={askRemove} destructive />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Row({ icon, title, onPress, destructive }: { icon: string; title: string; onPress: () => void; destructive?: boolean }) {
  const c = useColors();
  const color = destructive ? c.accent : c.ink;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 56 }}>
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <Path d={icon} />
      </Svg>
      <Text style={{ flex: 1, fontSize: 16, fontWeight: '500', color }}>{title}</Text>
      {destructive ? null : (
        <Svg width={16} height={16} viewBox="0 0 16 16" fill="none" stroke={c.faint} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="m6 3 5 5-5 5" />
        </Svg>
      )}
    </Pressable>
  );
}
