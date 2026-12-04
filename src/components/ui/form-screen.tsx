import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconButton } from '@/components/ui/icon-button';
import { PawMark } from '@/components/ui/paw-mark';
import { Fonts, Spacing } from '@/constants/theme';
import { HANDWRITTEN_FONT } from '@/constants/typography';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

type FormScreenProps = PropsWithChildren<{
  title: string;
  /** Small label above the title, e.g. "Step 2 of 3". */
  eyebrow?: string;
  /** Onboarding step (1 to 3): draws the progress bar above the heading. */
  step?: number;
  /** How many segments the progress bar has (3 by default). */
  steps?: number;
  footer?: ReactNode;
  /** Sit the content at the bottom of the screen, within thumb reach. */
  bottom?: boolean;
  /** Shows the app's paw at the top centre (the registration screens). */
  logo?: boolean;
  /** A picture above the heading. */
  art?: ReactNode;
  /** Shows a back button at the top. */
  onBack?: () => void;
  /** Shows a close button beside the title (for sheets). */
  onClose?: () => void;
  /** Inside a bottom sheet: the scroll view pads itself for the keyboard instead of KeyboardAvoidingView. */
  sheet?: boolean;
}>;

/** One column of content: heading, scrollable form, pinned footer. Used by every screen here. */
export function FormScreen({ title, eyebrow, step, steps = 3, footer, bottom, logo, art, onBack, onClose, sheet, children }: FormScreenProps) {
  const theme = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  // Only the top is protected by the safe area; the scroll runs to the very bottom edge and pads itself by the
  // home-indicator height, so content scrolls off the screen instead of being cut off above it.
  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.root} edges={['top']}>
        <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' && !sheet ? 'padding' : undefined}>
          {/* The way back stays in the top left corner, outside the scroll, wherever the content sits. */}
          {step || onBack || logo ? (
            <View style={styles.topBar}>
              <View style={[styles.footerInner, styles.topInner]}>
                <View style={styles.navRow}>
                  {logo ? (
                    // Centred across the whole row, whether or not there is a back button beside it.
                    <View pointerEvents="none" style={styles.logo}>
                      <PawMark width={41.8} color={theme.heading} />
                    </View>
                  ) : null}
                  {onBack ? <IconButton label={t('back')} icon={{ ios: 'chevron.left', material: 'chevron_left' }} size={40} onPress={onBack} /> : null}
                </View>
                {step ? (
                  <View style={styles.steps}>
                    {Array.from({ length: steps }, (_, i) => i + 1).map((n) => (
                      <View key={n} style={[styles.step, { backgroundColor: n <= step ? theme.highlight : theme.track }]} />
                    ))}
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}
          <ScrollView
            contentContainerStyle={[styles.scroll, logo && styles.compactScroll, { paddingBottom: Spacing.four + (footer ? 0 : insets.bottom) }, bottom && styles.bottom]}
            automaticallyAdjustKeyboardInsets={sheet}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}>
            <View style={[styles.content, logo && styles.compactContent]}>
              {art}
              <View style={[styles.heading, logo && styles.compactHeading]}>
                {eyebrow && logo ? (
                  // The registration steps are noted by hand, like the line on the first screen.
                  <Text style={[styles.note, { color: theme.highlight }]}>{eyebrow}</Text>
                ) : eyebrow ? (
                  <ThemedText type="smallBold" style={{ color: theme.primaryText }}>
                    {eyebrow}
                  </ThemedText>
                ) : null}
                <View style={styles.titleRow}>
                  {logo ? (
                    // The same rounded cocoa as the app's name. Plain Text, as ThemedText would swap the face.
                    <Text accessibilityRole="header" style={[styles.title, styles.roundedTitle, { color: theme.heading }]}>
                      {title}
                    </Text>
                  ) : (
                    <ThemedText type="subtitle" style={styles.title}>
                      {title}
                    </ThemedText>
                  )}
                  {onClose ? <IconButton label={t('close')} icon={{ ios: 'xmark', material: 'close' }} size={44} onPress={onClose} /> : null}
                </View>
              </View>
              {children}
            </View>
          </ScrollView>
          {footer ? (
            <View style={[styles.footer, { paddingBottom: Spacing.three + insets.bottom }]}>
              <View style={styles.footerInner}>{footer}</View>
            </View>
          ) : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.four,
  },
  bottom: {
    justifyContent: 'flex-end',
  },
  content: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    gap: Spacing.four,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  title: { flex: 1 },
  roundedTitle: { fontFamily: Fonts.rounded, fontSize: 27, lineHeight: 33, fontWeight: '500', textAlign: 'center' },
  compactScroll: { paddingTop: Spacing.three },
  compactContent: { gap: 12 },
  compactHeading: { gap: 0, marginBottom: Spacing.one },
  // No lineHeight: this face's tall letters would be cut. A little askew, like on the first screen.
  note: { fontFamily: HANDWRITTEN_FONT, fontSize: 24, alignSelf: 'center', paddingHorizontal: 4, paddingBottom: 5, marginLeft: -4, marginBottom: -6, transform: [{ rotate: '-4deg' }] },
  topBar: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two },
  topInner: { gap: 12 },
  navRow: { flexDirection: 'row', alignItems: 'center', minHeight: 40 },
  logo: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  steps: { flexDirection: 'row', gap: 6 },
  step: { flex: 1, height: 5, borderRadius: 3 },
  heading: {
    gap: Spacing.two,
  },
  footer: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
    paddingTop: Spacing.two,
  },
  footerInner: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    gap: Spacing.two,
  },
});
