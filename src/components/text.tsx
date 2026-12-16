import { Pressable, StyleSheet, Text as SystemText, type TextProps } from 'react-native';

import { fontFamily } from '@/lib/fonts';
import { useColors } from '@/lib/theme';

/** Text in the app's font and the theme's text colour; no size of its own. */
export function Text({ style, ...props }: TextProps) {
  const c = useColors();
  const weight = StyleSheet.flatten(style)?.fontWeight;
  // The family already carries the weight; leaving the weight on as well would make it bolder still or drop the font.
  return <SystemText {...props} style={[{ color: c.ink }, style, { fontFamily: fontFamily(weight), fontWeight: undefined }]} />;
}

/** Looks and behaves like the system button. */
export function Button({
  title,
  onPress,
  disabled,
  accessibilityLabel,
}: {
  title: string;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({ alignItems: 'center', justifyContent: 'center', padding: 8, opacity: pressed ? 0.3 : 1 })}>
      <Text style={{ fontSize: 18, color: disabled ? '#8E8E93' : c.link, textAlign: 'center' }}>{title}</Text>
    </Pressable>
  );
}
