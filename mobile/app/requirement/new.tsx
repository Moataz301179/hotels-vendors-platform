import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { createHovinClient, resolveOrigin, HovinApiError, type CatalogProduct, type CreateRfqInput } from '../../src/api/hovin';
import { useHovinAuth } from '../../src/testAuth';
import { isRTL, t, type Language } from '../../src/i18n';
import { theme, spacing, radius, typography, themedStyles } from '../../src/theme';
import { Card, Field, Header, PrimaryButton, Screen, SecondaryButton, StateView, StatusPill } from '../../src/components/ui';
import { Stepper, QuantityStepper } from '../../src/components/stepper';
import { idempotencyKey } from '../../src/workflow';
import { initializeDrafts, saveDraft } from '../../src/sync/drafts';

const STEPS = ['Item', 'Quantity', 'Location', 'Date', 'Specs', 'Review', 'Submit'];

type Mode = 'catalog' | 'unlisted';

/** Guided requirement flow — one step at a time, never a single long form. */
export default function NewRequirementScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ productId?: string }>();
  const { isLoaded, isSignedIn, getToken } = useHovinAuth();
  const [lang, setLang] = useState<Language>('en');
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<Mode>(params.productId ? 'catalog' : 'unlisted');
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [selected, setSelected] = useState<CatalogProduct | null>(null);
  const [tenantId, setTenantId] = useState<string | null>(null);

  const [itemName, setItemName] = useState('');
  const [unitOfMeasure, setUnitOfMeasure] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [requiredDate, setRequiredDate] = useState('');
  const [specs, setSpecs] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftSaved, setDraftSaved] = useState(false);

  const rtl = isRTL(lang);
  const origin = useMemo(() => resolveOrigin(), []);
  const api = useMemo(() => (origin.ok ? createHovinClient(getToken) : null), [getToken, origin]);

  const load = useCallback(async () => {
    if (!api) return;
    try {
      const [catalog, ctx] = await Promise.all([api.catalog().catch(() => null), api.context().catch(() => null)]);
      if (catalog?.products?.length) {
        setProducts(catalog.products);
        if (params.productId) {
          const found = catalog.products.find((item) => item.id === params.productId) ?? null;
          setSelected(found);
          setMode(found ? 'catalog' : 'unlisted');
        }
      }
      setTenantId(ctx?.user.tenantId ?? null);
    } catch {
      // The form still works for unlisted needs.
    }
  }, [api, params.productId]);

  useEffect(() => {
    if (isSignedIn && isLoaded) {
      const timer = setTimeout(() => void load(), 0);
      return () => clearTimeout(timer);
    }
  }, [isLoaded, isSignedIn, load]);

  function validate(current: number): string | null {
    if (current === 0) {
      if (mode === 'catalog' && !selected) return 'PRODUCT_REQUIRED';
      if (mode === 'unlisted' && (!itemName.trim() || !unitOfMeasure.trim())) return 'ITEM_AND_UNIT_REQUIRED';
    }
    if (current === 1 && quantity <= 0) return 'QUANTITY_REQUIRED';
    return null;
  }

  function next() {
    const problem = validate(step);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setStep((value) => Math.min(value + 1, STEPS.length - 1));
  }

  function back() {
    setError(null);
    setStep((value) => Math.max(value - 1, 0));
  }

  function buildInput(): CreateRfqInput | { error: string } {
    if (mode === 'catalog' && !selected) return { error: 'PRODUCT_REQUIRED' };
    if (mode === 'unlisted' && (!itemName.trim() || !unitOfMeasure.trim())) return { error: 'ITEM_AND_UNIT_REQUIRED' };
    if (quantity <= 0) return { error: 'QUANTITY_REQUIRED' };
    return {
      productId: mode === 'catalog' ? selected?.id : undefined,
      itemName: mode === 'unlisted' ? itemName.trim() : undefined,
      unitOfMeasure: mode === 'unlisted' ? unitOfMeasure.trim() : undefined,
      quantity,
      deliveryLocation: deliveryLocation.trim() || undefined,
      targetPrice: undefined,
      deliveryTimeline: requiredDate || undefined,
      notes: [specs.trim(), notes.trim()].filter(Boolean).join('\n') || undefined,
      responseWindowHours: 24,
    };
  }

  async function submit() {
    if (!api) return;
    const input = buildInput();
    if ('error' in input) {
      setError(input.error);
      return;
    }
    const key = idempotencyKey('hovin-rfq', () => Crypto.randomUUID());
    setSubmitting(true);
    setError(null);
    try {
      await api.createRfq(input, key);
      setDraftSaved(false);
      router.replace('/rfq');
    } catch (err) {
      const code = err instanceof HovinApiError ? err.code : 'RFQ_FAILED';
      if (tenantId) {
        try {
          const db = await SQLite.openDatabaseAsync('hovin-receiving.db');
          await initializeDrafts(db);
          await saveDraft(db, {
            id: key,
            tenantId,
            kind: 'RFQ',
            payload: JSON.stringify(input),
            createdAt: Math.floor(Date.now() / 1000),
          });
          setDraftSaved(true);
        } catch {
          // Storage failure must never masquerade as a sent RFQ.
        }
      }
      setError(code);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen scroll={false}>
      <Header
        title={t(lang, 'newRequirement')}
        rtl={rtl}
        onBack={() => (step === 0 ? router.back() : back())}
        right={
          <Pressable accessibilityRole="button" onPress={() => setLang(lang === 'en' ? 'ar' : 'en')} style={styles.langButton}>
            <Text style={styles.langText}>{rtl ? 'EN' : 'العربية'}</Text>
          </Pressable>
        }
      />

      <View style={styles.stepperWrap}>
        <Stepper steps={STEPS.map((label) => (rtl ? label : label))} current={step} rtl={rtl} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {step === 0 ? (
          <Card>
            <View style={styles.modeRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setMode('catalog')}
                style={[styles.modeButton, mode === 'catalog' && styles.modeActive]}
              >
                <Text style={[styles.modeLabel, mode === 'catalog' && styles.modeLabelActive]}>{rtl ? 'من الكتالوج' : 'From catalogue'}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setMode('unlisted')}
                style={[styles.modeButton, mode === 'unlisted' && styles.modeActive]}
              >
                <Text style={[styles.modeLabel, mode === 'unlisted' && styles.modeLabelActive]}>{rtl ? 'حاجة غير مدرجة' : 'Unlisted need'}</Text>
              </Pressable>
            </View>

            {mode === 'catalog' ? (
              products.length === 0 ? (
                <StateView kind="empty" title={t(lang, 'empty')} message={rtl ? 'لا توجد منتجات متاحة.' : 'No products available.'} rtl={rtl} />
              ) : (
                products.slice(0, 30).map((product) => (
                  <Pressable
                    key={product.id}
                    accessibilityRole="button"
                    onPress={() => setSelected(product)}
                    style={[styles.productRow, selected?.id === product.id && styles.productSelected]}
                  >
                    <Text style={styles.productName}>{product.name}</Text>
                    <Text style={styles.productMeta}>
                      {product.sku} · {product.unitOfMeasure}
                    </Text>
                  </Pressable>
                ))
              )
            ) : (
              <>
                <Field label={t(lang, 'itemName')} value={itemName} onChangeText={setItemName} rtl={rtl} />
                <Field label={t(lang, 'unitOfMeasure')} value={unitOfMeasure} onChangeText={setUnitOfMeasure} rtl={rtl} />
              </>
            )}
          </Card>
        ) : null}

        {step === 1 ? (
          <Card>
            <Text style={styles.stepTitle}>{t(lang, 'quantity')}</Text>
            <QuantityStepper value={quantity} onChange={setQuantity} min={1} rtl={rtl} />
          </Card>
        ) : null}

        {step === 2 ? (
          <Card>
            <Text style={styles.stepTitle}>{rtl ? 'موقع التسليم' : 'Delivery location'}</Text>
            <Field label={rtl ? ' Property / الموقع' : 'Property / site'} value={deliveryLocation} onChangeText={setDeliveryLocation} rtl={rtl} />
          </Card>
        ) : null}

        {step === 3 ? (
          <Card>
            <Text style={styles.stepTitle}>{rtl ? 'التاريخ المطلوب' : 'Required date'}</Text>
            <Field label="YYYY-MM-DD" value={requiredDate} onChangeText={setRequiredDate} placeholder="2026-01-31" rtl={rtl} />
          </Card>
        ) : null}

        {step === 4 ? (
          <Card>
            <Text style={styles.stepTitle}>{rtl ? 'المواصفات والأدلة' : 'Specifications and evidence'}</Text>
            <Field label={rtl ? 'المواصفات' : 'Specifications'} value={specs} onChangeText={setSpecs} placeholder={rtl ? 'الأبعاد، الخامة، العلامة التجارية…' : 'Dimensions, material, brand…'} rtl={rtl} />
            <Field label={rtl ? 'ملاحظات' : 'Notes'} value={notes} onChangeText={setNotes} rtl={rtl} />
          </Card>
        ) : null}

        {step === 5 ? (
          <Card>
            <Text style={styles.stepTitle}>{rtl ? 'المراجعة' : 'Review'}</Text>
            <ReviewRow label={rtl ? 'الصنف' : 'Item'} value={selected?.name ?? itemName} />
            <ReviewRow label={t(lang, 'quantity')} value={String(quantity)} />
            <ReviewRow label={t(lang, 'unitOfMeasure')} value={selected?.unitOfMeasure ?? unitOfMeasure} />
            <ReviewRow label={rtl ? 'الموقع' : 'Location'} value={deliveryLocation || '—'} />
            <ReviewRow label={rtl ? 'التاريخ' : 'Date'} value={requiredDate || '—'} />
            <ReviewRow label={rtl ? 'المواصفات' : 'Specs'} value={specs || '—'} />
            {draftSaved ? (
              <Text style={styles.draftNote}>{t(lang, 'draftNotSent')}</Text>
            ) : null}
          </Card>
        ) : null}

        {step === 6 ? (
          <Card>
            <Text style={styles.stepTitle}>{rtl ? 'الإرسال' : 'Submit'}</Text>
            <Text style={styles.submitBody}>
              {rtl
                ? 'سيُنشئ هذا متطلباً مُغلقاً ضمن صلاحيتك. لا يُرسل أي شيء قبل تأكيد الخادم.'
                : 'This creates a sealed requirement within your authority. Nothing is sent before the server confirms.'}
            </Text>
            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
            <PrimaryButton label={submitting ? t(lang, 'sending') : t(lang, 'send')} onPress={() => void submit()} loading={submitting} />
          </Card>
        ) : null}

        {error && step !== 6 ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.navRow}>
          {step > 0 ? (
            <SecondaryButton label={rtl ? 'السابق' : 'Back'} onPress={back} />
          ) : null}
          {step < STEPS.length - 1 ? (
            <PrimaryButton label={rtl ? 'التالي' : 'Next'} onPress={next} />
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.reviewRow}>
      <Text style={styles.reviewLabel}>{label}</Text>
      <Text style={styles.reviewValue}>{value}</Text>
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
  stepperWrap: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, backgroundColor: theme.card, borderBottomWidth: 1, borderBottomColor: theme.border },
  content: { padding: spacing.lg, gap: spacing.md },
  modeRow: { flexDirection: 'row', gap: spacing.sm },
  modeButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: theme.borderStrong,
    backgroundColor: theme.paper,
  },
  modeActive: { backgroundColor: theme.cobalt, borderColor: theme.cobalt },
  modeLabel: { color: theme.ink, fontSize: 13 },
  modeLabelActive: { color: theme.accentInk },
  productRow: { paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: theme.border },
  productSelected: { backgroundColor: theme.cobaltSoft, borderRadius: radius.sm, paddingHorizontal: spacing.sm },
  productName: { color: theme.ink, fontSize: 14 },
  productMeta: { color: theme.muted, fontSize: 12 },
  stepTitle: { color: theme.ink, fontSize: typography.section.fontSize, lineHeight: typography.section.lineHeight },
  reviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  reviewLabel: { color: theme.muted, fontSize: typography.body.fontSize },
  reviewValue: { color: theme.ink, fontSize: typography.body.fontSize, flexShrink: 1, textAlign: 'right' },
  submitBody: { color: theme.muted, fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight },
  draftNote: { color: theme.danger, fontSize: typography.meta.fontSize },
  errorBox: { backgroundColor: theme.dangerSoft, borderRadius: radius.sm, padding: spacing.md },
  errorText: { color: theme.danger, fontSize: typography.meta.fontSize },
  navRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
})));
