import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StatusBar, View } from 'react-native';
import {
  DEFAULT_THEME_ID,
  getTheme,
  setActiveThemeId,
  THEME_IDS,
  type ThemeId,
  type ThemeTokens,
} from './theme';

/**
 * HOVIN theme provider — three themes, one token contract.
 *
 * The active id is pushed into the token module (`setActiveThemeId`) so every
 * `themedStyles()` stylesheet and every legacy `theme.*` read resolves against
 * the theme that is currently selected rather than the one that happened to be
 * active when the module was first evaluated.
 *
 * Switching themes remounts the subtree (the keyed root `View`). Module-level
 * stylesheets re-read the proxy on the next render, so a full remount is what
 * guarantees every screen repaints — at the cost of losing navigation state,
 * which is the correct trade for a theme switch.
 */

const STORAGE_KEY = 'hovin.theme-id';

interface ThemeContextValue {
  themeId: ThemeId;
  tokens: ThemeTokens;
  setThemeId: (id: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  themeId: DEFAULT_THEME_ID,
  tokens: getTheme(DEFAULT_THEME_ID),
  setThemeId: () => undefined,
});

/** Active theme id plus its token set. */
export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

/** Convenience accessor for components that only need the colours. */
export function useTokens(): ThemeTokens {
  return useContext(ThemeContext).tokens;
}

function isThemeId(value: string | null): value is ThemeId {
  return !!value && (THEME_IDS as readonly string[]).includes(value);
}

export function HovinThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeIdState] = useState<ThemeId>(DEFAULT_THEME_ID);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const stored = await SecureStore.getItemAsync(STORAGE_KEY);
        if (!cancelled && isThemeId(stored)) {
          setThemeIdState(stored);
        }
      } catch {
        // Storage unavailable on this platform — the default theme stands.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setThemeId = useCallback((id: ThemeId) => {
    setActiveThemeId(id);
    setThemeIdState(id);
    void SecureStore.setItemAsync(STORAGE_KEY, id).catch(() => undefined);
  }, []);

  const tokens = getTheme(themeId);
  // Idempotent, synchronous, and read by every stylesheet built at module
  // scope — it has to happen before children render, so it happens here.
  setActiveThemeId(themeId);

  const value = useMemo<ThemeContextValue>(
    () => ({ themeId, tokens, setThemeId }),
    [themeId, tokens, setThemeId],
  );

  return (
    <ThemeContext.Provider value={value}>
      <StatusBar barStyle={tokens.statusBarStyle} backgroundColor={tokens.headerBackground} />
      <View key={themeId} style={{ flex: 1, backgroundColor: tokens.background }}>
        {children}
      </View>
    </ThemeContext.Provider>
  );
}
