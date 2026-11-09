import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { createHovinClient, resolveOrigin, type CatalogProduct } from '../../src/api/hovin';
import { useHovinAuth } from '../../src/testAuth';
import { isRTL, t, type Language } from '../../src/i18n';
import { theme, spacing, radius, typography, themedStyles } from '../../src/theme';
import { Header, OfflineBanner, Screen, StateView } from '../../src/components/ui';
import { CatalogCard, CategoryChips, SearchBar } from '../../src/components/catalog';

type LoadState = 'loading' | 'ready' | 'error';

/** Catalogue — visual, compact, buyer-safe. No supplier identity, no price. */
export default function CatalogScreen() {
  const router = useRouter();
  const { isLoaded, isSignedIn, getToken } = useHovinAuth();
  const [lang, setLang] = useState<Language>('en');
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);

  const rtl = isRTL(lang);
  const origin = useMemo(() => resolveOrigin(), []);
  const api = useMemo(() => (origin.ok ? createHovinClient(getToken) : null), [getToken, origin]);

  const load = useCallback(async () => {
    if (!api) return;
    setLoadState('loading');
    try {
      const response = await api.catalog();
      setProducts(response.products);
      setCategories(response.categories);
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

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return products.filter((product) => {
      if (category && product.category !== category) return false;
      if (!needle) return true;
      return (
        product.name.toLowerCase().includes(needle) ||
        product.sku.toLowerCase().includes(needle) ||
        (product.description ?? '').toLowerCase().includes(needle)
      );
    });
  }, [products, query, category]);

  return (
    <Screen scroll={false}>
      <Header
        title={t(lang, 'search')}
        rtl={rtl}
        onBack={() => router.back()}
        right={
          <Pressable accessibilityRole="button" onPress={() => setLang(lang === 'en' ? 'ar' : 'en')} style={styles.langButton}>
            <Text style={styles.langText}>{rtl ? 'EN' : 'العربية'}</Text>
          </Pressable>
        }
      />

      <View style={styles.controls}>
        <SearchBar value={query} onChangeText={setQuery} placeholder={rtl ? 'اسم، SKU، وصف' : 'Name, SKU, description'} rtl={rtl} />
        <CategoryChips categories={categories} selected={category} onSelect={setCategory} rtl={rtl} />
      </View>

      {loadState === 'loading' ? (
        <StateView kind="loading" title={t(lang, 'loading')} rtl={rtl} />
      ) : loadState === 'error' ? (
        <View style={styles.stateWrap}>
          <OfflineBanner label={offline ? t(lang, 'offline') : t(lang, 'error')} />
          <StateView kind="error" title={t(lang, 'error')} onRetry={() => void load()} rtl={rtl} />
        </View>
      ) : visible.length === 0 ? (
        <StateView
          kind="empty"
          title={t(lang, 'empty')}
          message={rtl ? 'لا توجد منتجات مطابقة. عدّل البحث أو الفلاتر.' : 'No matching products. Adjust your search or filters.'}
          rtl={rtl}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.grid}>
          {visible.map((product) => (
            <View key={product.id} style={styles.gridItem}>
              <CatalogCard
                product={product}
                rtl={rtl}
                onPress={() => router.push(`/catalog/${encodeURIComponent(product.id)}`)}
              />
            </View>
          ))}
        </ScrollView>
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
  controls: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.md },
  stateWrap: { paddingHorizontal: spacing.lg, gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, padding: spacing.lg },
  gridItem: { flexBasis: '47%', flexGrow: 1 },
})));
