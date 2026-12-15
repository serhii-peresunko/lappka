import { useRouter } from 'expo-router';
import { ActionSheetIOS, Alert, Platform } from 'react-native';

import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { useSession, type Pet } from '@/providers/session';

/**
 * The menu behind a pet card's three dots: delete (or disconnect, for a pet shared with you), add a co-owner,
 * and the pet's settings. It is a system action sheet on iOS and a plain list dialog elsewhere.
 */
export function usePetMenu() {
  const { t } = useI18n();
  const router = useRouter();
  const { removePet } = useSession();
  const task = useTask();

  return (pet: Pet) => {
    // The creator deletes the pet for good; someone it was shared with can only disconnect it.
    const action = pet.shared ? 'leave' : 'delete';
    const remove = () =>
      Alert.alert(t(`petMenu.${action}Title` as const), t(`petMenu.${action}Message` as const), [
        { text: t('petMenu.cancel'), style: 'cancel' },
        { text: t(`petMenu.${action}` as const), style: 'destructive', onPress: () => void task.run(() => removePet(pet.id)) },
      ]);
    const addCoOwner = () => Alert.alert(t('petMenu.addCoOwner'), t('petMenu.coOwnerSoon'), [{ text: t('petMenu.ok') }]);
    const settings = () => router.push({ pathname: '/pet', params: { id: pet.id } });

    const items = [
      { title: t(`petMenu.${action}`), run: remove, destructive: true },
      { title: t('petMenu.addCoOwner'), run: addCoOwner, destructive: false },
      { title: t('petMenu.settings'), run: settings, destructive: false },
    ];

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: pet.name,
          options: [...items.map((item) => item.title), t('petMenu.cancel')],
          destructiveButtonIndex: 0,
          cancelButtonIndex: items.length,
        },
        (index) => items[index]?.run(),
      );
    } else {
      Alert.alert(pet.name, undefined, items.map((item) => ({ text: item.title, style: item.destructive ? 'destructive' : 'default', onPress: item.run })));
    }
  };
}
