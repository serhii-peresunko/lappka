import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { Button, Text } from '@/components/text';
import { useI18n } from '@/i18n';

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
};

/**
 * The system date or time field. iOS draws the field itself and opens its own calendar or wheel;
 * on Android the field is a button that opens the system dialog.
 */
export function DateField({ label, mode, value, initial, emptyTitle, minimumDate, maximumDate, onChange, onClear, clearTitle, error }: Props) {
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

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}>
        <Text style={{ flex: 1 }}>{label}</Text>
        {!value ? (
          <Button
            title={emptyTitle ?? t(mode === 'date' ? 'date.choose' : 'date.chooseTime')}
            accessibilityLabel={`${label}: ${emptyTitle ?? t('date.choose')}`}
            onPress={() => {
              if (ios) onChange(initial ?? new Date());
              else setOpen(true);
            }}
          />
        ) : ios ? (
          picker
        ) : (
          <Button
            title={mode === 'date' ? value.toLocaleDateString(locale) : value.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
            onPress={() => setOpen(true)}
          />
        )}
      </View>
      {value && onClear ? <Button title={clearTitle ?? t('date.clear')} onPress={onClear} /> : null}
      {!ios && open ? picker : null}
      {error ? <Text>{error}</Text> : null}
    </View>
  );
}
