import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { SymbolIcon } from '@/components/ui/symbol-icon';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type IconButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  icon: { ios: string; material: string };
  /** The button's spoken name; it has no visible text. */
  label: string;
  size?: number;
  /** "accent" is the black one, for the main action of a screen; "yellow" for the photo button. */
  tone?: 'surface' | 'accent' | 'yellow';
};

/** The round icon button. */
export function IconButton({ icon, label, size = 44, tone = 'surface', ...rest }: IconButtonProps) {
  const theme = useTheme();
  const fill = tone === 'accent' ? '#000000' : tone === 'yellow' ? theme.accent : theme.control;
  const edge = tone === 'accent' ? fill : theme.outline;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.base, { width: size, height: size, backgroundColor: fill, borderColor: edge }, pressed && styles.pressed]}
      {...rest}>
      <SymbolIcon {...icon} color={tone === 'accent' ? '#FFFFFF' : theme.text} size={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderWidth: 1, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.75, transform: [{ scale: 0.96 }] },
});
