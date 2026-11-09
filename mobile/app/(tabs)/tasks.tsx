import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { createHovinClient, resolveOrigin, type MobileContextUser } from '../../src/api/hovin';
import { useHovinAuth } from '../../src/testAuth';
import { isRTL, t, type Language } from '../../src/i18n';
import { theme, spacing, radius, typography, themedStyles } from '../../src/theme';
import { Card, Header, OfflineBanner, Screen, StateView, TaskCard } from '../../src/components/ui';
import { deriveTasks } from '../../src/workflow';

type LoadState = 'loading' | 'ready' | 'error';

/** Tasks — prioritized operational tasks derived from server context. */
export default function TasksScreen() {
  const router = useRouter();
  const { isLoaded, isSignedIn, getToken } = useHovinAuth();
  const [lang, setLang] = useState<Language>('en');
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [context, setContext] = useState<MobileContextUser | null>(null);
  const [offline, setOffline] = useState(false);

  const rtl = isRTL(lang);
  const origin = useMemo(() => resolveOrigin(), []);
  const api = useMemo(() => (origin.ok ? createHovinClient(getToken) : null), [getToken, origin]);

  const load = useCallback(async () => {
    if (!api) return;
    setLoadState('loading');
    try {
      const ctx = await api.context();
      setContext(ctx.user);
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

  const tasks = useMemo(() => deriveTasks(context), [context]);

  return (
    <Screen>
      <Header
        title={rtl ? 'المهام' : 'Tasks'}
        subtitle={context ? context.name ?? undefined : undefined}
        rtl={rtl}
        right={
          <Text
            accessibilityRole="button"
            onPress={() => setLang(lang === 'en' ? 'ar' : 'en')}
            style={styles.lang}
          >
            {rtl ? 'EN' : 'العربية'}
          </Text>
        }
      />

      {loadState === 'loading' ? (
        <StateView kind="loading" title={rtl ? 'جارٍ التحميل…' : 'Loading…'} rtl={rtl} />
      ) : loadState === 'error' ? (
        <Card>
          <OfflineBanner label={offline ? (rtl ? 'غير متصل' : 'Offline') : (rtl ? 'تعذّر التحميل' : 'Could not load')} />
          <StateView kind="error" title={rtl ? 'حدث خطأ' : 'Something went wrong'} onRetry={() => void load()} rtl={rtl} />
        </Card>
      ) : tasks.length === 0 ? (
        <StateView kind="empty" title={rtl ? 'لا مهام بعد' : 'No tasks yet'} message={rtl ? 'تظهر المهام هنا عندما يصرّح الخادم بها.' : 'Tasks appear here when the server authorizes them.'} rtl={rtl} />
      ) : (
        <>
          <Text style={styles.sectionLabel}>{rtl ? 'حسب الأولوية' : 'Prioritized'}</Text>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              title={t(lang, task.titleKey)}
              hint={t(lang, task.hintKey)}
              onPress={() => router.push(task.route)}
              disabled={!task.enabled}
              rtl={rtl}
            />
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = themedStyles((() => ({
  lang: { color: theme.onDark, fontSize: 12, minHeight: 36, paddingHorizontal: spacing.md },
  sectionLabel: { ...typography.eyebrow, color: theme.muted, marginTop: spacing.sm },
})));
