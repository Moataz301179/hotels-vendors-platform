import { Redirect, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScreenState } from "../src/components/ui";
import { useLocale } from "../src/i18n";
import { useAppSession } from "../src/session/appSession";
import { visualReviewEnabled } from "../src/release/visualReview";

const visualReview = visualReviewEnabled({
  isDev: typeof __DEV__ !== "undefined" && __DEV__,
  flag: process.env.EXPO_PUBLIC_HOVIN_VISUAL_REVIEW,
});
const AUTH_STARTUP_TIMEOUT_MS = 8_000;

export default function Index() {
  if (visualReview) return <Redirect href="/review" />;
  return <SessionGate />;
}

function SessionGate() {
  const session = useAppSession();
  const isDev = session.mode === "dev";
  const signInPath = isDev ? "/dev-sign-in" : "/sign-in";
  const { t } = useLocale();
  const router = useRouter();
  const [authStalled, setAuthStalled] = useState(false);

  useEffect(() => {
    if (session.isLoaded) {
      setAuthStalled(false);
      return;
    }
    // A hosted session can stall on Expo Go or a weak connection; the preview
    // dev session loads locally. Never leave the receiver on a spinner.
    const timer = setTimeout(() => setAuthStalled(true), AUTH_STARTUP_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [session.isLoaded]);

  async function recoverSession() {
    if (session.recoverSession) {
      try {
        await session.recoverSession();
      } catch {
        // Fall through to the matching sign-in surface.
      }
    }
    router.replace(signInPath);
  }

  if (!session.isLoaded) {
    return authStalled ? (
      <ScreenState
        title={t("state.loading")}
        action={t("action.signIn")}
        onPress={() => void recoverSession()}
      />
    ) : (
      <ScreenState title={t("state.loading")} />
    );
  }
  if (!session.isSignedIn) return <Redirect href={signInPath} />;
  return <Redirect href="/(phone)" />;
}
