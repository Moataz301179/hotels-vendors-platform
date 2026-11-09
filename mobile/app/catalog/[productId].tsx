import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { createHovinClient, resolveOrigin, type CatalogProduct } from '../../src/api/hovin';
import { useHovinAuth } from '../../src/testAuth';
import { isRTL, t, type Language } from '../../src/i18n';
import { theme, spacing, radius, typography, themedStyles } from '../../src/theme';
import { Card, Header, OfflineBanner, Screen, StateView } from '../../src/components/ui';

type LoadState = 'loading' | 'ready' | 'error';

/** Product detail — confirmed vs researched preview, buyer-safe. */
export default function ProductDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ productId: string }>();
  const productId = params.productId ?? '';
  const { isLoaded, isSignedIn, getToken } = useHovinAuth();
  const [lang, setLang] = useState<Language>('en');
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [product, setProduct] = useState<CatalogProduct | null>(null);
  const [offline, setOffline] = useState(false);

  const rtl = isRTL(lang);
  const origin = useMemo(() => resolveOrigin(), []);
  const api = useMemo(() => (origin.ok ? createHovinClient(getToken) : null), [getToken, origin]);

  const load = useCallback(async () => {
    if (!api) return;
    setLoadState('loading');
    try {
      const response = await api.catalog();
      setProduct(response.products.find((item) => item.id === productId) ?? null);
      setOffline(false);
      setLoadState('ready');
    } catch {
      setOffline(true);
      setLoadState('error');
    }
  }, [api, productId]);

  useEffect(() => {
    if (isSignedIn && isLoaded) {
      const timer = setTimeout(() => void load(), 0);
      return () => clearTimeout(timer);
    }
  }, [isLoaded, isSignedIn, load]);

  const preview = product?.confirmationStatus === 'RESEARCHED_PREVIEW' || product?.confirmationStatus === 'UNCONFIRMED';

  return (
    <Screen>
      <Header
        title={product?.name ?? t(lang, 'search')}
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
      ) : !product ? (
        <StateView kind="empty" title={t(lang, 'empty')} message={rtl ? 'المنتج غير متاح.' : 'This product is not available.'} rtl={rtl} />
      ) : (
        <>
          <View style={styles.hero}>
            {product.images?.[0] ? (
              <Image source={{ uri: product.images[0] }} style={styles.heroImage} resizeMode="cover" />
            ) : (
              <View style={styles.heroFallback}>
                <Text style={styles.heroFallbackText}>HOVIN</Text>
              </View>
            )}
          </View>

          <Card>
            <View style={styles.badgeRow}>
              <View style={[styles.badge, preview ? styles.badgePreview : styles.badgeConfirmed]}>
                <Text style={preview ? styles.badgePreviewText : styles.badgeConfirmedText}>
                  {preview ? (rtl ? 'معاينة بحثية' : 'Researched preview') : (rtl ? 'مؤكد' : 'Confirmed')}
                </Text>
              </View>
              {product.requestForQuote ? (
                <View style={styles.rfqBadge}>
                  <Text style={styles.rfqText}>{t(lang, 'rfq')}</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.name}>{product.name}</Text>
            <Text style={styles.meta}>
              {product.sku} · {product.category}
            </Text>
            <View style={styles.specRow}>
              <Spec label={rtl ? 'الحجم' : 'Pack size'} value={product.packSize ?? (rtl ? 'غير محدد' : 'Not specified')} />
              <Spec label={t(lang, 'unitOfMeasure')} value={product.unitOfMeasure} />
            </View>
            {product.description ? <Text style={styles.description}>{product.description}</Text> : null}
          </Card>

          {preview ? (
            <Card>
              <Text style={styles.previewTitle}>{rtl ? 'معاينة غير قابلة للتداول' : 'Preview — not transactional'}</Text>
              <Text style={styles.previewBody}>
                {rtl
                  ? ' this record is a researched preview. It cannot be converted into a requirement until the supplier confirms it.'
                  : 'This record is a researched preview. It cannot be converted into a requirement until the supplier confirms it.'}
              </Text>
            </Card>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/requirement/new?productId=${encodeURIComponent(product.id)}`)}
              style={styles.cta}
            >
              <Text style={styles.ctaText}>{t(lang, 'createRfq')}</Text>
            </Pressable>
          )}
        </>
      )}
    </Screen>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.spec}>
      <Text style={styles.specLabel}>{label}</Text>
      <Text style={styles.specValue}>{value}</Text>
    </View>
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
  hero: { height: 220, backgroundColor: theme.surface },
  heroImage: { width: '100%', height: '100%' },
  heroFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroFallbackText: { color: theme.muted, letterSpacing: 2, fontSize: 12 },
  badgeRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  badgeConfirmed: { backgroundColor: theme.successSoft },
  badgeConfirmedText: { color: theme.success, fontSize: 11 },
  badgePreview: { backgroundColor: theme.warningSoft },
  badgePreviewText: { color: theme.warning, fontSize: 11 },
  rfqBadge: { backgroundColor: theme.cobaltSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  rfqText: { color: theme.cobalt, fontSize: 11 },
  name: { color: theme.ink, fontSize: typography.section.fontSize, lineHeight: typography.section.lineHeight },
  meta: { color: theme.muted, fontSize: typography.meta.fontSize, marginTop: 2 },
  specRow: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.md },
  spec: { flex: 1, gap: 2 },
  specLabel: { color: theme.muted, fontSize: 11 },
  specValue: { color: theme.ink, fontSize: 14 },
  description: { color: theme.muted, fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, marginTop: spacing.md },
  previewTitle: { color: theme.warning, fontSize: 15 },
  previewBody: { color: theme.muted, fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight, marginTop: spacing.sm },
  cta: {
    minHeight: 50,
    borderRadius: radius.md,
    backgroundColor: theme.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  ctaText: { color: theme.accentInk, fontSize: typography.action.fontSize },
})));
