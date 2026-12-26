import { useCallback, useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HovinApiError, type CatalogProduct } from "../../src/api/hovin";
import { useLocale } from "../../src/i18n";
import { usePhoneContext } from "../../src/session/usePhone";
import {
  addLine,
  clearLines,
  convertToRfqs,
  removeLine,
  rfqIdempotencyKey,
  type CartLine,
} from "../../src/screens/cart-model";
import { Button, Notice, ScreenState, T } from "../../src/components/ui";
import { colors, space } from "../../src/theme";

const DRAFT_KEY = "cart:draft";

export default function Cart() {
  const phone = usePhoneContext();
  const { t } = useLocale();
  const insets = useSafeAreaInsets();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [note, setNote] = useState<string | undefined>();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [products, setProducts] = useState<CatalogProduct[] | null>(null);
  const [pickerQty, setPickerQty] = useState("1");
  const [pickerNote, setPickerNote] = useState<string | undefined>();
  const [pickerLoading, setPickerLoading] = useState(false);

  const loadDraft = useCallback(async () => {
    if (!phone.database || !phone.accountId) return;
    try {
      const stored = await (await import("../../src/sync/offlineQueue")).readDraft<CartLine[]>(
        phone.database,
        phone.accountId,
        DRAFT_KEY,
      );
      if (Array.isArray(stored)) setLines(stored.filter((line) => line && typeof line.productId === "string"));
      else setLines([]);
    } catch {
      setLines([]);
    }
    setLoaded(true);
  }, [phone.database, phone.accountId]);

  const persist = useCallback(async (next: CartLine[]) => {
    if (!phone.database || !phone.accountId) return;
    try {
      const offlineQueue = await import("../../src/sync/offlineQueue");
      if (next.length === 0) await offlineQueue.deleteDraft(phone.database, phone.accountId, DRAFT_KEY);
      else await offlineQueue.saveDraft(phone.database, phone.accountId, DRAFT_KEY, next);
    } catch {
      /* Draft persist is best-effort; the in-memory list survives on screen. */
    }
    setLines(next);
  }, [phone.database, phone.accountId]);

  useEffect(() => { void loadDraft(); }, [loadDraft]);

  const canCreateRfq = Boolean(
    phone.home?.permissions.includes("order:create") && phone.home?.account.platformRole === "HOTEL",
  );

  const sendOne = useCallback(async (line: CartLine) => {
    if (!canCreateRfq) { setNote(t("cart.error.noSelection")); return; }
    setBusyProductId(line.productId);
    setNote(undefined);
    try {
      const key = rfqIdempotencyKey(line.productId, line.quantity, line.stagedAt);
      const rfq = await phone.client().createRfq(line.productId, line.quantity, key);
      const remaining = lines.filter((l) => l.productId !== line.productId);
      await persist(remaining);
      phone.refresh().catch(() => undefined);
      setNote(`${t("cart.sent.line")}${rfq.idempotent ? " (idempotent)" : ""}`);
    } catch (error) {
      setNote(
        error instanceof HovinApiError
          ? `${t("cart.error.sending")}: ${error.message}`
          : t("cart.error.sending"),
      );
    } finally {
      setBusyProductId(null);
    }
  }, [canCreateRfq, lines, persist, phone, t]);

  const openPicker = useCallback(async () => {
    setPickerOpen(true);
    setPickerNote(undefined);
    setPickerLoading(true);
    try {
      const client = phone.client();
      const result = await client.catalog("");
      setProducts(result.products);
    } catch {
      setProducts(null);
      setPickerNote(t("state.offline"));
    } finally {
      setPickerLoading(false);
    }
  }, [phone, t]);

  if (!phone.home) return null;
  if (phone.home.plan.workspace !== "hotel") return <ScreenState title={t("desk.title")} />;

  const filtered = (products ?? []).filter((p) =>
    !pickerQuery ? true : `${p.name} ${p.category}`.toLowerCase().includes(pickerQuery.toLowerCase()),
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.paperDeep }} testID="screen-cart">
      <ScrollView
        contentContainerStyle={{ padding: space.lg, paddingBottom: insets.bottom + 24, gap: space.md }}
        testID="cart-scroll"
      >
        <View style={{ gap: 4 }}>
          <T kind="title">{t("cart.title")}</T>
          <T kind="caption" tone="muted">{t("cart.subtitle")}</T>
        </View>
        <Notice tone="special">{t("cart.staged.label")}</Notice>
        {note ? <T kind="label" tone="muted">{note}</T> : null}
        {!loaded ? (
          <T kind="body" tone="muted">{t("state.loading")}</T>
        ) : lines.length === 0 ? (
          <View style={{ gap: 6, paddingVertical: space.md }}>
            <T kind="body">{t("cart.empty")}</T>
            <T kind="caption" tone="muted">{t("cart.empty.hint")}</T>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            {lines.map((line) => (
              <View
                key={line.productId}
                style={{
                  flexDirection: "row", alignItems: "center", gap: 12,
                  borderRadius: 16, borderWidth: 1,
                  borderColor: colors.frame,
                  backgroundColor: colors.paperRaised, padding: 12,
                }}
                testID={`cart-line-${line.productId}`}
              >
                <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(122,78,156,0.16)" }}>
                  <Ionicons name="cube-outline" size={19} color={colors.blue} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <T kind="label">{line.name}</T>
                  <T kind="caption" tone="muted">{`${t("cart.qty")}: ${line.quantity} ${line.unit}`}</T>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => { if (busyProductId === null) void sendOne(line); }}
                  disabled={busyProductId !== null || !canCreateRfq}
                  style={({ pressed }) => ({
                    paddingHorizontal: 12, paddingVertical: 8,
                    borderRadius: 999,
                    backgroundColor: colors.blue,
                    opacity: busyProductId !== null ? 0.5 : pressed ? 0.85 : 1,
                  })}
                  testID={`cart-send-${line.productId}`}
                >
                  <T kind="caption" style={{ color: colors.onBlue, fontFamily: undefined }}>
                    {busyProductId === line.productId ? t("cart.sending") : t("cart.send")}
                  </T>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => { if (busyProductId === null) void persist(removeLine(lines, line.productId)); }}
                  disabled={busyProductId !== null}
                  style={({ pressed }) => ({ padding: 6, opacity: pressed ? 0.6 : 1 })}
                  testID={`cart-remove-${line.productId}`}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </Pressable>
              </View>
            ))}
            <Button label={t("cart.clear")} tone="quiet" onPress={() => void persist(clearLines())} testID="cart-clear" />
          </View>
        )}
        <Button
          label={t("cart.label")}
          tone="blue"
          onPress={() => void openPicker()}
          testID="cart-open-picker"
        />
      </ScrollView>

      <Modal visible={pickerOpen} transparent animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)" }} onPress={() => setPickerOpen(false)} />
        <View
          style={{
            backgroundColor: colors.paperMid, borderTopWidth: 1, borderColor: colors.frame,
            borderTopLeftRadius: 24, borderTopRightRadius: 24,
            padding: space.lg, paddingBottom: insets.bottom + space.lg, gap: space.sm,
            maxHeight: "80%",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={{ width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(122,78,156,0.16)" }}>
              <Ionicons name="cube-outline" size={18} color={colors.blue} />
            </View>
            <View style={{ flex: 1 }}>
              <T kind="headline">{t("cart.label")}</T>
              <T kind="caption" tone="muted">{t("cart.subtitle")}</T>
            </View>
          </View>
          <View
            style={{
              borderWidth: 1, borderColor: colors.frame, borderRadius: 12,
              paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.paperRaised,
            }}
          >
            <TextInput
              value={pickerQuery}
              onChangeText={setPickerQuery}
              placeholder={t("catalog.search")}
              placeholderTextColor={colors.muted}
              style={{ color: colors.ink, fontFamily: undefined, padding: 0, fontSize: 15 }}
              testID="cart-picker-search"
            />
          </View>
          {pickerNote ? <T kind="caption" tone="muted">{pickerNote}</T> : null}
          {pickerLoading && !products ? <T kind="caption" tone="muted">{t("state.loading")}</T> : null}
          <ScrollView style={{ maxHeight: 320 }} testID="cart-picker-scroll">
            {filtered.length === 0 && products ? (
              <T kind="caption" tone="muted">{t("cart.empty.hint")}</T>
            ) : null}
            {products ? filtered.slice(0, 40).map((product) => (
              <View
                key={product.id}
                style={{
                  flexDirection: "row", alignItems: "center", gap: 12,
                  borderRadius: 14, borderWidth: 1, borderColor: colors.frame,
                  backgroundColor: colors.paperRaised, padding: 10, marginBottom: 8,
                }}
                testID={`cart-picker-row-${product.id}`}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <T kind="label">{product.name}</T>
                  <T kind="caption" tone="muted">{product.unitOfMeasure}</T>
                </View>
                <View
                  style={{
                    borderWidth: 1, borderColor: colors.frame, borderRadius: 10,
                    paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.paper,
                    minWidth: 62, alignItems: "center",
                  }}
                >
                  <TextInput
                    value={pickerQty}
                    onChangeText={(next) => { setPickerQty(next); setPickerNote(undefined); }}
                    keyboardType="number-pad"
                    style={{ color: colors.ink, fontFamily: undefined, padding: 0, fontSize: 15, minWidth: 40, textAlign: "center" }}
                    testID={`cart-picker-qty-${product.id}`}
                  />
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    const amount = Number(pickerQty);
                    if (!Number.isInteger(amount) || amount < 1) { setPickerNote(t("catalog.quantity")); return; }
                    void persist(addLine(lines, { productId: product.id, name: product.name, quantity: amount, unit: product.unitOfMeasure }));
                    setPickerNote(undefined);
                  }}
                  style={({ pressed }) => ({
                    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999,
                    backgroundColor: colors.blue, opacity: pressed ? 0.85 : 1,
                  })}
                  testID={`cart-picker-add-${product.id}`}
                >
                  <T kind="caption" style={{ color: colors.onBlue }}>{t("cart.picker.add")}</T>
                </Pressable>
              </View>
            )) : null}
          </ScrollView>
          <Button label={t("catalog.sheet.close")} tone="quiet" onPress={() => setPickerOpen(false)} testID="cart-picker-close" />
        </View>
      </Modal>
    </View>
  );
}
