import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  variant?: 'primary' | 'outline' | 'dark' | 'danger' | 'black' | 'onPhoto';
  loading?: boolean;
  /** A fill of its own (with the variant's text colour), instead of the variant's. */
  fill?: string;
  icon?: ReactNode;
};

export function Button({ title, variant = 'primary', loading, fill, icon, disabled, ...rest }: ButtonProps) {
  const theme = useTheme();
  const off = disabled || loading;

  const colors = {
    // Buttons are black or white: black for the main action, white for the rest.
    primary: { background: theme.primary, text: theme.onPrimary, border: theme.primary },
    outline: { background: '#FFFFFF', text: theme.text, border: 'rgba(0,0,0,0.08)' },
    danger: { background: '#FFFFFF', text: theme.danger, border: 'rgba(0,0,0,0.08)' },
    // Apple asks for a black button on light backgrounds and a white one on dark.
    dark: { background: theme.primary, text: theme.onPrimary, border: theme.primary },
    black: { background: '#000000', text: '#FFFFFF', border: '#000000' },
    // Only an outline, for use over a dark photo.
    onPhoto: { background: 'transparent', text: '#FFFFFF', border: '#FFFFFF' },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: fill ?? colors.background, borderColor: fill ?? colors.border },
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
