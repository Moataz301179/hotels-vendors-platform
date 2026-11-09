import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { createHovinClient, resolveOrigin } from '../../src/api/hovin';
import { useHovinAuth } from '../../src/testAuth';
import { isRTL, type Language } from '../../src/i18n';
import { theme, spacing, radius, typography, themedStyles } from '../../src/theme';
import { Card, Header, Screen, StateView } from '../../src/components/ui';

type LoadState = 'loading' | 'ready' | 'error';

/** Scan — barcode/QR → product or delivery. */
export default function ScanScreen() {
  const router = useRouter();
  const { isLoaded, isSignedIn, getToken } = useHovinAuth();
  const [lang, setLang] = useState<Language>('en');
  const [permission, requestPermission] = useCameraPermissions();
  const [manualCode, setManualCode] = useState('');
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastScan = useRef<string | null>(null);

  const rtl = isRTL(lang);
  const origin = useMemo(() => resolveOrigin(), []);
  const api = useMemo(() => (origin.ok ? createHovinClient(getToken) : null), [getToken, origin]);

  const resolveCode = useCallback(
    async (code: string) => {
      if (!api || resolving || code === lastScan.current) return;
      lastScan.current = code;
      setResolving(true);
      setError(null);
      try {
        const result = await api.resolveBarcode(code);
        router.push(`/receiving?barcode=${encodeURIComponent(code)}&productId=${encodeURIComponent(result.product.id)}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : rtl ? 'تعذّر حلّ الرمز' : 'Could not resolve the code');
      } finally {
        setResolving(false);
      }
    },
    [api, resolving, router, rtl],
  );

  useEffect(() => {
    if (!permission?.granted) {
      void requestPermission();
    }
  }, [permission, requestPermission]);

  const cameraReady = permission?.granted === true;

  return (
    <Screen>
      <Header
        title={rtl ? 'مسح' : 'Scan'}
        rtl={rtl}
        right={
          <Pressable accessibilityRole="button" onPress={() => setLang(lang === 'en' ? 'ar' : 'en')} style={styles.langButton}>
            <Text style={styles.langText}>{rtl ? 'EN' : 'العربية'}</Text>
          </Pressable>
        }
      />

      {!cameraReady ? (
        <Card>
          <StateView
            kind="denied"
            title={rtl ? 'الكاميرا غير متاحة' : 'Camera unavailable'}
            message={rtl ? 'اسمح بالوصول إلى الكاميرا لمسح رمز الصنف أو التسليمة.' : 'Allow camera access to scan an item or delivery code.'}
            onRetry={() => void requestPermission()}
            rtl={rtl}
          />
        </Card>
      ) : (
        <View style={styles.cameraFrame}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr', 'ean13', 'code128', 'upc_a'] }}
            onBarcodeScanned={({ data }) => void resolveCode(data)}
          />
          <View style={styles.reticle} pointerEvents="none">
            <Text style={styles.reticleText}>{rtl ? 'وجّه الكاميرا نحو الرمز' : 'Point the camera at a code'}</Text>
          </View>
        </View>
      )}

      <Card>
        <Text style={styles.manualLabel}>{rtl ? 'أو أدخل الرمز يدوياً' : 'Or enter the code manually'}</Text>
        <TextInput
          accessibilityLabel={rtl ? 'الرمز' : 'Code'}
          value={manualCode}
          onChangeText={setManualCode}
          placeholder={rtl ? 'الرمز' : 'Code'}
          placeholderTextColor={theme.muted}
          style={[styles.manualInput, { textAlign: rtl ? 'right' : 'left' }]}
          onSubmitEditing={() => void resolveCode(manualCode.trim())}
        />
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => void resolveCode(manualCode.trim())}
          disabled={!manualCode.trim() || resolving}
          style={[styles.resolveButton, (!manualCode.trim() || resolving) && styles.disabled]}
        >
          <Text style={styles.resolveText}>{rtl ? 'متابعة' : 'Continue'}</Text>
        </Pressable>
      </Card>
    </Screen>
  );
}

const styles = themedStyles((() => ({
  langButton: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: theme.onDarkMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langText: { color: theme.onDark, fontSize: 12 },
  cameraFrame: {
    height: 320,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: theme.chrome,
  },
  reticle: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reticleText: {
    color: theme.onDark,
    fontSize: typography.body.fontSize,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  manualLabel: { color: theme.muted, fontSize: typography.meta.fontSize },
  manualInput: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: theme.borderStrong,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    color: theme.ink,
    backgroundColor: theme.paper,
    marginTop: spacing.sm,
  },
  resolveButton: {
    minHeight: 48,
    borderRadius: radius.md,
    backgroundColor: theme.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  resolveText: { color: theme.accentInk, fontSize: typography.action.fontSize },
  disabled: { opacity: 0.5 },
  errorText: { color: theme.danger, fontSize: typography.meta.fontSize, marginTop: spacing.sm },
})));
