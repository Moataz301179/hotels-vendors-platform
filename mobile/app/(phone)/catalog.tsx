import { useCallback, useEffect, useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Crypto from "expo-crypto";
import { useRouter } from "expo-router";
import { HovinApiError, isRetryableReceiptFailure, type CatalogProduct } from "../../src/api/hovin";
import { useLocale } from "../../src/i18n";
import { useAppSession } from "../../src/session/appSession";
import { usePhoneContext } from "../../src/session/usePhone";
import { CatalogSurface } from "../../src/screens/surfaces";
import { Button, ScreenState, T } from "../../src/components/ui";
import { colors, themeTokens, space } from "../../src/theme";

export default function Catalog() {
  const phone = usePhoneContext();
  const { t } = useLocale();
  const router = useRouter();
  const { getToken } = useAppSession();
  const [query, setQuery] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [products, setProducts] = useState<CatalogProduct[] | null>(null);
  const [imageToken, setImageToken] = useState<string | null>(null);
  const [phase, setPhase] = useState<"loading" | "ready" | "offline" | "error">("loading");
  const [note, setNote] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<CatalogProduct | null>(null);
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
        setBusy(true);
        setNote(undefined);
        void phone.client().createRfq(productId, amount, Crypto.randomUUID())
          .then((result) => router.replace({ pathname: "/rfqs", params: { highlight: result.rfq.id } }))
          .catch((error: unknown) => setNote(error instanceof HovinApiError ? error.message : t("state.error")))
          .finally(() => setBusy(false));
      }}
        onOpenItem={setSelected}
      />
      <Modal visible={Boolean(selected)} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <Pressable style={{ flex: 1, backgroundColor: colors.overlay }} onPress={() => setSelected(null)} />
        <View style={{ backgroundColor: colors.paperMid, borderTopLeftRadius: 0, borderTopRightRadius: 0, padding: space.lg, gap: space.sm, borderTopWidth: 1, borderColor: colors.frame }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={{ width: 36, height: 36, borderRadius: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.iceWash }}>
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
              setBusy(true);
              setNote(undefined);
              void phone.client().createRfq(selected.id, amount, Crypto.randomUUID())
                .then((result) => { setSelected(null); router.replace({ pathname: "/rfqs", params: { highlight: result.rfq.id } }); })
                .catch((error: unknown) => setNote(error instanceof HovinApiError ? error.message : t("state.error")))
                .finally(() => setBusy(false));
            }}
          />
          <Button label={t("catalog.sheet.close")} tone="quiet" onPress={() => setSelected(null)} />
        </View>
      </Modal>
    </>
  );
}
