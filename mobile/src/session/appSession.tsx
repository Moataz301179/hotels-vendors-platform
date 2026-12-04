import { useAuth, useClerk, useUser } from "@clerk/expo";
import * as SecureStore from "expo-secure-store";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { validateDevOrigin } from "../api/hovin";
import {
  DevSignInError,
  isDevRole,
  type DevRole,
  type DevSignInRequest,
  type DevSignInResult,
} from "./devSession";

export type AppSessionMode = "clerk" | "dev";

/** The single session shape every phone consumer reads. */
export type AppSessionValue = {
  isLoaded: boolean;
  isSignedIn: boolean;
  accountId: string | null;
  getToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
  mode: AppSessionMode;
  /** Validated preview dev origin; always null in Clerk mode. */
  apiOrigin: string | null;
  /** Clerk-only hosted-session recovery; absent in preview dev mode. */
  recoverSession?: () => Promise<void>;
};

const AppSessionContext = createContext<AppSessionValue | null>(null);

export function useAppSession(): AppSessionValue {
  const value = useContext(AppSessionContext);
  if (!value) throw new Error("An AppSession provider is required");
  return value;
}

/** Clerk-backed implementation. Hooks stay inside the provider, never in consumers. */
export function ClerkAppSessionProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const { user } = useUser();
  const clerk = useClerk();

  // Refs keep these callbacks referentially stable so usePhone's refresh
  // effect cannot loop on a fresh closure from each Clerk render.
  const getTokenRef = useRef(auth.getToken);
  getTokenRef.current = auth.getToken;
  const signOutRef = useRef(clerk.signOut);
  signOutRef.current = clerk.signOut;
  const clerkRef = useRef(clerk);
  clerkRef.current = clerk;

  const getToken = useCallback(async () => await getTokenRef.current(), []);
  const signOut = useCallback(async () => {
    await signOutRef.current();
  }, []);
  const recoverSession = useCallback(async () => {
    const reload = (
      clerkRef.current as unknown as { __internal_reloadInitialResources?: () => Promise<void> }
    ).__internal_reloadInitialResources;
    if (typeof reload === "function") await reload();
  }, []);

  const value = useMemo<AppSessionValue>(() => ({
    mode: "clerk",
    isLoaded: auth.isLoaded,
    isSignedIn: Boolean(auth.isSignedIn),
    accountId: user?.id ?? null,
    getToken,
    signOut,
    recoverSession,
    apiOrigin: null,
  }), [auth.isLoaded, auth.isSignedIn, user?.id, getToken, signOut, recoverSession]);

  return <AppSessionContext.Provider value={value}>{children}</AppSessionContext.Provider>;
}

const DEV_STORAGE = {
  token: "hovin.dev.token",
  accountId: "hovin.dev.accountId",
  email: "hovin.dev.email",
  role: "hovin.dev.role",
  origin: "hovin.dev.origin",
} as const;

type StoredDevSession = {
  token: string;
  accountId: string;
  email: string | null;
  role: DevRole;
  origin: string;
};

async function clearDevStorage() {
  await Promise.all(
    Object.values(DEV_STORAGE).map((key) => SecureStore.deleteItemAsync(key).catch(() => undefined)),
  );
}

async function storeDevSession(session: StoredDevSession) {
  await Promise.all([
    SecureStore.setItemAsync(DEV_STORAGE.token, session.token),
    SecureStore.setItemAsync(DEV_STORAGE.accountId, session.accountId),
    SecureStore.setItemAsync(DEV_STORAGE.email, session.email ?? ""),
    SecureStore.setItemAsync(DEV_STORAGE.role, session.role),
    SecureStore.setItemAsync(DEV_STORAGE.origin, session.origin),
  ]);
}

type DevSignInContextValue = {
  devSignIn: (request: DevSignInRequest) => Promise<DevSignInResult>;
};

const DevSignInContext = createContext<DevSignInContextValue | null>(null);

export function useDevSignIn(): DevSignInContextValue {
  const value = useContext(DevSignInContext);
  if (!value) throw new Error("DevAppSessionProvider is required");
  return value;
}

/**
 * Preview-only session. The key is used for one POST and never persisted;
 * only the returned token, account fields and validated origin are stored.
 */
export function DevAppSessionProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [session, setSession] = useState<StoredDevSession | null>(null);
  const sessionRef = useRef<StoredDevSession | null>(null);

  const commit = useCallback((next: StoredDevSession | null) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [token, accountId, email, role, origin] = await Promise.all([
          SecureStore.getItemAsync(DEV_STORAGE.token),
          SecureStore.getItemAsync(DEV_STORAGE.accountId),
          SecureStore.getItemAsync(DEV_STORAGE.email),
          SecureStore.getItemAsync(DEV_STORAGE.role),
          SecureStore.getItemAsync(DEV_STORAGE.origin),
        ]);
        const validated = origin ? validateDevOrigin(origin, { allowPrivateHttp: true }) : null;
        if (
          !token || !accountId || !role || !isDevRole(role) || !validated?.ok
        ) {
          await clearDevStorage();
          if (!cancelled) commit(null);
          return;
        }
        if (!cancelled) {
          commit({
            token,
            accountId,
            email: email || null,
            role,
            origin: validated.origin,
          });
        }
      } catch {
        if (!cancelled) commit(null);
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => { cancelled = true; };
  }, [commit]);

  const getToken = useCallback(async () => sessionRef.current?.token ?? null, []);

  const signOut = useCallback(async () => {
    await clearDevStorage();
    commit(null);
  }, [commit]);

  const devSignIn = useCallback(async ({ origin, key, role }: DevSignInRequest): Promise<DevSignInResult> => {
    const validated = validateDevOrigin(origin, { allowPrivateHttp: true });
    if (!validated.ok) throw new DevSignInError(validated.code, validated.message);
    if (!key.trim()) {
      throw new DevSignInError("DEV_KEY_REQUIRED", "Enter the preview sign-in key.");
    }
    if (!isDevRole(role)) {
      throw new DevSignInError("DEV_ROLE_INVALID", "Choose a review role.");
    }

    let response: Response;
    try {
      response = await fetch(`${validated.origin}/api/dev/sign-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ key, role }),
      });
    } catch {
      throw new DevSignInError(
        "DEV_SIGNIN_NETWORK",
        "Could not reach that origin. Check the address and the device connection.",
      );
    }

    if (response.status === 401) {
      throw new DevSignInError("DEV_SIGNIN_UNAUTHORIZED", "The key was rejected (401). Check it and try again.");
    }
    if (response.status === 403) {
      throw new DevSignInError("DEV_SIGNIN_FORBIDDEN", "That origin refused this preview sign-in (403).");
    }
    if (response.status === 404) {
      throw new DevSignInError(
        "DEV_SIGNIN_NOT_FOUND",
        "That origin has no preview sign-in endpoint (404). Check the API address.",
      );
    }
    if (!response.ok) {
      throw new DevSignInError("DEV_SIGNIN_FAILED", `Preview sign-in failed (${response.status}).`);
    }

    const body = await response.json().catch(() => null) as {
      token?: unknown;
      user?: { id?: unknown; email?: unknown; platformRole?: unknown; tenantId?: unknown };
    } | null;
    const token = body?.token;
    const user = body?.user;
    if (typeof token !== "string" || !token || typeof user?.id !== "string" || !user.id) {
      throw new DevSignInError(
        "DEV_SIGNIN_RESPONSE_INVALID",
        "That origin returned an incomplete session. Nothing was stored.",
      );
    }

    const next: StoredDevSession = {
      token,
      accountId: user.id,
      email: typeof user.email === "string" ? user.email : null,
      role,
      origin: validated.origin,
    };
    await storeDevSession(next);
    commit(next);
    return {
      accountId: next.accountId,
      email: next.email,
      platformRole: typeof user.platformRole === "string" ? user.platformRole : role,
      tenantId: typeof user.tenantId === "string" ? user.tenantId : "",
    };
  }, [commit]);

  const value = useMemo<AppSessionValue>(() => ({
    mode: "dev",
    isLoaded: loaded,
    isSignedIn: Boolean(session?.token && session.accountId),
    accountId: session?.accountId ?? null,
    getToken,
    signOut,
    apiOrigin: session?.origin ?? null,
  }), [loaded, session?.token, session?.accountId, session?.origin, getToken, signOut]);

  const devValue = useMemo<DevSignInContextValue>(() => ({ devSignIn }), [devSignIn]);

  return (
    <AppSessionContext.Provider value={value}>
      <DevSignInContext.Provider value={devValue}>{children}</DevSignInContext.Provider>
    </AppSessionContext.Provider>
  );
}
