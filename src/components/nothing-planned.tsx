import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { SymbolIcon } from '@/components/ui/symbol-icon';
import { Colors, SOFT_FILL } from '@/constants/theme';
import { useI18n } from '@/i18n';

/** What an empty list of events shows: a calendar icon over "Nothing planned", in the middle. */
export function NothingPlanned() {
  const { t } = useI18n();
  return (
    <View style={styles.wrap}>
      <View style={styles.circle}>
        <SymbolIcon ios="calendar" material="event" color={Colors.light.textSecondary} size={24} />
      </View>
      <ThemedText style={styles.text}>{t('events.nothingPlanned')}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 24 },
  circle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: SOFT_FILL },
  text: { color: Colors.light.textSecondary, fontSize: 15, lineHeight: 20, fontWeight: '500', textAlign: 'center' },
});
