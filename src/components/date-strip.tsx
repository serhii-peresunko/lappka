import { Pressable, ScrollView, View } from 'react-native';

import { Text } from '@/components/text';
import { useI18n } from '@/i18n';
import { todayIso } from '@/lib/dates';
import { useColors } from '@/lib/theme';

// The screen's side padding: the strip scrolls from edge to edge but starts in line with the content.
const EDGE = 20;

/** A row of date cards to pick a day from; scrolls sideways. */
export function DateStrip({ dates, selected, onSelect }: { dates: string[]; selected: string; onSelect: (date: string) => void }) {
  const c = useColors();
  const { t, locale } = useI18n();
  const today = todayIso();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -EDGE, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: EDGE, gap: 4 }}>
      {dates.map((iso) => {
        const date = new Date(`${iso}T12:00:00`);
        const month = date.toLocaleDateString(locale, { month: 'short' }).replace('.', '').toUpperCase();
        const weekday = date.toLocaleDateString(locale, { weekday: 'long' });
        const day = iso === today ? t('today') : weekday.charAt(0).toUpperCase() + weekday.slice(1);
        const active = iso === selected;
        return (
          <Pressable
            key={iso}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(iso)}
            style={{ width: 65, height: 69, borderRadius: 12, backgroundColor: active ? c.highlight : c.card }}>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 10, fontWeight: '500', color: c.accent }}>{month}</Text>
              <Text style={{ fontSize: 24, lineHeight: 29, fontWeight: '600', color: active ? c.onHighlight : c.ink }}>{String(date.getDate()).padStart(2, '0')}</Text>
              <Text numberOfLines={1} style={{ fontSize: 8, fontWeight: '500', color: active ? c.onHighlight : c.ink, opacity: 0.66 }}>
                {day}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
