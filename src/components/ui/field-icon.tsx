import { StyleSheet, View } from 'react-native';

import { SymbolIcon } from '@/components/ui/symbol-icon';
import { useTheme } from '@/hooks/use-theme';

/** An SF Symbol name for iOS and a Material symbol name for everything else. */
export type IconName = { ios: string; material: string };

/** The small round picture at the start of a compact field: it says what the field is for. */
export function FieldIcon({ icon }: { icon: IconName }) {
  const theme = useTheme();
  return (
    <View style={[styles.disc, { backgroundColor: theme.hero }]}>
      <SymbolIcon ios={icon.ios} material={icon.material} color={theme.heading} size={18} />
    </View>
  );
}

const styles = StyleSheet.create({
  disc: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
