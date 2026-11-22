import { useAuth, useClerk, useUser } from "@clerk/expo";
import * as SQLite from "expo-sqlite";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createHovinClient, HovinApiError, isRetryableReceiptFailure, resolveOrigin, type PhoneHome } from "../api/hovin";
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
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const origin = useMemo(() => resolveOrigin(), []);
  const [database, setDatabase] = useState<SQLite.SQLiteDatabase | null>(null);
  const [home, setHome] = useState<PhoneHome | null>(null);
  const [phase, setPhase] = useState<PhonePhase>("loading");
  const [refreshing, setRefreshing] = useState(false);
  const [queued, setQueued] = useState(0);
  const accountId = user?.id ?? null;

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
    if (!isSignedIn) return;
    if (!origin.ok) {
      setPhase("config");
      return;
    }
    setRefreshing(true);
    try {
      const api = createHovinClient(getToken);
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
  }, [database, getToken, isSignedIn, origin.ok]);

  useEffect(() => {
    if (isLoaded && isSignedIn && database) void refresh();
  }, [database, isLoaded, isSignedIn, refresh]);

  const client = useCallback(() => createHovinClient(getToken), [getToken]);

  return {
    isLoaded,
    isSignedIn,
    home,
    phase,
    refreshing,
    refresh,
    queued,
    origin,
    database,
    accountId,
    client,
    signOut,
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

