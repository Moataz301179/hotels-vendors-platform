import { useRouter } from "expo-router";
import { useEffect } from "react";
import { useLocale } from "../src/i18n";
import { usePhoneContext } from "../src/session/usePhone";
import { DeskSurface } from "../src/screens/surfaces";
import { ScreenState } from "../src/components/ui";
import { openSignedWebDesk } from "../src/session/openWebDesk";

export default function Desk() {
  const phone = usePhoneContext();
  const { t } = useLocale();
  const router = useRouter();
  // The desk screen stays mounted across an account switch: signing out of
  // the handoff and into a phone-workspace account left the router focused
  // here, so the fresh administrator plan rendered as a handoff until a full
  // restart (owner report 2026-12-29). When the plan no longer belongs on the
  // handoff, follow the entry gate back to the phone workspace.
  useEffect(() => {
    if (phone.home && phone.home.plan.workspace !== "desk") router.replace("/(phone)");
  }, [phone.home, router]);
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
      onOpen={() => void openSignedWebDesk(phone.client(), path).catch(() => undefined)}
      onSignOut={() => { void phone.signOut().then(() => router.replace("/sign-in")); }}
    />
  );
}
