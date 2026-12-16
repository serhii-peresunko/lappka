
import { Screen } from '@/components/plain';
import { Text } from '@/components/text';
import { useI18n } from '@/i18n';
import { toIso } from '@/lib/dates';
import { doneKey, useDoneEvents } from '@/lib/done-events';
import { EVENT_KIND_ORDER, kindKey } from '@/lib/event-kinds';
import { expandEvents } from '@/lib/repeat';
import { useSession, type EventKind } from '@/providers/session';

const KINDS: EventKind[] = [...EVENT_KIND_ORDER, 'vaccine'];

/** Statistics for the current month: how many events there are, how many are done, and of which types. */
export default function StatsScreen() {
  const { t, locale } = useI18n();
  const { events } = useSession();
  const done = useDoneEvents();
  const now = new Date();
  const from = toIso(new Date(now.getFullYear(), now.getMonth(), 1));
  const to = toIso(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  // Every day of a repeat or a period counts, the same as in the calendar.
  const month = expandEvents(events, from, to);

  return (
    <Screen underMenu>
      <Text accessibilityRole="header" style={{ marginBottom: 4 }}>{t('tab.stats')}</Text>
      <Text>{now.toLocaleDateString(locale, { month: 'long', year: 'numeric' })}</Text>
      {month.length === 0 ? (
        <Text>{t('stats.empty')}</Text>
      ) : (
        <>
          <Text>{`${t('stats.total')}: ${month.length}`}</Text>
          <Text>{`${t('event.done')}: ${month.filter((event) => done.has(doneKey(event))).length}`}</Text>
          {KINDS.map((kind) => {
            const count = month.filter((event) => event.kind === kind).length;
            return count ? <Text key={kind}>{`${t(kindKey(kind))}: ${count}`}</Text> : null;
          })}
        </>
      )}
    </Screen>
  );
}
