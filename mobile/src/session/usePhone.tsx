import * as SQLite from "expo-sqlite";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createHovinClient, HovinApiError, isRetryableReceiptFailure, resolveOrigin, validateDevOrigin, type OriginConfigState, type PhoneHome } from "../api/hovin";
import { useAppSession } from "./appSession";
import { fieldStateAction } from "./accountField";
import {
  clearAccountFieldState,
  flushGrns,
  getOutboxSummary,
  initializeOutbox,
  readDeviceValue,
  updateGrnPayload,
  writeDeviceValue,
} from "../sync/offlineQueue";
import { decodeQueuedReceipt, encodeQueuedReceipt, resolveReceiptEvidence } from "../sync/photoReceiptPayload";
import type { PhonePhase } from "./phonePhase";

const ACCOUNT_KEY = "signed-in-account";

export function usePhone() {
  const session = useAppSession();
  const origin = useMemo<OriginConfigState>(() => {
    if (session.mode === "dev") {
      if (!session.apiOrigin) {
        return {
          ok: false,
          code: "DEV_ORIGIN_REQUIRED",
          message: "Open review sign-in and enter an API origin.",
        };
      }
      return validateDevOrigin(session.apiOrigin, { allowPrivateHttp: true });
    }
    return resolveOrigin();
  }, [session.mode, session.apiOrigin]);
  const apiOrigin = origin.ok ? origin.origin : null;
  const [database, setDatabase] = useState<SQLite.SQLiteDatabase | null>(null);
  const [home, setHome] = useState<PhoneHome | null>(null);
  const [phase, setPhase] = useState<PhonePhase>("loading");
  const [refreshing, setRefreshing] = useState(false);
  const [queued, setQueued] = useState(0);
  const accountId = session.accountId;

  useEffect(() => {
    let cancelled = false;
    void SQLite.openDatabaseAsync("hovin.db").then(async (opened) => {
      await initializeOutbox(opened);
      if (!cancelled) setDatabase(opened);
    }).catch(() => {
      if (!cancelled) setPhase("error");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!database || !accountId) return;
    let cancelled = false;
    void (async () => {
      const previous = await readDeviceValue(database, ACCOUNT_KEY);
      if (fieldStateAction(previous, accountId) === "clear") {
        await clearAccountFieldState(database);
        if (!cancelled) setHome(null);
      }
      await writeDeviceValue(database, ACCOUNT_KEY, accountId);
    })();
    return () => {
      cancelled = true;
    };
  }, [database, accountId]);

  const refresh = useCallback(async () => {
    if (!session.isSignedIn) return;
    if (!apiOrigin) {
      setPhase("config");
      return;
    }
    setRefreshing(true);
    try {
      const api = createHovinClient(session.getToken, apiOrigin);
      const next = await api.home();
      setHome(next);
      setPhase("ready");
      if (database) {
        const tenantId = next.account.tenantId;
        await flushGrns(database, tenantId, async (item, key) => {
          // Keep the same idempotency key across the upload and every submit
          // retry. If the upload succeeded but the submit did not, persist the
          // file id on the row so the next flush never uploads a second photo.
          const submission = await resolveReceiptEvidence(item.payload, async (uri) => {
            const uploaded = await api.uploadReceiptPhoto({ uri, name: "receipt.jpg", type: "image/jpeg" });
            const held = decodeQueuedReceipt(item.payload);
            await updateGrnPayload(
              database,
              tenantId,
              item.id,
              encodeQueuedReceipt({ ...held.submission, evidenceFileIds: [uploaded.id] }, null),
            );
            return uploaded.id;
          });
          await api.submitReceipt(submission, key);
        });
        const summary = await getOutboxSummary(database, tenantId);
        setQueued(summary.queued);
      }
    } catch (error) {
      const offline = isRetryableReceiptFailure(error) || (error instanceof HovinApiError && error.status === 0);
      setPhase(offline ? "offline" : "error");
    } finally {
      setRefreshing(false);
    }
  }, [database, session.getToken, session.isSignedIn, apiOrigin]);

  useEffect(() => {
    if (session.isLoaded && session.isSignedIn && database) void refresh();
  }, [database, session.isLoaded, session.isSignedIn, refresh]);

  const client = useCallback(
    () => createHovinClient(session.getToken, apiOrigin ?? undefined),
    [session.getToken, apiOrigin],
  );

  return {
    isLoaded: session.isLoaded,
    isSignedIn: session.isSignedIn,
    home,
    phase,
    refreshing,
    refresh,
    queued,
    origin,
    database,
    accountId,
    client,
    signOut: session.signOut,
  };
}

type PhoneValue = ReturnType<typeof usePhone>;
const PhoneContext = createContext<PhoneValue | null>(null);

export function PhoneProvider({ children }: { children: ReactNode }) {
  const value = usePhone();
  return <PhoneContext.Provider value={value}>{children}</PhoneContext.Provider>;
}

export function usePhoneContext() {
  const value = useContext(PhoneContext);
  if (!value) throw new Error("PhoneProvider is required");
  return value;
}

