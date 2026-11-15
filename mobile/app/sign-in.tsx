import { useClerk } from "@clerk/expo";
import { useSignIn } from "@clerk/expo/legacy";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { FieldShade } from "../src/components/FieldShade";
import { Button, Notice, Pan, T, Wordmark } from "../src/components/ui";
import { useLocale } from "../src/i18n";
import { colors, space } from "../src/theme";

type SignInStep = "email" | "code";

function clerkErrorMessage(error: unknown) {
  if (!error || typeof error !== "object") return null;
  const errors = (error as { errors?: Array<{ longMessage?: string; message?: string }> }).errors;
  return errors?.[0]?.longMessage ?? errors?.[0]?.message ?? null;
}

export default function SignIn() {
  const { setActive } = useClerk();
  const { isLoaded, signIn } = useSignIn();
  const router = useRouter();
  const { t } = useLocale();
  const [step, setStep] = useState<SignInStep>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestCode = async () => {
    const identifier = email.trim().toLowerCase();
    if (!identifier) {
      setError(t("signin.emailRequired"));
      return;
    }
    if (!signIn) return;

    setBusy(true);
    setError(null);
    try {
      const created = await signIn.create({ identifier });
      const emailFactor = created.supportedFirstFactors?.find(
        (factor) => factor.strategy === "email_code",
      );
      if (!emailFactor || !("emailAddressId" in emailFactor)) {
        setError(t("signin.emailCodeUnavailable"));
        return;
      }
      await created.prepareFirstFactor({
        strategy: "email_code",
        emailAddressId: emailFactor.emailAddressId,
      });
      setCode("");
      setStep("code");
    } catch (caught) {
      setError(clerkErrorMessage(caught) ?? t("signin.failed"));
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async () => {
    if (code.trim().length !== 6) {
      setError(t("signin.codeRequired"));
      return;
    }
    if (!signIn || !setActive) return;

    setBusy(true);
    setError(null);
    try {
      const completed = await signIn.attemptFirstFactor({
        strategy: "email_code",
        code: code.trim(),
      });
      if (completed.status !== "complete" || !completed.createdSessionId) {
        setError(t("signin.failed"));
        return;
      }
      await setActive({ session: completed.createdSessionId });
      router.replace("/");
    } catch (caught) {
      setError(clerkErrorMessage(caught) ?? t("signin.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FieldShade style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.xl + 8, paddingBottom: space.md }}>
        <Wordmark width={132} />
      </View>
      <View style={{ flex: 1, paddingHorizontal: space.lg, paddingBottom: space.xl, justifyContent: "center" }}>
        <Pan style={{ gap: space.md }}>
          <T kind="title">{t("signin.title")}</T>
          <T kind="body" tone="muted">{t("signin.body")}</T>
          {error ? <Notice tone="danger">{error}</Notice> : null}
          {step === "email" ? (
            <>
              <T kind="label" tone="muted">{t("signin.email")}</T>
              <TextInput
                accessibilityLabel={t("signin.email")}
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                keyboardType="email-address"
                onChangeText={setEmail}
                placeholder={t("signin.emailPlaceholder")}
                placeholderTextColor={colors.muted}
                textContentType="emailAddress"
                value={email}
                style={inputStyle}
              />
              <Button
                disabled={!isLoaded || busy}
                label={t("signin.sendCode")}
                onPress={() => void requestCode()}
                testID="send-email-code"
              />
            </>
          ) : (
            <>
              <T kind="body" tone="muted">{`${t("signin.codeSent")} ${email.trim()}`}</T>
              <T kind="label" tone="muted">{t("signin.code")}</T>
              <TextInput
                accessibilityLabel={t("signin.code")}
                autoComplete="one-time-code"
                keyboardType="number-pad"
                maxLength={6}
                onChangeText={setCode}
                placeholder={t("signin.codePlaceholder")}
                placeholderTextColor={colors.muted}
                textContentType="oneTimeCode"
                value={code}
                style={inputStyle}
              />
              <Button
                disabled={!isLoaded || busy}
                label={t("signin.verifyCode")}
                onPress={() => void verifyCode()}
                testID="verify-email-code"
              />
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => {
                  setError(null);
                  setCode("");
                  setStep("email");
                }}
                style={{ alignItems: "center", paddingVertical: space.xs }}
              >
                <Text style={{ color: colors.blue }}>{t("signin.useDifferentEmail")}</Text>
              </Pressable>
            </>
          )}
          {busy ? <ActivityIndicator color={colors.blue} /> : null}
        </Pan>
      </View>
    </FieldShade>
  );
}

const inputStyle = {
  minHeight: 52,
  borderWidth: 1,
  borderColor: colors.frame,
  borderRadius: 12,
  backgroundColor: colors.card,
  color: colors.ink,
  paddingHorizontal: space.md,
  fontSize: 15,
};
