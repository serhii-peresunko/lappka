import { useState } from 'react';
import { FlatList, Modal, Pressable, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

import { PickerRow } from '@/components/plain';
import { Button, Text } from '@/components/text';
import { useI18n } from '@/i18n';
import { fontFamily } from '@/lib/fonts';
import { useColors } from '@/lib/theme';

type Option = { value: string; label: string };

/** A choice from a long list: the field shows the chosen value; a tap opens a full sheet with a search box and the list. */
export function SelectField({
  label,
  value,
  placeholder,
  searchPlaceholder,
  options,
  onSelect,
  error,
}: {
  label: string;
  value?: string;
  placeholder: string;
  searchPlaceholder: string;
  options: Option[];
  onSelect: (value: string) => void;
  error?: string;
}) {
  const c = useColors();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const shown = options.filter((option) => option.label.toLowerCase().includes(query.trim().toLowerCase()));
  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <PickerRow
        label={label}
        value={options.find((option) => option.value === value)?.label}
        placeholder={placeholder}
        onPress={() => setOpen(true)}
        error={error}
      />
      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
        <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top', 'bottom']}>
          <View
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12 }}
          >
            <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: '700' }}>
              {label}
            </Text>
            <Button title={t('close')} onPress={close} />
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              marginHorizontal: 20,
              marginVertical: 12,
              paddingHorizontal: 14,
              height: 48,
              borderRadius: 14,
              borderCurve: 'continuous',
              backgroundColor: c.card,
            }}
          >
            <SymbolView name="magnifyingglass" tintColor={c.faint} size={18} />
            <TextInput
              autoFocus
              autoCorrect={false}
              aria-label={searchPlaceholder}
              placeholder={searchPlaceholder}
              placeholderTextColor={c.faint}
              value={query}
              onChangeText={setQuery}
              clearButtonMode="while-editing"
              style={{ flex: 1, fontSize: 17, color: c.ink, fontFamily: fontFamily('400') }}
            />
          </View>
          <FlatList
            data={shown}
            keyExtractor={(option) => option.value}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
            renderItem={({ item, index }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: item.value === value }}
                onPress={() => {
                  onSelect(item.value);
                  close();
                }}
                style={{
                  minHeight: 52,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 16,
                  backgroundColor: c.card,
                  borderTopLeftRadius: index === 0 ? 14 : 0,
                  borderTopRightRadius: index === 0 ? 14 : 0,
                  borderBottomLeftRadius: index === shown.length - 1 ? 14 : 0,
                  borderBottomRightRadius: index === shown.length - 1 ? 14 : 0,
                  borderBottomWidth: index === shown.length - 1 ? 0 : 1,
                  borderBottomColor: c.fill,
                }}
              >
                <Text style={{ fontSize: 17 }}>{item.label}</Text>
                {item.value === value ? <SymbolView name="checkmark" tintColor={c.ink} size={18} /> : null}
              </Pressable>
            )}
            ListEmptyComponent={
              <Text style={{ textAlign: 'center', color: c.muted, paddingVertical: 24 }}>{t('pet.noResults')}</Text>
            }
          />
        </SafeAreaView>
      </Modal>
    </>
  );
}
