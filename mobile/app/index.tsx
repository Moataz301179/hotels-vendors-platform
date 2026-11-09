import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useHostedAuth } from '@clerk/expo/hosted-auth';
import { useHovinAuth } from '../src/testAuth';
import { isRTL, t, type Language } from '../src/i18n';
import { theme, spacing, radius, typography, themedStyles } from '../src/theme';
import { Screen, StateView } from '../src/components/ui';

/**
 * Root route. Signed-in users go straight to Today; signed-out users get the
 * real Clerk hosted sign-in. No client role switcher, no demo bypass.
 */
export default function Index() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useHovinAuth();
  const { startHostedAuth } = useHostedAuth();
  const [lang, setLang] = useState<Language>('en');
  const [busy, setBusy] = useState(false);
  const rtl = isRTL(lang);

  if (isLoaded && isSignedIn) {
    return <Redirect href="/(tabs)/today" />;
  }

  async function authenticate() {
    if (busy) return;
    setBusy(true);
    try {
      await startHostedAuth({ mode: 'sign-in', authSessionOptions: { preferEphemeralSession: false } });
      router.replace('/(tabs)/today');
    } catch {
      // Clerk owns the sign-in state; nothing else to do here.
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <View style={styles.brandBar}>
        <Text style={styles.brand}>HOVIN</Text>
        <Text style={styles.context}>{t(lang, 'tagline')}</Text>
      </View>

      <View style={styles.hero}>
        {/* eslint-disable-next-line @typescript-eslint/no-require-imports, jsx-a11y/alt-text */}
        <Image accessibilityLabel="HOVIN logo" source={require('../assets/logo-hovin-blue.png')} style={styles.logo} />
        <Text style={styles.heroTitle}>{t(lang, 'yourWork')}</Text>
        <Text style={styles.body}>{t(lang, 'receivingHint')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: busy }}
          style={[styles.primary, busy && styles.disabled]}
          onPress={() => void authenticate()}
          disabled={busy}
        >
          <Text style={styles.primaryText}>{busy ? t(lang, 'sending') : t(lang, 'signIn')}</Text>
        </Pressable>
      </View>

      <Pressable accessibilityRole="button" onPress={() => setLang(lang === 'en' ? 'ar' : 'en')} style={styles.langToggle}>
        <Text style={styles.langText}>{lang === 'en' ? 'العربية' : 'English'}</Text>
      </Pressable>

      {!isLoaded ? <StateView kind="loading" title={t(lang, 'loading')} rtl={rtl} /> : null}
    </Screen>
  );
}

const styles = themedStyles((() => ({
  brandBar: { gap: 4, padding: spacing.xl, backgroundColor: theme.chrome },
  brand: { color: theme.onDark, fontSize: 22, letterSpacing: 2.4 },
  context: { color: theme.onDarkMuted, fontSize: 12 },
  hero: {
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.lg,
  },
  logo: { width: 120, height: 39, resizeMode: 'contain' },
  heroTitle: { color: theme.ink, fontSize: 26, lineHeight: 32 },
  body: { color: theme.muted, fontSize: typography.body.fontSize, lineHeight: typography.body.lineHeight },
  primary: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: theme.cobalt,
    paddingHorizontal: spacing.lg,
  },
  primaryText: { color: theme.accentInk, fontSize: typography.action.fontSize },
  disabled: { opacity: 0.6 },
  langToggle: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: theme.borderStrong,
    alignSelf: 'center',
  },
  langText: { color: theme.ink, fontSize: 13 },
})));
