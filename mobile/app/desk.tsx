import { Linking } from "react-native";
import { useRouter } from "expo-router";
import { useLocale } from "../src/i18n";
import { usePhoneContext } from "../src/session/usePhone";
import { DeskSurface } from "../src/screens/surfaces";
import { ScreenState } from "../src/components/ui";

export default function Desk() {
  const phone = usePhoneContext();
  const { t } = useLocale();
  const router = useRouter();
  // Never a dead end: every failing state offers a way back to sign-in.
  if (phone.phase === "offline")
    return (
      <ScreenState
        title={t("state.offline")}
        detail={phone.failure ? `${t("state.reason")} HTTP ${phone.failure.status} ${phone.failure.code}` : undefined}
        action={t("action.retry")}
        onPress={() => void phone.refresh()}
        secondaryLabel={t("action.signOut")}
        onSecondary={() => { void phone.signOut().catch(() => undefined).finally(() => router.replace("/sign-in")); }}
      />
    );
  if (phone.phase === "error")
    return (
      <ScreenState
        title={t("state.error")}
        detail={phone.failure ? `${t("state.reason")} HTTP ${phone.failure.status} ${phone.failure.code}` : undefined}
        action={t("action.retry")}
        onPress={() => void phone.refresh()}
        secondaryLabel={t("action.signOut")}
        onSecondary={() => { void phone.signOut().catch(() => undefined).finally(() => router.replace("/sign-in")); }}
      />
    );
  if (phone.phase === "loading" || !phone.home) return <ScreenState title={t("state.loading")} />;
  const plan = phone.home.plan;
  const path = plan.deskPath || "/";
  return (
    <DeskSurface
      deskPath={path}
      title={plan.title}
      summary={plan.summary}
      withheld={plan.withheld}
      onOpen={() => void Linking.openURL(`https://www.hotelsvendors.com${path.startsWith("/") ? path : `/${path}`}`)}
      onSignOut={() => { void phone.signOut().then(() => router.replace("/sign-in")); }}
    />
  );
}
