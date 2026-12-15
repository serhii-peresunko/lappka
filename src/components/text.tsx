import { Pressable, StyleSheet, Text as SystemText, type TextProps } from 'react-native';

/** The app's typeface, loaded by the root layout under this name. */
export const FONT = 'Onest';
/** The medium weight, for names. */
export const FONT_MEDIUM = 'Onest-Medium';
/** The semibold weight, for event titles. */
export const FONT_SEMIBOLD = 'Onest-SemiBold';

export function Text({ style, ...props }: TextProps) {
  return <SystemText {...props} style={[styles.text, style]} />;
}

/** Looks and behaves like the system button, which cannot take a font of its own. */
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <SystemText style={[styles.title, disabled && styles.disabled]}>{title}</SystemText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: FONT },
  button: { alignItems: 'center', justifyContent: 'center', padding: 8 },
  pressed: { opacity: 0.3 },
  title: { fontFamily: FONT, fontSize: 18, color: '#007AFF', textAlign: 'center' },
  disabled: { color: '#8E8E93' },
});
