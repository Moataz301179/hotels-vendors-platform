import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Crypto from "expo-crypto";
import { confirmPulse } from "../../src/feedback/haptic";
import { HovinApiError, isRetryableReceiptFailure, type ReceiptContext, type ReceiptSubmission } from "../../src/api/hovin";
import { deleteDraft, enqueueGrn, readDraft, saveDraft } from "../../src/sync/offlineQueue";
import { encodeQueuedReceipt } from "../../src/sync/photoReceiptPayload";
import { useLocale } from "../../src/i18n";
import { usePhoneContext } from "../../src/session/usePhone";
import { ReceiveSurface } from "../../src/screens/surfaces";
import { Button, ScreenState, T } from "../../src/components/ui";
import { colors } from "../../src/theme";

type LineDraft = { received: string; accepted: string; reason: string; notes: string };

function openLines(loaded: ReceiptContext): Record<string, LineDraft> {
  return Object.fromEntries(loaded.order.items.map((item) => [item.id, {
    received: String(item.remainingQuantity),
    accepted: String(item.remainingQuantity),
    reason: "",
    notes: "",
  }]));
}
type StoredDraft = { lines: Record<string, LineDraft>; photoUri: string | null; idempotencyKey: string };

export default function Receive() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const phone = usePhoneContext();
  const { t } = useLocale();
  const camera = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [context, setContext] = useState<ReceiptContext | null>(null);
  const [lines, setLines] = useState<Record<string, LineDraft>>({});
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scanMode, setScanMode] = useState(false);
  const scanLocked = useRef(false);
  const [note, setNote] = useState<string | undefined>();
  const [phase, setPhase] = useState<"loading" | "ready" | "offline" | "error">("loading");
  const [key, setKey] = useState(() => Crypto.randomUUID());
  const [queued, setQueued] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const busy = useRef(false);

  useEffect(() => {
    if (!orderId || !phone.database || !phone.accountId) return;
    let cancelled = false;
    void (async () => {
      const stored = await readDraft<StoredDraft>(phone.database!, phone.accountId!, `receipt:${orderId}`);
      if (cancelled) return;
      if (stored) {
        setLines(stored.lines);
        setPhotoUri(stored.photoUri);
        setKey(stored.idempotencyKey);
      }
      try {
        const loaded = await phone.client().receiptContext(orderId);
        if (cancelled) return;
        setContext(loaded);
        setLines((current) => {
          const next = { ...current };
          for (const item of loaded.order.items) {
            next[item.id] ??= { received: String(item.remainingQuantity), accepted: String(item.remainingQuantity), reason: "", notes: "" };
          }
          return next;
        });
        setPhase("ready");
      } catch (error) {
        if (!cancelled) setPhase(isRetryableReceiptFailure(error) || (error instanceof HovinApiError && error.status === 0) ? "offline" : "error");
      }
    })();
    return () => { cancelled = true; };
  }, [orderId, phone.database, phone.accountId, phone.client, reloadNonce]);

  useEffect(() => {
    if (!phone.database || !phone.accountId || !orderId || phase !== "ready") return;
    void saveDraft(phone.database, phone.accountId, `receipt:${orderId}`, { lines, photoUri, idempotencyKey: key } satisfies StoredDraft);
  }, [lines, photoUri, key, orderId, phase, phone.database, phone.accountId]);

  const retryContext = () => {
    setPhase("loading");
    setReloadNonce((value) => value + 1);
    void phone.refresh();
  };

  if (!phone.home?.plan.capabilities.includes("receive")) return <ScreenState title={t("state.error")} />;
  if (phase === "offline") {
    return <ScreenState title={t("state.offline")} action={t("action.retry")} onPress={retryContext} />;
  }
  if (!context || !orderId) return <ScreenState title={phase === "error" ? t("state.error") : t("state.loading")} action={phase === "error" ? t("action.retry") : undefined} onPress={phase === "error" ? retryContext : undefined} />;

  const payload = (): ReceiptSubmission => ({
    orderId,
    lines: context.order.items.map((item) => ({
      orderItemId: item.id,
      receivedQuantity: Number(lines[item.id]?.received ?? 0),
      acceptedQuantity: Number(lines[item.id]?.accepted ?? 0),
      rejectionReason: lines[item.id]?.reason || null,
      conditionNotes: lines[item.id]?.notes || null,
    })),
    evidenceUrls: [],
  });

  if (cameraOpen) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.chrome }}>
        <CameraView
          ref={camera}
          style={{ flex: 1 }}
          facing="back"
          barcodeScannerSettings={scanMode ? { barcodeTypes: ["qr", "code128", "ean13", "code39"] } : undefined}
          onBarcodeScanned={scanMode ? (event) => {
            if (scanLocked.current) return;
            const data = event?.data?.trim();
            if (!data) return;
            scanLocked.current = true;
            const isDeliveryCode = /^\d{6}$/.test(data);
            setScanMode(false);
            setCameraOpen(false);
            if (isDeliveryCode) {
              setNote(`${t("receive.code.scanned")}: ${data}`);
              // The server matches the code against this order and tenant and
              // records the confirmation. A local note alone would be evidence
              // of nothing.
              void phone.client().confirmDeliveryCode(orderId, data)
                .then(() => setNote(t("receive.code.confirmed")))
                .catch((error: unknown) => setNote(error instanceof HovinApiError ? error.message : t("state.error")));
            } else {
              setNote(`${t("receive.item.scanned")}: ${data}`);
            }
            setTimeout(() => { scanLocked.current = false; }, 800);
          } : undefined}
        />
        {scanMode ? (
          <View style={{ padding: 16, backgroundColor: colors.paper }}>
            <T kind="caption" tone="muted">{t("receive.scan.hint")}</T>
          </View>
        ) : null}
        <View style={{ padding: 16, gap: 8, backgroundColor: colors.paper }}>
          {scanMode ? (
            <Button label={t("receive.scan.back")} tone="quiet" onPress={() => setScanMode(false)} />
          ) : (
            <>
              <Button label={t("receive.photo")} onPress={() => {
                void camera.current?.takePictureAsync({ quality: 0.7 }).then((shot) => {
                  if (shot?.uri) {
                    setPhotoUri(shot.uri);
                    setCameraOpen(false);
                  }
                });
              }} />
              <Button label={t("receive.scan")} tone="blue" onPress={() => setScanMode(true)} />
            </>
          )}
          <Button label={t("action.retry")} tone="quiet" onPress={() => { setScanMode(false); setCameraOpen(false); }} />
        </View>
      </View>
    );
  }

  return (
    <ReceiveSurface
      orderNumber={context.order.orderNumber}
      photoReady={Boolean(photoUri)}
      note={note}
      lines={context.order.items.map((item) => ({
        id: item.id,
        name: item.product.name,
        remaining: item.remainingQuantity,
        received: lines[item.id]?.received ?? "",
        accepted: lines[item.id]?.accepted ?? "",
        reason: lines[item.id]?.reason ?? "",
        notes: lines[item.id]?.notes ?? "",
      }))}
      onChange={(id, field, value) => setLines((current) => ({ ...current, [id]: { ...(current[id] ?? { received: "", accepted: "", reason: "", notes: "" }), [field]: value } }))}
      onPhoto={() => {
        if (!permission?.granted) {
          void requestPermission();
          return;
        }
        setCameraOpen(true);
      }}
      onSubmit={() => {
        if (busy.current) return;
        busy.current = true;
        const body = payload();
        const submittedKey = key;
        const heldPhoto = photoUri;
        const tenantId = phone.home?.account.tenantId;
        void (async () => {
          let evidenceFileIds: string[] = [];
          try {
            if (heldPhoto) {
              const uploaded = await phone.client().uploadReceiptPhoto({ uri: heldPhoto, name: "receipt.jpg", type: "image/jpeg" });
              evidenceFileIds = [uploaded.id];
            }
            await phone.client().submitReceipt({ ...body, evidenceFileIds }, submittedKey);
            confirmPulse();
            if (phone.database && phone.accountId && orderId) {
              try {
                await deleteDraft(phone.database, phone.accountId, `receipt:${orderId}`);
              } catch {
                // Best effort: a surviving draft cannot create a second GRN.
              }
            }
            setQueued(false);
            setPhotoUri(null);
            setKey(Crypto.randomUUID());
            setNote(t("receive.saved"));
            try {
              const loaded = await phone.client().receiptContext(orderId);
              setContext(loaded);
              setLines(openLines(loaded));
            } catch {
              setLines({});
            }
          } catch (error) {
            const retryable = isRetryableReceiptFailure(error) || (error instanceof HovinApiError && error.status === 0);
            // A photo never disqualifies the queue. Carry either the server
            // file ids (upload completed) or the local URI (upload failed),
            // always under the same idempotency key, so flush can finish it.
            if (retryable && phone.database && tenantId) {
              try {
                await enqueueGrn(
                  phone.database,
                  tenantId,
                  submittedKey,
                  encodeQueuedReceipt({ ...body, evidenceFileIds }, heldPhoto),
                );
                setQueued(true);
                setNote(t("receive.queued"));
                return;
              } catch {
                // Fall through to the honest error note below.
              }
            }
            setNote(error instanceof HovinApiError ? error.message : t("state.error"));
          } finally {
            busy.current = false;
          }
        })();
      }}
      onRetry={queued ? () => { if (!busy.current) void phone.refresh(); } : undefined}
    />
  );
}
