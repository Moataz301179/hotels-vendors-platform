import { useCallback, useEffect, useRef, useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@clerk/expo";
import * as Crypto from "expo-crypto";
import { useRouter } from "expo-router";
import { HovinApiError, isRetryableReceiptFailure, type CatalogProduct } from "../../src/api/hovin";
import { useLocale } from "../../src/i18n";
import { usePhoneContext } from "../../src/session/usePhone";
import { rfqIdempotencyKey } from "../../src/screens/cart-model";
import { CatalogSurface } from "../../src/screens/surfaces";
import { Button, ScreenState, T } from "../../src/components/ui";
import { colors, space } from "../../src/theme";

export default function Catalog() {
  const phone = usePhoneContext();
  const { t } = useLocale();
  const router = useRouter();
  const { getToken } = useAuth();
  const [query, setQuery] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [products, setProducts] = useState<CatalogProduct[] | null>(null);
  const [imageToken, setImageToken] = useState<string | null>(null);
  const [phase, setPhase] = useState<"loading" | "ready" | "offline" | "error">("loading");
  const [note, setNote] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<CatalogProduct | null>(null);
  const pendingKey = useRef<{ scope: string; key: string } | null>(null);
  const submitRfq = useCallback((productId: string, amount: number, onSuccess?: () => void) => {
    const scope = `${productId}:${amount}`;
    if (pendingKey.current?.scope !== scope) {
      pendingKey.current = { scope, key: rfqIdempotencyKey(productId, amount, Crypto.randomUUID()) };
    }
    const key = pendingKey.current.key;
    setBusy(true);
    setNote(undefined);
    void phone.client().createRfq(productId, amount, key)
      .then((result) => {
        pendingKey.current = null;
        onSuccess?.();
        router.replace({ pathname: "/rfqs", params: { highlight: result.rfq.id } });
      })
      .catch((error: unknown) => setNote(error instanceof HovinApiError ? error.message : t("state.error")))
      .finally(() => setBusy(false));
  }, [phone, router, t]);
  const load = useCallback(async (nextQuery: string) => {
    try {
      const [result, token] = await Promise.all([phone.client().catalog(nextQuery), getToken()]);
      setProducts(result.products);
      setImageToken(token);
      setPhase("ready");
    } catch (error) {
      setPhase(isRetryableReceiptFailure(error) || (error instanceof HovinApiError && error.status === 0) ? "offline" : "error");
    }
  }, [getToken, phone.client]);
  useEffect(() => { void load(query); }, [load, query]);
  if (!phone.home?.plan.capabilities.includes("catalog")) return <ScreenState title={t("state.error")} />;
  if (phase === "offline") return <ScreenState title={t("state.offline")} action={t("action.retry")} onPress={() => void load(query)} />;
  if (phase === "error" || !products) return <ScreenState title={phase === "loading" ? t("state.loading") : t("state.error")} action={phase === "error" ? t("action.retry") : undefined} onPress={() => void load(query)} />;
  return (
    <>
    <CatalogSurface
      products={products}
      imageOrigin={phone.origin.ok ? phone.origin.origin : null}
      imageToken={imageToken}
      canRequest={phone.home.permissions.includes("order:create")}
      query={query}
      onQuery={setQuery}
      quantity={quantity}
      onQuantity={setQuantity}
      busy={busy}
      note={note}
      onRequest={(productId) => {
        const amount = Number(quantity);
        if (!Number.isInteger(amount) || amount < 1) {
          setNote(t("catalog.quantity"));
          return;
        }
        submitRfq(productId, amount);
      }}
        onOpenItem={setSelected}
      />
      <Modal visible={Boolean(selected)} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)" }} onPress={() => setSelected(null)} />
        <View style={{ backgroundColor: colors.paperMid, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: space.lg, gap: space.sm, borderTopWidth: 1, borderColor: colors.frame }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={{ width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(122,78,156,0.16)" }}>
              <Ionicons name="cube-outline" size={18} color={colors.blue} />
            </View>
            <View style={{ flex: 1 }}>
              <T kind="headline">{selected?.name ?? ""}</T>
              <T kind="caption" tone="muted">{selected ? `${selected.category} · ${selected.unitOfMeasure}` : ""}</T>
            </View>
          </View>
          <T kind="caption" tone="muted">{t("catalog.anonymousShort")}</T>
          <Button
            label={t("catalog.request")}
            disabled={busy || !phone.home?.permissions.includes("order:create")}
            onPress={() => {
              if (!selected) return;
              const amount = Number(quantity);
              if (!Number.isInteger(amount) || amount < 1) { setNote(t("catalog.quantity")); return; }
              submitRfq(selected.id, amount, () => setSelected(null));
            }}
          />
          <Button label={t("catalog.sheet.close")} tone="quiet" onPress={() => setSelected(null)} />
        </View>
      </Modal>
    </>
  );
}
