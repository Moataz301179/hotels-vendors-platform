import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import {
  createHovinClient,
  resolveOrigin,
  HovinApiError,
  type ReceiptContext,
  type ReceiptSubmission,
} from '../../src/api/hovin';
import { useHovinAuth } from '../../src/testAuth';
import { isRTL, t, type Language } from '../../src/i18n';
import { theme, spacing, radius, typography, themedStyles } from '../../src/theme';
import { Card, Header, OfflineBanner, PrimaryButton, Screen, SecondaryButton, StateView } from '../../src/components/ui';
import { QuantityStepper, Stepper } from '../../src/components/stepper';
import { idempotencyKey } from '../../src/workflow';
import { enqueueGrn, initializeOutbox } from '../../src/sync/offlineQueue';

const STEPS = ['Order', 'Count', 'Discrepancy', 'Review', 'Submit'];

type LineDraft = { accepted: number; rejected: number; reason: string };

/** Receiving flow — count lines, record discrepancies, one idempotent GRN. */
export default function ReceivingFlowScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ orderId: string }>();
  const orderId = params.orderId ?? '';
  const { isLoaded, isSignedIn, getToken } = useHovinAuth();
  const [lang, setLang] = useState<Language>('en');
  const [step, setStep] = useState(0);
  const [context, setContext] = useState<ReceiptContext | null>(null);
  const [lines, setLines] = useState<Record<string, LineDraft>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [tenantId, setTenantId] = useState<string | null>(null);

  const rtl = isRTL(lang);
  const origin = useMemo(() => resolveOrigin(), []);
  const api = useMemo(() => (origin.ok ? createHovinClient(getToken) : null), [getToken, origin]);

  const load = useCallback(async () => {
    if (!api) return;
    try {
      const [receiptContext, ctx] = await Promise.all([api.receiptContext(orderId), api.context().catch(() => null)]);
      setContext(receiptContext);
      setTenantId(ctx?.user.tenantId ?? null);
      const initial: Record<string, LineDraft> = {};
      for (const item of receiptContext.order.items) {
        initial[item.id] = { accepted: item.remainingQuantity, rejected: 0, reason: '' };
      }
      setLines(initial);
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, [api, orderId]);

  useEffect(() => {
    if (isSignedIn && isLoaded) {
      const timer = setTimeout(() => void load(), 0);
      return () => clearTimeout(timer);
    }
  }, [isLoaded, isSignedIn, load]);

  function update(lineId: string, patch: Partial<LineDraft>) {
    setLines((current) => ({ ...current, [lineId]: { ...current[lineId], ...patch } }));
  }

  function buildSubmission(): ReceiptSubmission | { error: string } {
    if (!context) return { error: 'RECEIPT_CONTEXT_UNAVAILABLE' };
    const items = context.order.items.map((item) => {
      const draft = lines[item.id] ?? { accepted: item.remainingQuantity, rejected: 0, reason: '' };
      const accepted = Math.max(0, Math.min(draft.accepted, item.remainingQuantity));
      const rejected = Math.max(0, Math.min(draft.rejected, item.remainingQuantity - accepted));
      return {
        orderItemId: item.id,
        receivedQuantity: accepted + rejected,
        acceptedQuantity: accepted,
        rejectionReason: rejected > 0 ? draft.reason || 'DAMAGED' : null,
        conditionNotes: draft.reason || null,
      };
    });
    return { orderId, lines: items, evidenceUrls: [] };
  }

  async function submit() {
    if (!api || !context) return;
    const submission = buildSubmission();
    if ('error' in submission) {
      setError(submission.error);
      return;
    }
    const key = idempotencyKey('hovin-grn', () => Crypto.randomUUID());
    setSubmitting(true);
    setError(null);
    try {
      const result = await api.submitReceipt(submission, key);
      setConfirmed(result.grn.grnNumber);
      setStep(STEPS.length - 1);
    } catch (err) {
      const code = err instanceof HovinApiError ? err.code : 'GRN_FAILED';
      // Retryable network failure → durable outbox with the same idempotency key.
      if (code !== 'GRN_REJECTED' && code !== 'RECEIPT_CONTEXT_UNAVAILABLE') {
        try {
          const db = await SQLite.openDatabaseAsync('hovin-receiving.db');
          await initializeOutbox(db);
          await enqueueGrn(db, tenantId ?? '', key, submission);
        } catch {
          // Storage failure must never masquerade as a recorded receipt.
        }
      }
      setError(code);
    } finally {
      setSubmitting(false);
    }
  }

  if (!context) {
    return (
      <Screen>
        <Header title={t(lang, 'receiving')} rtl={rtl} onBack={() => router.back()} />
        {offline ? (
          <Card>
            <OfflineBanner label={t(lang, 'offline')} />
            <StateView kind="error" title={t(lang, 'error')} onRetry={() => void load()} rtl={rtl} />
          </Card>
        ) : (
          <StateView kind="loading" title={t(lang, 'loading')} rtl={rtl} />
        )}
      </Screen>
    );
  }

  if (confirmed) {
    return (
      <Screen>
        <Header title={t(lang, 'receiving')} rtl={rtl} onBack={() => router.back()} />
        <Card>
          <View style={styles.confirmBadge}>
            <Text style={styles.confirmBadgeText}>{rtl ? 'مؤكد' : 'Confirmed'}</Text>
          </View>
          <Text style={styles.confirmTitle}>{rtl ? 'تم تسجيل الاستلام' : 'Receipt recorded'}</Text>
          <Text style={styles.confirmMeta}>
            {context.order.orderNumber} · {confirmed}
          </Text>
          <PrimaryButton label={rtl ? 'العودة إلى الاستلام' : 'Back to receiving'} onPress={() => router.replace('/receiving')} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen scroll={false}>
      <Header
        title={context.order.orderNumber}
        subtitle={context.order.status}
        rtl={rtl}
        onBack={() => (step === 0 ? router.back() : setStep((value) => Math.max(value - 1, 0)))}
        right={
          <Pressable accessibilityRole="button" onPress={() => setLang(lang === 'en' ? 'ar' : 'en')} style={styles.langButton}>
            <Text style={styles.langText}>{rtl ? 'EN' : 'العربية'}</Text>
          </Pressable>
        }
      />

      <View style={styles.stepperWrap}>
        <Stepper steps={STEPS} current={step} rtl={rtl} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {step === 0 ? (
          <Card>
            <Text style={styles.stepTitle}>{rtl ? 'الطلب المصرّح به' : 'Authorized order'}</Text>
            <Text style={styles.orderMeta}>
              {context.order.orderNumber} · {context.order.status}
            </Text>
            {!context.order.canRecordReceipt ? (
              <Text style={styles.warningText}>{rtl ? 'لا يمكن تسجيل الاستلام لهذه الحالة.' : 'A receipt cannot be recorded for this state.'}</Text>
            ) : null}
          </Card>
        ) : null}

        {step === 1 ? (
          <Card>
            <Text style={styles.stepTitle}>{rtl ? 'عدّ كل بند' : 'Count each line'}</Text>
            {context.order.items.map((item) => {
              const draft = lines[item.id] ?? { accepted: item.remainingQuantity, rejected: 0, reason: '' };
              return (
                <View key={item.id} style={styles.line}>
                  <View style={styles.lineCopy}>
                    <Text style={styles.lineName}>{item.product.name}</Text>
                    <Text style={styles.lineMeta}>
                      {item.product.sku ?? ''} · {item.remainingQuantity} {rtl ? 'متبقٍ' : 'remaining'}
                    </Text>
                  </View>
                  <View style={styles.lineControls}>
                    <Text style={styles.lineLabel}>{rtl ? 'مقبول' : 'Accepted'}</Text>
                    <QuantityStepper value={draft.accepted} onChange={(value) => update(item.id, { accepted: value })} min={0} max={item.remainingQuantity} rtl={rtl} />
                    <Text style={styles.lineLabel}>{rtl ? 'مرفوض' : 'Rejected'}</Text>
                    <QuantityStepper value={draft.rejected} onChange={(value) => update(item.id, { rejected: value })} min={0} max={item.remainingQuantity - draft.accepted} rtl={rtl} />
                  </View>
                </View>
              );
            })}
          </Card>
        ) : null}

        {step === 2 ? (
          <Card>
            <Text style={styles.stepTitle}>{rtl ? 'سبب الاختلاف' : 'Discrepancy reason'}</Text>
            {context.order.items.map((item) => {
              const draft = lines[item.id] ?? { accepted: item.remainingQuantity, rejected: 0, reason: '' };
              return (
                <View key={item.id} style={styles.line}>
                  <Text style={styles.lineName}>{item.product.name}</Text>
                  <Text style={styles.lineMeta}>
                    {draft.rejected} {rtl ? 'مرفوض' : 'rejected'}
                  </Text>
                  <ReasonOptions
                    value={draft.reason}
                    onChange={(reason) => update(item.id, { reason })}
                    rtl={rtl}
                  />
                </View>
              );
            })}
          </Card>
        ) : null}

        {step === 3 ? (
          <Card>
            <Text style={styles.stepTitle}>{rtl ? 'المراجعة' : 'Review'}</Text>
            {context.order.items.map((item) => {
              const draft = lines[item.id] ?? { accepted: item.remainingQuantity, rejected: 0, reason: '' };
              return (
                <View key={item.id} style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>{item.product.name}</Text>
                  <Text style={styles.reviewValue}>
                    {draft.accepted} ✓ · {draft.rejected} ✕
                  </Text>
                </View>
              );
            })}
            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
          </Card>
        ) : null}

        {step === 4 ? (
          <Card>
            <Text style={styles.stepTitle}>{rtl ? 'إرسال سجل الاستلام' : 'Submit receipt'}</Text>
            <Text style={styles.submitBody}>
              {rtl
                ? 'يُرسل سجل استلام واحد بمفتاح عدم تكرار. لا تُعرض أي نتيجة قبل تأكيد الخادم.'
                : 'One receipt is sent with an idempotency key. No result is shown before the server confirms.'}
            </Text>
            <PrimaryButton label={submitting ? t(lang, 'sending') : t(lang, 'receive')} onPress={() => void submit()} loading={submitting} />
          </Card>
        ) : null}

        <View style={styles.navRow}>
          {step > 0 && step < STEPS.length - 1 ? (
            <SecondaryButton label={rtl ? 'السابق' : 'Back'} onPress={() => setStep((value) => Math.max(value - 1, 0))} />
          ) : null}
          {step < STEPS.length - 2 ? (
            <PrimaryButton label={rtl ? 'التالي' : 'Next'} onPress={() => setStep((value) => Math.min(value + 1, STEPS.length - 2))} />
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}

function ReasonOptions({ value, onChange, rtl }: { value: string; onChange: (value: string) => void; rtl: boolean }) {
  const reasons = [
    { key: 'DAMAGED', label: rtl ? 'تالف' : 'Damaged' },
    { key: 'SHORT', label: rtl ? 'ناقص' : 'Short' },
    { key: 'WRONG_ITEM', label: rtl ? 'صنف خاطئ' : 'Wrong item' },
    { key: 'QUALITY', label: rtl ? 'جودة غير مطابقة' : 'Quality' },
  ];
  return (
    <View style={styles.reasonRow}>
      {reasons.map((reason) => (
        <Pressable
          key={reason.key}
          accessibilityRole="button"
          accessibilityState={{ selected: value === reason.key }}
          onPress={() => onChange(value === reason.key ? '' : reason.key)}
          style={[styles.reasonChip, value === reason.key && styles.reasonChipActive]}
        >
          <Text style={[styles.reasonChipText, value === reason.key && styles.reasonChipTextActive]}>{reason.label}</Text>
        </Pressable>
      ))}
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
  stepTitle: { color: theme.ink, fontSize: typography.section.fontSize, lineHeight: typography.section.lineHeight },
  orderMeta: { color: theme.muted, fontSize: typography.meta.fontSize, marginTop: 2 },
  warningText: { color: theme.warning, fontSize: typography.meta.fontSize, marginTop: spacing.sm },
  line: { paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: theme.border, gap: spacing.sm },
  lineCopy: { gap: 2 },
  lineName: { color: theme.ink, fontSize: 14 },
  lineMeta: { color: theme.muted, fontSize: 12 },
  lineControls: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  lineLabel: { color: theme.muted, fontSize: 11 },
  reasonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  reasonChip: {
    minHeight: 34,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: theme.borderStrong,
    backgroundColor: theme.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reasonChipActive: { backgroundColor: theme.cobaltSoft, borderColor: theme.cobalt },
  reasonChipText: { color: theme.ink, fontSize: 12 },
  reasonChipTextActive: { color: theme.cobalt },
  reviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  reviewLabel: { color: theme.muted, fontSize: typography.body.fontSize, flexShrink: 1 },
  reviewValue: { color: theme.ink, fontSize: typography.body.fontSize },
  submitBody: { color: theme.muted, fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight },
  errorBox: { backgroundColor: theme.dangerSoft, borderRadius: radius.sm, padding: spacing.md },
  errorText: { color: theme.danger, fontSize: typography.meta.fontSize },
  navRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  confirmBadge: { alignSelf: 'flex-start', backgroundColor: theme.successSoft, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 4 },
  confirmBadgeText: { color: theme.success, fontSize: 12 },
  confirmTitle: { color: theme.ink, fontSize: typography.section.fontSize, lineHeight: typography.section.lineHeight },
  confirmMeta: { color: theme.muted, fontSize: typography.meta.fontSize, marginTop: 2 },
})));
