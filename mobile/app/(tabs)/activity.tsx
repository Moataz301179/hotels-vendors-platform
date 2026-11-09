import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { createHovinClient, resolveOrigin, type NotificationRecord } from '../../src/api/hovin';
import { useHovinAuth } from '../../src/testAuth';
import { isRTL, type Language } from '../../src/i18n';
import { theme, spacing, radius, typography, themedStyles } from '../../src/theme';
import { Card, Header, OfflineBanner, Screen, StateView } from '../../src/components/ui';

type LoadState = 'loading' | 'ready' | 'error';

/** Activity — recent notifications and order activity. */
export default function ActivityScreen() {
  const { isLoaded, isSignedIn, getToken } = useHovinAuth();
  const [lang, setLang] = useState<Language>('en');
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [offline, setOffline] = useState(false);

  const rtl = isRTL(lang);
  const origin = useMemo(() => resolveOrigin(), []);
  const api = useMemo(() => (origin.ok ? createHovinClient(getToken) : null), [getToken, origin]);

  const load = useCallback(async () => {
    if (!api) return;
    setLoadState('loading');
    try {
      const response = await api.notifications();
      setItems(response.notifications);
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
        title={rtl ? 'النشاط' : 'Activity'}
        rtl={rtl}
        right={
          <Pressable accessibilityRole="button" onPress={() => setLang(lang === 'en' ? 'ar' : 'en')} style={styles.langButton}>
            <Text style={styles.langText}>{rtl ? 'EN' : 'العربية'}</Text>
          </Pressable>
        }
      />

      {loadState === 'loading' ? (
        <StateView kind="loading" title={rtl ? 'جارٍ التحميل…' : 'Loading…'} rtl={rtl} />
      ) : loadState === 'error' ? (
        <Card>
          <OfflineBanner label={offline ? (rtl ? 'غير متصل' : 'Offline') : (rtl ? 'تعذّر التحميل' : 'Could not load')} />
          <StateView kind="error" title={rtl ? 'حدث خطأ' : 'Something went wrong'} onRetry={() => void load()} rtl={rtl} />
        </Card>
      ) : items.length === 0 ? (
        <StateView kind="empty" title={rtl ? 'لا نشاط بعد' : 'No activity yet'} message={rtl ? 'تظهر التحديثات هنا.' : 'Updates appear here.'} rtl={rtl} />
      ) : (
        <Card>
          {items.map((item) => (
            <View key={item.id} style={styles.row}>
              <View style={styles.copy}>
                <Text style={styles.subject}>{item.subject ?? (rtl ? 'تحديث' : 'Update')}</Text>
                {item.body ? <Text style={styles.body}>{item.body}</Text> : null}
                <Text style={styles.time}>
                  {new Date(item.createdAt).toLocaleString(rtl ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                </Text>
              </View>
              {!item.readAt ? <View style={styles.dot} /> : null}
            </View>
          ))}
        </Card>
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
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  copy: { flex: 1, gap: 3 },
  subject: { color: theme.ink, fontSize: typography.body.fontSize },
  body: { color: theme.muted, fontSize: typography.meta.fontSize },
  time: { color: theme.muted, fontSize: 11 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.cobalt, marginTop: 5 },
})));
