import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "expo-router";
import * as Crypto from "expo-crypto";
import { hrefForProposal, hrefForTask } from "../../src/navigation/openWork";
import { usePhoneContext } from "../../src/session/usePhone";
import { HomeSurface } from "../../src/screens/surfaces";
import { addLine, rfqIdempotencyKey, type CartLine } from "../../src/screens/cart-model";
import { readDraft, saveDraft } from "../../src/sync/offlineQueue";
import { HovinApiError, type ReorderSuggestion } from "../../src/api/hovin";
import { useLocale } from "../../src/i18n";

const CART_DRAFT_KEY = "cart:draft";

export default function Today() {
  const phone = usePhoneContext();
  const router = useRouter();
  const { t } = useLocale();
  const [reorder, setReorder] = useState<ReorderSuggestion[] | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [rfqBusyProductId, setRfqBusyProductId] = useState<string | null>(null);
  const [rfqNote, setRfqNote] = useState<string | undefined>();
  const pendingKey = useRef<{ scope: string; key: string } | null>(null);

  useEffect(() => {
    let active = true;
    phone.client()
      .reorder()
      .then((result) => { if (active) setReorder(result.suggestions); })
      .catch(() => { if (active) setReorder(null); });
    return () => { active = false; };
  }, [phone.client]);

  useEffect(() => {
    void (async () => {
      if (!phone.database || !phone.accountId) return;
      try {
        const stored = await readDraft<CartLine[]>(phone.database, phone.accountId, CART_DRAFT_KEY);
        setCartCount(Array.isArray(stored) ? stored.length : 0);
      } catch {
        setCartCount(0);
      }
    })();
  }, [phone.database, phone.accountId]);

  const stageCart = useCallback((productId: string, name: string, unit: string, quantity: number) => {
    if (!phone.database || !phone.accountId) return;
    const db = phone.database;
    const accountId = phone.accountId;
    void (async () => {
      try {
        const stored = (await readDraft<CartLine[]>(db, accountId, CART_DRAFT_KEY)) ?? [];
        const merged = addLine(Array.isArray(stored) ? stored : [], { productId, name, quantity, unit });
        await saveDraft(db, accountId, CART_DRAFT_KEY, merged);
        setCartCount(merged.length);
      } catch {
        setCartCount(0);
      }
    })();
  }, [phone.database, phone.accountId]);

  const sendRfq = useCallback((productId: string, _name: string, _unit: string, quantity: number) => {
    const scope = `${productId}:${quantity}`;
    if (pendingKey.current?.scope !== scope) {
      pendingKey.current = { scope, key: rfqIdempotencyKey(productId, quantity, Crypto.randomUUID()) };
    }
    setRfqBusyProductId(productId);
    setRfqNote(undefined);
    void phone.client().createRfq(productId, quantity, pendingKey.current.key)
      .then(() => {
        pendingKey.current = null;
        phone.refresh().catch(() => undefined);
      })
      .catch((error: unknown) => {
        setRfqNote(error instanceof HovinApiError ? error.message : t("cart.error.sending"));
      })
      .finally(() => setRfqBusyProductId(null));
  }, [phone.client, phone.refresh, t]);

  if (!phone.home) return null;
  const canCount = phone.home.plan.capabilities.includes("receive");
  const canUseFunding = phone.home.account.platformRole === "HOTEL" || phone.home.account.platformRole === "SUPPLIER";
  return (
    <HomeSurface
      home={phone.home}
      reorder={reorder}
      onSendRfq={sendRfq}
      onStageCart={stageCart}
      rfqBusyProductId={rfqBusyProductId}
      queued={phone.queued}
      refreshing={phone.refreshing}
      onRefresh={() => void phone.refresh()}
      onOpenProposal={(proposal) => {
        const href = hrefForProposal(proposal);
        if (href) router.push(href);
      }}
      onOpenTask={(task) => {
        const href = hrefForTask(task);
        if (href) router.push(href);
      }}
      onOpenCatalog={() => router.push("/catalog")}
      onOpenStock={() => router.push("/stock")}
      onOpenAssistant={() => router.push("/assistant")}
      onOpenCount={canCount ? () => router.push("/count") : undefined}
      onOpenFunding={canUseFunding ? () => router.push("/funding-task") : undefined}
    />
  );
}
