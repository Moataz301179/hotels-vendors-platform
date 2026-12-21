import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Crypto from "expo-crypto";
import { confirmPulse } from "../../src/feedback/haptic";
import { HovinApiError, isRetryableReceiptFailure, type ReceiptContext, type ReceiptSubmission } from "../../src/api/hovin";
import { deleteDraft, enqueueGrn, readDraft, saveDraft } from "../../src/sync/offlineQueue";
import { useLocale } from "../../src/i18n";
import { usePhoneContext } from "../../src/session/usePhone";
import { ReceiveSurface } from "../../src/screens/surfaces";
import { Button, ScreenState, T } from "../../src/components/ui";
import { colors } from "../../src/theme";

type LineDraft = { received: string; accepted: string; reason: string; notes: string; batchNumber: string; expiryDate: string; temperatureC: string };

function openLines(loaded: ReceiptContext): Record<string, LineDraft> {
  return Object.fromEntries(loaded.order.items.map((item) => [item.id, {
    received: String(item.remainingQuantity),
    accepted: String(item.remainingQuantity),
    reason: "",
    notes: "",
    batchNumber: "",
    expiryDate: "",
    temperatureC: "",
  }]));
}
type StoredDraft = { lines: Record<string, LineDraft>; photoUri: string | null; idempotencyKey: string; ambientTemperatureC?: string; receivedLatitude?: number; receivedLongitude?: number; receivedLocationAccuracyM?: number; receivedLocationAt?: string };

export default function Receive() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const phone = usePhoneContext();
  const { t } = useLocale();
  const camera = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [context, setContext] = useState<ReceiptContext | null>(null);
  const [lines, setLines] = useState<Record<string, LineDraft>>({});
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [ambientTemperatureC, setAmbientTemperatureC] = useState("");
  const [gpsStamp, setGpsStamp] = useState<{ lat: number; lng: number; acc: number; capturedAt: string } | null>(null);
  const [locationNote, setLocationNote] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scanMode, setScanMode] = useState(false);
  const scanLocked = useRef(false);
  const [note, setNote] = useState<string | undefined>();
  const [phase, setPhase] = useState<"loading" | "ready" | "offline" | "error">("loading");
  const [key, setKey] = useState(() => Crypto.randomUUID());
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
        setAmbientTemperatureC(stored.ambientTemperatureC ?? "");
        setGpsStamp(stored.receivedLatitude != null && stored.receivedLongitude != null ? { lat: stored.receivedLatitude, lng: stored.receivedLongitude, acc: stored.receivedLocationAccuracyM ?? 0, capturedAt: stored.receivedLocationAt ?? new Date().toISOString() } : null);
        setKey(stored.idempotencyKey);
      }
      try {
        const loaded = await phone.client().receiptContext(orderId);
        if (cancelled) return;
        setContext(loaded);
        setLines((current) => {
          const next = { ...current };
          for (const item of loaded.order.items) {
            next[item.id] ??= { received: String(item.remainingQuantity), accepted: String(item.remainingQuantity), reason: "", notes: "", batchNumber: "", expiryDate: "", temperatureC: "" };
          }
          return next;
        });
        setPhase("ready");
      } catch (error) {
        if (!cancelled) setPhase(isRetryableReceiptFailure(error) || (error instanceof HovinApiError && error.status === 0) ? "offline" : "error");
      }
    })();
    return () => { cancelled = true; };
  }, [orderId, phone.database, phone.accountId, phone.client]);

  useEffect(() => {
    if (!phone.database || !phone.accountId || !orderId || phase !== "ready") return;
    void saveDraft(phone.database, phone.accountId, `receipt:${orderId}`, { lines, photoUri, idempotencyKey: key, ambientTemperatureC, ...(gpsStamp ? { receivedLatitude: gpsStamp.lat, receivedLongitude: gpsStamp.lng, receivedLocationAccuracyM: gpsStamp.acc, receivedLocationAt: gpsStamp.capturedAt } : {}) } satisfies StoredDraft);
  }, [lines, photoUri, key, ambientTemperatureC, gpsStamp, orderId, phase, phone.database, phone.accountId]);

  if (!phone.home?.plan.capabilities.includes("receive")) return <ScreenState title={t("state.error")} />;
  if (phase === "offline") return <ScreenState title={t("state.offline")} />;
  if (!context || !orderId) return <ScreenState title={phase === "error" ? t("state.error") : t("state.loading")} />;

  const payload = (): ReceiptSubmission => ({
    orderId,
    lines: context.order.items.map((item) => ({
      orderItemId: item.id,
      receivedQuantity: Number(lines[item.id]?.received ?? 0),
      acceptedQuantity: Number(lines[item.id]?.accepted ?? 0),
      rejectionReason: lines[item.id]?.reason || null,
      conditionNotes: lines[item.id]?.notes || null,
      batchNumber: lines[item.id]?.batchNumber || null,
      expiryDate: lines[item.id]?.expiryDate || null,
      temperatureC: lines[item.id]?.temperatureC === "" ? null : Number(lines[item.id]?.temperatureC),
    })),
    evidenceUrls: [],
    ambientTemperatureC: ambientTemperatureC === "" ? null : Number(ambientTemperatureC),
    receivedLatitude: gpsStamp?.lat ?? null,
    receivedLongitude: gpsStamp?.lng ?? null,
    receivedLocationAccuracyM: gpsStamp?.acc ?? null,
    receivedLocationAt: gpsStamp?.capturedAt ?? null,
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
            setNote(isDeliveryCode ? `${t("receive.code.scanned")}: ${data}` : `${t("receive.item.scanned")}: ${data}`);
            setScanMode(false);
            setCameraOpen(false);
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
      note={note ?? locationNote}
      ambientTemperatureC={ambientTemperatureC}
      onAmbientTemperature={setAmbientTemperatureC}
      gpsStampText={gpsStamp ? `${gpsStamp.lat.toFixed(5)}, ${gpsStamp.lng.toFixed(5)} (±${Math.round(gpsStamp.acc)}m)` : null}
      onCaptureGps={() => {
        setLocationNote("");
        void (async () => {
          try {
            const Location = await import("expo-location");
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== "granted") { setLocationNote("Location permission is required to stamp this delivery."); return; }
            const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
            setGpsStamp({ lat: position.coords.latitude, lng: position.coords.longitude, acc: position.coords.accuracy ?? 0, capturedAt: new Date().toISOString() });
          } catch {
            setLocationNote("Location could not be captured. Try again before recording the receipt.");
          }
        })();
      }}
      lines={context.order.items.map((item) => ({
        id: item.id,
        name: item.product.name,
        remaining: item.remainingQuantity,
        received: lines[item.id]?.received ?? "",
        accepted: lines[item.id]?.accepted ?? "",
        reason: lines[item.id]?.reason ?? "",
        notes: lines[item.id]?.notes ?? "",
        batchNumber: lines[item.id]?.batchNumber ?? "",
        expiryDate: lines[item.id]?.expiryDate ?? "",
        temperatureC: lines[item.id]?.temperatureC ?? "",
        requiresTemperature: item.requiresTemperature === true,
        temperatureRequirement: item.temperatureRequirement ?? null,
      }))}
      onChange={(id, field, value) => setLines((current) => ({ ...current, [id]: { ...(current[id] ?? { received: "", accepted: "", reason: "", notes: "", batchNumber: "", expiryDate: "", temperatureC: "" }), [field]: value } }))}
      onPhoto={() => {
        if (!permission?.granted) {
          void requestPermission();
          return;
        }
        setCameraOpen(true);
      }}
      onSubmit={() => {
        if (busy.current) return;
        if (!gpsStamp) { setLocationNote("Capture the delivery location before recording the receipt."); return; }
        if (!photoUri) { setNote("Photograph the delivered goods before recording the receipt."); return; }
        busy.current = true;
        const body = payload();
        const submittedKey = key;
        const tenantId = phone.home?.account.tenantId;
        void (async () => {
          let evidenceFileIds: string[] = [];
          try {
            if (photoUri) {
              const uploaded = await phone.client().uploadReceiptPhoto({ uri: photoUri, name: "receipt.jpg", type: "image/jpeg" });
              evidenceFileIds = [uploaded.id];
            }
            const submission = { ...body, evidenceFileIds };
            await phone.client().submitReceipt(submission, submittedKey);
            confirmPulse();
            if (phone.database && phone.accountId && orderId) await deleteDraft(phone.database, phone.accountId, `receipt:${orderId}`);
            setPhotoUri(null);
            setGpsStamp(null);
            setAmbientTemperatureC("");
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
            if (retryable && phone.database && tenantId) {
              // Queue the receipt with whatever evidence was already uploaded,
              // so a network failure after a successful photo upload does not
              // discard the receiver's work.
              await enqueueGrn(phone.database, tenantId, submittedKey, { ...body, evidenceFileIds });
              setNote(t("receive.queued"));
              return;
            }
            setNote(error instanceof HovinApiError ? error.message : t("state.error"));
          } finally {
            busy.current = false;
          }
        })();
      }}
    />
  );
}
