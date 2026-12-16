import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Button, Text } from '@/components/text';
import { useI18n } from '@/i18n';
import { useColors } from '@/lib/theme';

/** The bell at the top of the home tab: a badge counts the new messages, a tap opens them in a popup. */
export function NotificationBell({ count }: { count: number }) {
  const c = useColors();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* The same box as the events filter below, so that the two icons stand in one column. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={count > 0 ? `${t('notifications.title')}: ${count}` : t('notifications.title')}
        onPress={() => setOpen(true)}
        hitSlop={8}
        style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <Path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </Svg>
        {count > 0 ? (
          <View
            style={{
              position: 'absolute',
              top: -6,
              right: -6,
              minWidth: 18,
              height: 18,
              paddingHorizontal: 4,
              borderRadius: 9,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#D92D20',
            }}>
            <Text style={{ fontSize: 11, fontWeight: '600', color: 'white' }}>{count > 99 ? '99+' : count}</Text>
          </View>
        ) : null}
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
          {/* A tap outside the card closes the popup. */}
          <Pressable
            accessibilityLabel={t('close')}
            onPress={() => setOpen(false)}
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.4)' }}
          />
          <View style={{ gap: 12, padding: 20, borderRadius: 20, backgroundColor: c.card }}>
            <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '600' }}>
              {t('notifications.title')}
            </Text>
            <Text style={{ color: c.muted }}>{t('notifications.empty')}</Text>
            <Button title={t('close')} onPress={() => setOpen(false)} />
          </View>
        </View>
      </Modal>
    </>
  );
}
