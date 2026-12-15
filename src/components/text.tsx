import { Pressable, Text as SystemText, type TextProps } from 'react-native';

/** The system text: no font, colour or size of its own. */
export function Text(props: TextProps) {
  return <SystemText {...props} />;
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({ alignItems: 'center', justifyContent: 'center', padding: 8, opacity: pressed ? 0.3 : 1 })}>
      <SystemText style={{ fontSize: 18, color: disabled ? '#8E8E93' : '#007AFF', textAlign: 'center' }}>{title}</SystemText>
    </Pressable>
  );
}
