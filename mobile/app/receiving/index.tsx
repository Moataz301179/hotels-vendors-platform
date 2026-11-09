import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { createHovinClient, resolveOrigin, type ReceivingHandoff } from '../../src/api/hovin';
import { useHovinAuth } from '../../src/testAuth';
import { isRTL, t, type Language } from '../../src/i18n';
import { theme, spacing, radius, typography, themedStyles } from '../../src/theme';
import { Card, Header, OfflineBanner, Screen, StateView } from '../../src/components/ui';

type LoadState = 'loading' | 'ready' | 'error';

/** Receiving queue — assigned controlled handoffs only. */
export default function ReceivingScreen() {
  const router = useRouter();
  const { isLoaded, isSignedIn, getToken } = useHovinAuth();
  const [lang, setLang] = useState<Language>('en');
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [handoffs, setHandoffs] = useState<ReceivingHandoff[]>([]);
  const [offline, setOffline] = useState(false);

  const rtl = isRTL(lang);
  const origin = useMemo(() => resolveOrigin(), []);
  const api = useMemo(() => (origin.ok ? createHovinClient(getToken) : null), [getToken, origin]);

  const load = useCallback(async () => {
    if (!api) return;
    setLoadState('loading');
    try {
      const response = await api.handoffs();
      setHandoffs(response.handoffs);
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

  return (
    <Screen>
      <Header
        title={t(lang, 'receiving')}
        rtl={rtl}
        onBack={() => router.back()}
        right={
          <Pressable accessibilityRole="button" onPress={() => setLang(lang === 'en' ? 'ar' : 'en')} style={styles.langButton}>
            <Text style={styles.langText}>{rtl ? 'EN' : 'العربية'}</Text>
          </Pressable>
        }
      />

      {loadState === 'loading' ? (
        <StateView kind="loading" title={t(lang, 'loading')} rtl={rtl} />
      ) : loadState === 'error' ? (
        <Card>
          <OfflineBanner label={offline ? t(lang, 'offline') : t(lang, 'error')} />
          <StateView kind="error" title={t(lang, 'error')} onRetry={() => void load()} rtl={rtl} />
        </Card>
      ) : handoffs.length === 0 ? (
        <StateView
          kind="empty"
          title={rtl ? 'لا تسليمات قابلة للاستلام' : 'No receivable deliveries'}
          message={rtl ? 'تظهر التسليمات هنا عندما يصل طلب مصرّح به إلى حالة التسليم.' : 'A delivery appears here only after an authorized order reaches its delivery state.'}
          rtl={rtl}
        />
      ) : (
        <>
          <Text style={styles.sectionLabel}>{rtl ? 'تسليمات اليوم' : 'Today’s handoffs'}</Text>
          {handoffs.map((handoff) => (
            <Pressable
              key={handoff.orderId}
              accessibilityRole="button"
              accessibilityLabel={handoff.orderNumber}
              onPress={() => router.push(`/receiving/${encodeURIComponent(handoff.orderId)}`)}
              style={styles.handoff}
            >
              <View style={styles.handoffCopy}>
                <Text style={styles.orderNumber}>{handoff.orderNumber}</Text>
                <Text style={styles.handoffMeta}>
                  {handoff.lineCount} {rtl ? 'بنود' : 'lines'} · {handoff.remainingQuantity} {rtl ? 'متبقٍ' : 'remaining'}
                </Text>
                {handoff.estimatedDelivery ? (
                  <Text style={styles.handoffDate}>
                    {new Date(handoff.estimatedDelivery).toLocaleString(rtl ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                  </Text>
                ) : null}
              </View>
              <View style={[styles.statusPill, handoff.status === 'PARTIALLY_DELIVERED' ? styles.statusPartial : styles.statusTransit]}>
                <Text style={handoff.status === 'PARTIALLY_DELIVERED' ? styles.statusPartialText : styles.statusTransitText}>
                  {handoff.status === 'PARTIALLY_DELIVERED' ? (rtl ? 'جزئي' : 'Partial') : (rtl ? 'قيد التوصيل' : 'In transit')}
                </Text>
              </View>
              <Text style={styles.chevron}>{rtl ? '‹' : '›'}</Text>
            </Pressable>
          ))}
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
  sectionLabel: { ...typography.eyebrow, color: theme.muted, marginTop: spacing.sm },
  handoff: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.md,
    padding: spacing.lg,
    minHeight: 72,
  },
  handoffCopy: { flex: 1, gap: 2 },
  orderNumber: { color: theme.ink, fontSize: 15 },
  handoffMeta: { color: theme.muted, fontSize: 12 },
  handoffDate: { color: theme.muted, fontSize: 11 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  statusTransit: { backgroundColor: theme.cobaltSoft },
  statusTransitText: { color: theme.cobalt, fontSize: 11 },
  statusPartial: { backgroundColor: theme.warningSoft },
  statusPartialText: { color: theme.warning, fontSize: 11 },
  chevron: { color: theme.cobalt, fontSize: 20 },
})));
