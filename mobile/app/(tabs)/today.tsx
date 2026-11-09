import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { createHovinClient, resolveOrigin, type MobileContextUser, type OrderRecord, type ReceivingHandoff } from '../../src/api/hovin';
import { useHovinAuth, useHovinUser } from '../../src/testAuth';
import { isRTL, t, type Language } from '../../src/i18n';
import { theme, spacing, radius, typography, themedStyles } from '../../src/theme';
import {
  ActivityRow,
  Card,
  Header,
  MetricTile,
  OfflineBanner,
  Screen,
  SectionHeading,
  StateView,
} from '../../src/components/ui';
import { deriveNextAction } from '../../src/workflow';

type LoadState = 'loading' | 'ready' | 'error';

type NotificationSummary = {
  unread: number;
  recent: Array<{ id: string; subject: string | null; body: string | null; createdAt: string; readAt: string | null }>;
};

/**
 * Today — compact operational dashboard.
 * Counts come from real staging responses; nothing is sampled or invented.
 */
export default function TodayScreen() {
  const router = useRouter();
  const { isLoaded, isSignedIn, getToken } = useHovinAuth();
  const { user } = useHovinUser();
  const [lang, setLang] = useState<Language>('en');
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [context, setContext] = useState<MobileContextUser | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [handoffs, setHandoffs] = useState<ReceivingHandoff[]>([]);
  const [notifications, setNotifications] = useState<NotificationSummary>({ unread: 0, recent: [] });
  const [offline, setOffline] = useState(false);

  const rtl = isRTL(lang);
  const origin = useMemo(() => resolveOrigin(), []);
  const api = useMemo(() => (origin.ok ? createHovinClient(getToken) : null), [getToken, origin]);

  const load = useCallback(async () => {
    if (!api) return;
    setLoadState('loading');
    try {
      const [ctx, orderList, receiptList, notificationList] = await Promise.all([
        api.context(),
        api.orders().catch(() => null),
        api.handoffs().catch(() => null),
        api.notifications().catch(() => null),
      ]);
      setContext(ctx.user);
      setOrders(orderList?.orders ?? []);
      setHandoffs(receiptList?.handoffs ?? []);
      setNotifications({
        unread: notificationList?.unread ?? 0,
        recent: (notificationList?.notifications ?? []).slice(0, 4),
      });
      setOffline(false);
      setLoadState('ready');
    } catch {
      setOffline(true);
      setLoadState('error');
    }
  }, [api]);

  useEffect(() => {
    if (isSignedIn && isLoaded) {
      const timer = setTimeout(() => void load(), 0);
      return () => clearTimeout(timer);
    }
  }, [isLoaded, isSignedIn, load]);

  const counts = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const approvals = orders.filter((order) => order.status === 'PENDING_APPROVAL').length;
    const discrepancies = orders.filter((order) => order.status === 'DISPUTED').length;
    const deliveriesToday = handoffs.filter((handoff) => (handoff.estimatedDelivery ?? '').slice(0, 10) === today).length;
    const urgent = Math.max(approvals + discrepancies, handoffs.length);
    return { approvals, discrepancies, deliveriesToday, urgent };
  }, [orders, handoffs]);

  const nextAction = useMemo(() => deriveNextAction(context, { approvals: counts.approvals, discrepancies: counts.discrepancies, handoffs: handoffs.length }), [context, counts, handoffs.length]);

  const dateLabel = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(rtl ? 'ar-EG' : 'en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    return formatter.format(new Date());
  }, [rtl]);

  if (!isSignedIn) {
    return (
      <Screen>
        <StateView
          kind="denied"
          title={rtl ? 'غير مصرّح' : 'Not signed in'}
          message={rtl ? 'سجّل الدخول للمتابعة.' : 'Sign in to continue.'}
          rtl={rtl}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Header
        title="HOVIN"
        subtitle={context ? `${context.name ?? context.email ?? ''} · ${context.hotelId ? (rtl ? 'فندق' : 'Hotel') : (rtl ? 'مورد' : 'Supplier')}` : undefined}
        rtl={rtl}
        right={
          <Pressable
            accessibilityRole="button"
            onPress={() => setLang(lang === 'en' ? 'ar' : 'en')}
            style={styles.langButton}
          >
            <Text style={styles.langText}>{rtl ? 'EN' : 'العربية'}</Text>
          </Pressable>
        }
      />

      {loadState === 'loading' ? (
        <StateView kind="loading" title={rtl ? 'جارٍ التحميل…' : 'Loading…'} rtl={rtl} />
      ) : loadState === 'error' ? (
        <Card>
          <OfflineBanner label={offline ? (rtl ? 'غير متصل — أعد المحاولة' : 'Offline — retry when reconnected') : (rtl ? 'تعذّر تحميل البيانات' : 'Could not load data')} />
          <StateView kind="error" title={rtl ? 'حدث خطأ' : 'Something went wrong'} message={offline ? (rtl ? 'تحقّق من الاتصال وأعد المحاولة.' : 'Check your connection and retry.') : undefined} onRetry={() => void load()} rtl={rtl} />
        </Card>
      ) : (
        <>
          <View style={styles.greetingRow}>
            <View style={styles.greetingCopy}>
              <Text style={styles.greeting}>
                {rtl ? `مرحباً، ${user?.firstName ?? context?.name ?? ''}` : `Good day, ${user?.firstName ?? context?.name ?? ''}`}
              </Text>
              <Text style={styles.date}>{dateLabel}</Text>
            </View>
          </View>

          <View style={styles.metricRow}>
            <MetricTile label={rtl ? 'مهام عاجلة' : 'Urgent tasks'} value={counts.urgent} tone={counts.urgent > 0 ? 'warning' : 'default'} />
            <MetricTile label={rtl ? 'تُسْلَم اليوم' : 'Deliveries today'} value={counts.deliveriesToday} tone={counts.deliveriesToday > 0 ? 'accent' : 'default'} />
          </View>
          <View style={styles.metricRow}>
            <MetricTile label={rtl ? 'بانتظار الموافقة' : 'Approvals waiting'} value={counts.approvals} tone={counts.approvals > 0 ? 'warning' : 'default'} />
            <MetricTile label={rtl ? 'اختلافات' : 'Discrepancies'} value={counts.discrepancies} tone={counts.discrepancies > 0 ? 'danger' : 'default'} />
          </View>

          {notifications.unread > 0 ? (
            <Pressable accessibilityRole="button" onPress={() => router.push('/notifications')} style={styles.unreadStrip}>
              <View style={styles.unreadDot} />
              <Text style={styles.unreadText}>
                {rtl ? `${notifications.unread} إشعارات غير مقروءة` : `${notifications.unread} unread notification${notifications.unread === 1 ? '' : 's'}`}
              </Text>
              <Text style={styles.chevron}>{rtl ? '‹' : '›'}</Text>
            </Pressable>
          ) : null}

          {nextAction ? (
            <Pressable accessibilityRole="button" onPress={() => router.push(nextAction.route)} style={styles.nextAction}>
              <View style={styles.nextCopy}>
                <Text style={styles.nextLabel}>{rtl ? 'الإجراء التالي' : 'Next action'}</Text>
                <Text style={styles.nextTitle}>{nextAction.title[lang]}</Text>
                <Text style={styles.nextHint}>{nextAction.hint[lang]}</Text>
              </View>
              <Text style={styles.nextChevron}>{rtl ? '‹' : '›'}</Text>
            </Pressable>
          ) : null}

          <SectionHeading
            title={rtl ? 'النشاط الأخير' : 'Recent activity'}
            action={
              <Pressable accessibilityRole="button" onPress={() => router.push('/activity')}>
                <Text style={styles.seeAll}>{rtl ? 'الكل' : 'All'}</Text>
              </Pressable>
            }
          />
          <Card>
            {notifications.recent.length === 0 ? (
              <Text style={styles.emptyText}>{rtl ? 'لا يوجد نشاط بعد.' : 'No activity yet.'}</Text>
            ) : (
              notifications.recent.map((item) => (
                <ActivityRow
                  key={item.id}
                  title={item.subject ?? (rtl ? 'تحديث' : 'Update')}
                  subtitle={item.body ?? undefined}
                  time={new Date(item.createdAt).toLocaleDateString(rtl ? 'ar-EG' : 'en-GB')}
                  unread={!item.readAt}
                  rtl={rtl}
                />
              ))
            )}
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = themedStyles((() => ({
  langButton: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: theme.onDarkMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langText: { color: theme.onDark, fontSize: 12 },
  greetingRow: { marginTop: spacing.sm },
  greetingCopy: { gap: 2 },
  greeting: { color: theme.ink, fontSize: typography.title.fontSize, lineHeight: typography.title.lineHeight },
  date: { color: theme.muted, fontSize: typography.meta.fontSize },
  metricRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  unreadStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: theme.cobaltSoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginTop: spacing.lg,
    minHeight: 48,
  },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.cobalt },
  unreadText: { flex: 1, color: theme.cobalt, fontSize: typography.body.fontSize },
  nextAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: theme.cobalt,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginTop: spacing.md,
    minHeight: 72,
  },
  nextCopy: { flex: 1, gap: 2 },
  nextLabel: { color: theme.accentInk, fontSize: 10, letterSpacing: 1.2, textTransform: 'uppercase', opacity: 0.85 },
  nextTitle: { color: theme.accentInk, fontSize: 18, lineHeight: 24 },
  nextHint: { color: theme.accentInk, fontSize: 12, lineHeight: 17, opacity: 0.9 },
  nextChevron: { color: theme.accentInk, fontSize: 26 },
  seeAll: { color: theme.cobalt, fontSize: 13 },
  chevron: { color: theme.cobalt, fontSize: 20 },
  emptyText: { color: theme.muted, fontSize: typography.body.fontSize, textAlign: 'center', paddingVertical: spacing.md },
})));
