import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  variant?: 'primary' | 'outline' | 'dark' | 'danger' | 'black' | 'blackOutline';
  loading?: boolean;
  icon?: ReactNode;
};

export function Button({ title, variant = 'primary', loading, icon, disabled, ...rest }: ButtonProps) {
  const theme = useTheme();
  const off = disabled || loading;
  // A white button always needs an edge: a faint one, or the palette's own.
  const edge = theme.outline === 'transparent' ? 'rgba(0,0,0,0.08)' : theme.outline;

  const colors = {
    // Buttons are black or white: black for the main action, white for the rest.
    primary: { background: theme.primary, text: theme.onPrimary, border: theme.primary },
    outline: { background: '#FFFFFF', text: theme.text, border: edge },
    danger: { background: '#FFFFFF', text: theme.danger, border: edge },
    // Apple asks for a black button on light backgrounds and a white one on dark.
    dark: { background: theme.primary, text: theme.onPrimary, border: theme.primary },
    black: { background: '#000000', text: '#FFFFFF', border: '#000000' },
    // Only a black edge, with the page showing through: the first screen's second button.
    blackOutline: { background: 'transparent', text: '#000000', border: '#000000' },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: colors.background, borderColor: colors.border },
        pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
        off && { opacity: 0.5 },
      ]}
      {...rest}>
      {loading ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <View style={styles.content}>
          {icon}
          <ThemedText type="smallBold" style={[styles.label, { color: colors.text }]}>
            {title}
          </ThemedText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 54,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  label: {
    fontSize: 16,
  },
});
