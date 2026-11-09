import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useClerk } from '@clerk/expo';
import { useHovinAuth, useHovinUser } from '../../src/testAuth';
import { isRTL, type Language } from '../../src/i18n';
import { theme, spacing, radius, typography, themedStyles } from '../../src/theme';
import { Card, Header, Screen } from '../../src/components/ui';
import { ThemeSwitcher } from '../../src/components/theme-switcher';

/** Profile — identity, property/company, language, sign-out. */
export default function ProfileScreen() {
  const router = useRouter();
  const { isSignedIn } = useHovinAuth();
  const { user } = useHovinUser();
  const clerk = useClerk();
  const [lang, setLang] = useState<Language>('en');
  const rtl = isRTL(lang);

  if (!isSignedIn) {
    return (
      <Screen>
        <Header title={rtl ? 'الملف' : 'Profile'} rtl={rtl} />
        <Card>
          <Text style={styles.empty}>{rtl ? 'سجّل الدخول للمتابعة.' : 'Sign in to continue.'}</Text>
        </Card>
      </Screen>
    );
  }

  const email = user?.emailAddresses?.[0]?.emailAddress ?? undefined;
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || email || '';

  function confirmSignOut() {
    Alert.alert(rtl ? 'تسجيل الخروج' : 'Sign out', rtl ? 'هل تريد تسجيل الخروج؟' : 'Do you want to sign out?', [
      { text: rtl ? 'إلغاء' : 'Cancel', style: 'cancel' },
      {
        text: rtl ? 'خروج' : 'Sign out',
        style: 'destructive',
        onPress: () => void clerk.signOut(),
      },
    ]);
  }

  return (
    <Screen>
      <Header
        title={rtl ? 'الملف' : 'Profile'}
        rtl={rtl}
        right={
          <Pressable accessibilityRole="button" onPress={() => setLang(lang === 'en' ? 'ar' : 'en')} style={styles.langButton}>
            <Text style={styles.langText}>{rtl ? 'EN' : 'العربية'}</Text>
          </Pressable>
        }
      />

      <Card>
        <View style={styles.identityRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(name || email || 'H').slice(0, 1).toUpperCase()}</Text>
          </View>
          <View style={styles.identityCopy}>
            <Text style={styles.identityName}>{name || (rtl ? 'مستخدم' : 'User')}</Text>
            {email ? <Text style={styles.identityEmail}>{email}</Text> : null}
          </View>
        </View>
      </Card>

      <Card>
        <Row label={rtl ? 'اللغة' : 'Language'} value={rtl ? 'العربية' : 'English'} />
        <Row label={rtl ? 'التطبيق' : 'Application'} value="HOVIN" />
        <Row label={rtl ? 'الإصدار' : 'Version'} value="1.0.0" />
      </Card>

      <Card>
        <Text style={styles.rowLabel}>{rtl ? 'السمة' : 'Theme'}</Text>
        <ThemeSwitcher rtl={rtl} />
      </Card>

      <Pressable accessibilityRole="button" onPress={confirmSignOut} style={styles.signOut}>
        <Text style={styles.signOutText}>{rtl ? 'تسجيل الخروج' : 'Sign out'}</Text>
      </Pressable>

      <Pressable accessibilityRole="button" onPress={() => router.push('/notifications')} style={styles.link}>
        <Text style={styles.linkText}>{rtl ? 'الإشعارات' : 'Notifications'}</Text>
      </Pressable>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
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
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: theme.cobalt, fontSize: 18 },
  identityCopy: { flex: 1, gap: 2 },
  identityName: { color: theme.ink, fontSize: 16, lineHeight: 22 },
  identityEmail: { color: theme.muted, fontSize: 12, lineHeight: 17 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  rowLabel: { color: theme.muted, fontSize: typography.body.fontSize },
  rowValue: { color: theme.ink, fontSize: typography.body.fontSize },
  signOut: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: theme.danger,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  signOutText: { color: theme.danger, fontSize: typography.action.fontSize },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: spacing.md },
  linkText: { color: theme.cobalt, fontSize: typography.body.fontSize },
  empty: { color: theme.muted, fontSize: typography.body.fontSize, textAlign: 'center', paddingVertical: spacing.md },
})));
