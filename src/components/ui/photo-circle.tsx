import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { SymbolIcon } from '@/components/ui/symbol-icon';
import { useTheme } from '@/hooks/use-theme';

type PhotoCircleProps = PropsWithChildren<{
  /** Makes the circle a button that picks a photo, marked with a camera badge. */
  onPress?: () => void;
  label?: string;
  /** A dashed ring: nothing is in the circle yet. */
  empty?: boolean;
}>;

export const PHOTO_CIRCLE = 116;

/** The round picture at the top of a registration step. */
export function PhotoCircle({ onPress, label, empty, children }: PhotoCircleProps) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={label}
        accessible={!!onPress}
        disabled={!onPress}
        onPress={onPress}
        style={({ pressed }) => pressed && styles.pressed}>
        <View
          style={[
            styles.circle,
            { backgroundColor: theme.hero, borderColor: theme.highlight, borderStyle: empty ? 'dashed' : 'solid' },
          ]}>
          {children}
        </View>
        {onPress ? (
          <View style={[styles.badge, { backgroundColor: theme.primary, borderColor: theme.background }]}>
            <SymbolIcon ios="camera.fill" material="photo_camera" color={theme.onPrimary} size={17} />
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  circle: {
    width: PHOTO_CIRCLE,
    height: PHOTO_CIRCLE,
    borderRadius: PHOTO_CIRCLE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  badge: {
    position: 'absolute',
    right: -2,
    bottom: 2,
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
