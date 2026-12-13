import { useRouter } from 'expo-router';
import { Alert } from 'react-native';

import { useI18n } from '@/i18n';
import { useSession, type EventKind } from '@/providers/session';

/** Opens the new-event sheet. An event is for a pet, so without one it says so and offers to add it. */
export function useAddEvent() {
  const router = useRouter();
  const { t } = useI18n();
  const { session } = useSession();

  return (params?: { date?: string; kind?: EventKind }) => {
    if (!session?.pets.length) {
      Alert.alert(t('event.needPetTitle'), t('event.needPet'), [
        { text: t('petMenu.cancel'), style: 'cancel' },
        { text: t('home.addPet'), onPress: () => router.push('/add-pet') },
      ]);
      return;
    }
    router.push({ pathname: '/add-event', params: params ?? {} });
  };
}
