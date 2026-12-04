import { useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { FieldIcon, type IconName } from '@/components/ui/field-icon';
import { Spacing } from '@/constants/theme';
import { fontFamilyFor } from '@/constants/typography';
import { useRegistrationLook, useTheme } from '@/hooks/use-theme';

export type TextFieldProps = Omit<TextInputProps, 'ref'> & {
  ref?: Ref<TextInputInstance>;
  label: string;
  error?: string;
  hint?: string;
  /** Makes the field compact: the picture on the left, and the label inside the box above the text. */
  icon?: IconName;
  /** A small control at the end of a compact field, e.g. "show password". */
  trailing?: ReactNode;
};

export function TextField({ ref, label, error, hint, icon, trailing, style, onFocus, onBlur, ...rest }: TextFieldProps) {
  const theme = useTheme();
  const round = useRegistrationLook();
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInputInstance>(null);
  useImperativeHandle(ref, () => inputRef.current as TextInputInstance, []);

  const edge = {
    backgroundColor: theme.surface,
    borderColor: error ? theme.danger : focused ? theme.text : theme.outline,
    // Where every field has an edge, the focused one is told apart by a heavier line.
    borderWidth: focused ? 2 : 1.5,
  };

  const input = (
    <TextInput
      ref={inputRef}
      aria-label={label}
      placeholderTextColor={icon ? theme.textTertiary : theme.textSecondary}
      style={[icon ? styles.bare : [styles.input, edge, round && styles.round], { color: theme.text }, style]}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      {...rest}
    />
  );

  return (
    <View style={styles.wrapper}>
      {icon ? (
        // The whole box starts typing, not only the line of text in it.
        <Pressable accessible={false} onPress={() => inputRef.current?.focus()} style={[styles.box, edge]}>
          <FieldIcon icon={icon} />
          <View style={styles.column}>
            <ThemedText themeColor="textSecondary" style={styles.caption} numberOfLines={1}>
              {label}
            </ThemedText>
            {input}
          </View>
          {trailing}
        </Pressable>
      ) : (
        <>
          <ThemedText style={styles.label}>{label}</ThemedText>
          {input}
        </>
      )}
      {error ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {error}
        </ThemedText>
      ) : hint ? (
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, lineHeight: 17, fontWeight: '600' },
  wrapper: {
    gap: Spacing.one + Spacing.half,
  },
  round: { borderRadius: 26, paddingHorizontal: 20 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingVertical: 7, paddingLeft: 8, paddingRight: 14, borderRadius: 29 },
  column: { flex: 1 },
  caption: { fontSize: 11, lineHeight: 15, fontWeight: '600' },
  bare: { fontSize: 16, fontFamily: fontFamilyFor(500), padding: 0, minHeight: 22, outlineWidth: 0 },
  input: {
    minHeight: 52,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.one,
    fontSize: 16,
    fontFamily: fontFamilyFor(500),
    // The border already shows focus; drop the browser's extra outline on web.
    outlineWidth: 0,
  },
});
