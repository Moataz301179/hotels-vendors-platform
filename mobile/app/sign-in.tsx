import { useAuth, useSignIn } from "@clerk/expo";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { FieldShade } from "../src/components/FieldShade";
import { Button, Notice, Pan, T, Wordmark } from "../src/components/ui";
import { useLocale } from "../src/i18n";
import { colors, space } from "../src/theme";

type SignInStep = "email" | "code";

const SEND_TIMEOUT_MS = 15000;
const TIMED_OUT = Symbol("signin-timeout");

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(TIMED_OUT), ms);
    work.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); },
    );
  });
}

function clerkErrorCode(error: unknown) {
  if (!error || typeof error !== "object") return null;
  const candidate = error as { code?: string; errors?: Array<{ code?: string }> };
  return candidate.code ?? candidate.errors?.[0]?.code ?? null;
}

function clerkErrorMessage(error: unknown) {
  if (!error || typeof error !== "object") return null;
  const candidate = error as {
    longMessage?: string;
    message?: string;
    errors?: Array<{ longMessage?: string; message?: string }>;
  };
  return candidate.longMessage
    ?? candidate.message
    ?? candidate.errors?.[0]?.longMessage
    ?? candidate.errors?.[0]?.message
    ?? null;
}

export default function SignIn() {
  const { signIn, fetchStatus } = useSignIn();
  const router = useRouter();
  const { isSignedIn } = useAuth();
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
    if (!signIn) {
      setError(t("signin.cannotStart"));
      return;
    }

    setBusy(true);
    setError(null);
    try {
      if (signIn.id) {
        const { error: resetError } = await withTimeout(signIn.reset(), SEND_TIMEOUT_MS);
        if (resetError) throw resetError;
      }
      const { error: createError } = await withTimeout(signIn.create({ identifier }), SEND_TIMEOUT_MS);
      if (createError) throw createError;
      const emailCodeFactors = signIn.supportedFirstFactors.filter(
        (factor): factor is Extract<(typeof signIn.supportedFirstFactors)[number], { strategy: "email_code" }> =>
          factor.strategy === "email_code" && "emailAddressId" in factor,
      );
      const emailFactor = emailCodeFactors.find((factor) => factor.primary) ?? emailCodeFactors[0];
      if (!emailFactor) {
        setError(t("signin.emailCodeUnavailable"));
        return;
      }
      const { error: sendError } = await withTimeout(
        signIn.emailCode.sendCode({ emailAddressId: emailFactor.emailAddressId }),
        SEND_TIMEOUT_MS,
      );
      if (sendError) throw sendError;
      setCode("");
      setStep("code");
    } catch (caught) {
      setError(
        caught === TIMED_OUT || clerkErrorCode(caught) === "origin_invalid"
          ? t("signin.cannotStart")
          : clerkErrorMessage(caught) ?? t("signin.failed"),
      );
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async () => {
    if (code.trim().length !== 6) {
      setError(t("signin.codeRequired"));
      return;
    }
    if (!signIn) {
      setError(t("signin.cannotStart"));
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const { error: verifyError } = await withTimeout(
        signIn.emailCode.verifyCode({ code: code.trim() }),
        SEND_TIMEOUT_MS,
      );
      if (verifyError) throw verifyError;
      if (signIn.status !== "complete") {
        setError(t("signin.failed"));
        return;
      }
      const { error: finalizeError } = await withTimeout(signIn.finalize(), SEND_TIMEOUT_MS);
      if (finalizeError) throw finalizeError;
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
                disabled={!signIn || fetchStatus === "fetching" || busy}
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
                disabled={!signIn || fetchStatus === "fetching" || busy}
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
          {isSignedIn ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.replace("/")}
              style={{ alignItems: "center", paddingVertical: space.xs }}
            >
              <Text style={{ color: colors.muted }}>{t("action.back")}</Text>
            </Pressable>
          ) : null}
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
