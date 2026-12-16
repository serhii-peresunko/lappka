import { Pressable, Text as SystemText, type TextProps } from 'react-native';

import { useColors } from '@/lib/theme';

/** The system text in the theme's text colour; no font or size of its own. */
export function Text({ style, ...props }: TextProps) {
  const c = useColors();
  return <SystemText {...props} style={[{ color: c.ink }, style]} />;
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
      <SystemText style={{ fontSize: 18, color: disabled ? '#8E8E93' : c.link, textAlign: 'center' }}>{title}</SystemText>
    </Pressable>
  );
}
