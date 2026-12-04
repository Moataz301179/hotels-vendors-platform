import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { FieldShade } from "../src/components/FieldShade";
import { Button, Field, Notice, Pan, T, Wordmark } from "../src/components/ui";
import { useLocale } from "../src/i18n";
import type { MessageKey } from "../src/i18n/messages";
import { runtimeDevSignInEnabled } from "../src/release/devSignInRuntime";
import { useAppSession, useDevSignIn } from "../src/session/appSession";
import { DEV_ROLES, DevSignInError, type DevRole } from "../src/session/devSession";
import { colors, fonts, space } from "../src/theme";

export default function DevSignIn() {
  if (!runtimeDevSignInEnabled()) return <Redirect href="/sign-in" />;
  return <ReviewSignInForm />;
}

function errorMessage(error: unknown, t: (key: MessageKey) => string): string {
  if (!(error instanceof DevSignInError)) return t("devSignin.failed");
  switch (error.code) {
    case "DEV_ORIGIN_REQUIRED": return t("devSignin.originRequired");
    case "DEV_ORIGIN_INVALID": return t("devSignin.originInvalid");
    case "DEV_ORIGIN_INSECURE": return t("devSignin.originInsecure");
    case "DEV_KEY_REQUIRED": return t("devSignin.keyRequired");
    case "DEV_ROLE_INVALID": return t("devSignin.roleRequired");
    case "DEV_SIGNIN_UNAUTHORIZED": return t("devSignin.unauthorized");
    case "DEV_SIGNIN_FORBIDDEN": return t("devSignin.forbidden");
    case "DEV_SIGNIN_NOT_FOUND": return t("devSignin.notFound");
    case "DEV_SIGNIN_NETWORK": return t("devSignin.network");
    case "DEV_SIGNIN_RESPONSE_INVALID": return t("devSignin.badResponse");
    default: return t("devSignin.failed");
  }
}

function ReviewSignInForm() {
  const session = useAppSession();
  const { devSignIn } = useDevSignIn();
  const router = useRouter();
  const { t } = useLocale();
  const [origin, setOrigin] = useState(process.env.EXPO_PUBLIC_HOVIN_API_ORIGIN ?? "");
  const [key, setKey] = useState("");
  const [role, setRole] = useState<DevRole>("HOTEL");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (session.isLoaded && session.isSignedIn) return <Redirect href="/(phone)" />;

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await devSignIn({ origin, key, role });
      setKey("");
      router.replace("/(phone)");
    } catch (caught) {
      setError(errorMessage(caught, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FieldShade style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.xl + 8, paddingBottom: space.md }}>
        <Wordmark width={132} />
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: space.lg, paddingBottom: space.xl }}
          keyboardShouldPersistTaps="handled"
        >
          <Pan style={{ gap: space.md }}>
            <T kind="title">{t("devSignin.title")}</T>
            <T kind="body" tone="muted">{t("devSignin.body")}</T>
            {error ? <Notice tone="danger">{error}</Notice> : null}
            <Field
              label={t("devSignin.origin")}
              accessibilityLabel={t("devSignin.origin")}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              onChangeText={setOrigin}
              placeholder={t("devSignin.originPlaceholder")}
              placeholderTextColor={colors.muted}
              spellCheck={false}
              testID="dev-origin"
              value={origin}
            />
            <Field
              label={t("devSignin.key")}
              accessibilityLabel={t("devSignin.key")}
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={setKey}
              placeholder={t("devSignin.keyPlaceholder")}
              placeholderTextColor={colors.muted}
              secureTextEntry
              spellCheck={false}
              testID="dev-key"
              value={key}
            />
            <View style={{ gap: space.xs }}>
              <T kind="label" tone="muted">{t("devSignin.role")}</T>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.xs }}>
                {DEV_ROLES.map((option) => {
                  const selected = option === role;
                  return (
                    <Pressable
                      key={option}
                      accessibilityLabel={option}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setRole(option)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderWidth: 1,
                        borderColor: selected ? colors.blue : colors.frame,
                        backgroundColor: selected ? colors.blue : colors.card,
                      }}
                      testID={`dev-role-${option}`}
                    >
                      <Text
                        allowFontScaling
                        style={{
                          color: selected ? colors.onBlue : colors.ink,
                          fontFamily: fonts.bodyMedium,
                          fontSize: 12,
                          letterSpacing: 0.4,
                        }}
                      >
                        {option}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <Notice>{t("devSignin.note")}</Notice>
            <Button
              disabled={busy}
              label={busy ? t("devSignin.working") : t("devSignin.submit")}
              onPress={() => void submit()}
              testID="dev-sign-in-submit"
            />
            {busy ? <ActivityIndicator color={colors.blue} /> : null}
          </Pan>
        </ScrollView>
      </KeyboardAvoidingView>
    </FieldShade>
  );
}
