import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Modal, Platform, Pressable, View } from 'react-native';

import { Text } from '@/components/text';
import { useI18n } from '@/i18n';
import { useColors } from '@/lib/theme';

type Props = {
  label: string;
  mode: 'date' | 'time';
  /** Null while nothing is chosen. */
  value: Date | null;
  /** What the field starts at when an empty one is tapped. */
  initial?: Date;
  /** Shown in an empty field. */
  emptyTitle?: string;
  minimumDate?: Date;
  maximumDate?: Date;
  onChange: (value: Date) => void;
  /** For optional values: takes the chosen one away again. */
  onClear?: () => void;
  clearTitle?: string;
  error?: string;
  /** Only the control, without the label, the clear link and the error: for a row that lays out its own. */
  bare?: boolean;
};

/**
 * The system date or time field. iOS draws the field itself and opens its own calendar or wheel;
 * on Android the field is a button that opens the system dialog.
 */
export function DateField({ label, mode, value, initial, emptyTitle, minimumDate, maximumDate, onChange, onClear, clearTitle, error, bare }: Props) {
  const c = useColors();
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const ios = Platform.OS === 'ios';

  const picker = (
    <DateTimePicker
      mode={mode}
      locale={locale}
      is24Hour
      display={ios ? 'compact' : 'default'}
      accessibilityLabel={label}
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      value={value ?? initial ?? new Date()}
      onValueChange={(_, picked) => {
        setOpen(false);
        onChange(picked);
      }}
      onDismiss={() => setOpen(false)}
    />
  );

  const control = (
    <>
      {!value ? (
          <Pill
            title={emptyTitle ?? t(mode === 'date' ? 'date.choose' : 'date.chooseTime')}
            accessibilityLabel={`${label}: ${emptyTitle ?? t('date.choose')}`}
            onPress={() => {
              // A date opens its calendar (iOS: in a sheet of our own, since the system field only exists once there is a value);
              // an empty time starts at its default and the field then shows the system wheel.
              if (ios && mode === 'time') onChange(initial ?? new Date());
              else setOpen(true);
            }}
          />
        ) : ios ? (
          picker
        ) : (
          <Pill
            title={mode === 'date' ? value.toLocaleDateString(locale) : value.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
            accessibilityLabel={label}
            onPress={() => setOpen(true)}
          />
        )}
    </>
  );
  // Android's dialog is opened by mounting the picker; a bare field is only used for times, which need no sheet of our own.
  if (bare) {
    return (
      <>
        {control}
        {!ios && open ? picker : null}
      </>
    );
  }

  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36 }}>
        <Text style={{ fontSize: 16 }}>{label}</Text>
        {control}
      </View>
      {value && onClear ? (
        <Pressable accessibilityRole="button" onPress={onClear} hitSlop={8} style={{ alignSelf: 'flex-end' }}>
          <Text style={{ fontSize: 12, color: c.muted }}>{clearTitle ?? t('date.clear')}</Text>
        </Pressable>
      ) : null}
      {!ios && open ? picker : null}
      {ios && open ? (
        <Modal transparent animationType="fade" onRequestClose={() => setOpen(false)}>
          <Pressable accessibilityLabel={t('close')} style={{ flex: 1, justifyContent: 'center', padding: 16 }} onPress={() => setOpen(false)}>
            {/* A tap on the calendar itself must not close the sheet. */}
            <Pressable style={{ backgroundColor: c.card }} onPress={() => undefined}>
              <DateTimePicker
                mode="date"
                locale={locale}
                display="inline"
                accessibilityLabel={label}
                minimumDate={minimumDate}
                maximumDate={maximumDate}
                value={initial ?? new Date()}
                onValueChange={(_, picked) => {
                  setOpen(false);
                  onChange(picked);
                }}
              />
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
      {error ? <Text style={{ fontSize: 12, color: c.accent }}>{error}</Text> : null}
    </View>
  );
}

/** The value, or what to tap to give one, in a grey pill. */
function Pill({ title, accessibilityLabel, onPress }: { title: string; accessibilityLabel: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={{ height: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 18, backgroundColor: c.fill }}>
      <Text style={{ fontSize: 14, fontWeight: '500' }}>{title}</Text>
    </Pressable>
  );
}
