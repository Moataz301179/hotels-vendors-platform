import { useEffect } from "react";
import { type ReactNode } from "react";
import { LogBox, View } from "react-native";
import { Redirect, useLocalSearchParams } from "expo-router";

// The review gallery exists to capture the real HOVIN surfaces. A dev-only
// warning toast over the shot makes the capture unusable, so the gallery
// suppresses it; runtime never reaches this module unless review mode is on.
if (process.env.EXPO_PUBLIC_HOVIN_VISUAL_REVIEW === "1") LogBox.ignoreAllLogs(true);
import { ScreenState } from "../src/components/ui";
import { TabClassificationSurface } from "../src/screens/TabClassificationSurface";
import { useLocale } from "../src/i18n";
import { colors } from "../src/theme";
import {
  carrierHome,
  emptyHome,
  hotelHome,
  reviewNotifications,
  reviewOrders,
  reviewProducts,
  reviewQuotesForSurface,
  reviewTracking,
  supplierHome,
} from "../src/review/fixtures";
import {
  AccountSurface,
  AlertsSurface,
  CatalogSurface,
  ChromeBar,
  ConfigSurface,
  DeskSurface,
  HandoffSurface,
  HomeSurface,
  OrdersSurface,
  QuotesSurface,
  ReceiveSurface,
  SignInSurface,
  TrackingSurface,
  WorkSurface,
} from "../src/screens/surfaces";

export default function Review() {
  const { screen = "sign-in", clean: cleanParam } = useLocalSearchParams<{ screen?: string; clean?: string }>();
  const { setLanguage, t } = useLocale();
  if (process.env.EXPO_PUBLIC_HOVIN_VISUAL_REVIEW !== "1") return <Redirect href="/" />;
  const clean = (Array.isArray(cleanParam) ? cleanParam[0] : cleanParam) === "1";
  const review = !clean;
  const name = Array.isArray(screen) ? screen[0] : screen;
  useEffect(() => {
    setLanguage(name === "arabic-home" ? "ar" : "en");
  }, [name, setLanguage]);
  if (name === "sign-in") return <SignInSurface onSignIn={() => undefined} />;
  if (name === "hotel-home") return <Frame><HomeSurface home={hotelHome} review={review} onOpenProposal={() => undefined} onOpenTask={() => undefined} /></Frame>;
  if (name === "supplier-home") return <Frame><HomeSurface home={supplierHome} review={review} onOpenProposal={() => undefined} onOpenTask={() => undefined} testID="screen-supplier" /></Frame>;
  if (name === "carrier-home") return <Frame><HomeSurface home={carrierHome} review={review} onOpenProposal={() => undefined} onOpenTask={() => undefined} testID="screen-carrier" /></Frame>;
  if (name === "empty") return <Frame><HomeSurface home={emptyHome} review={review} onOpenProposal={() => undefined} onOpenTask={() => undefined} testID="screen-empty" /></Frame>;
  if (name === "arabic-home") return <Frame><HomeSurface home={hotelHome} review={review} onOpenProposal={() => undefined} onOpenTask={() => undefined} testID="screen-arabic" /></Frame>;
  if (name === "work") return <Frame><WorkSurface workspace="hotel" home={hotelHome} onOpen={() => undefined} onOpenTask={() => undefined} /></Frame>;
  if (name === "alerts") return <Frame><AlertsSurface notifications={reviewNotifications} onMark={() => undefined} /></Frame>;
  if (name === "account") return <Frame><AccountSurface account={hotelHome.account} capabilities={hotelHome.plan.capabilities} onSignOut={() => undefined} /></Frame>;
  if (name === "catalog") return <Frame><CatalogSurface products={reviewProducts} query="" onQuery={() => undefined} quantity="4" onQuantity={() => undefined} onRequest={() => undefined} canRequest review /></Frame>;
  if (name === "quotes") return <Frame><QuotesSurface quotes={reviewQuotesForSurface} /></Frame>;
  if (name === "orders") return <Frame><OrdersSurface orders={reviewOrders} onOpen={() => undefined} /></Frame>;
  if (name === "handoff") return <Frame><HandoffSurface onOpenDesk={() => undefined} /></Frame>;
  if (name === "tabs") return <TabClassificationSurface />;
  if (name === "tracking") return <Frame><TrackingSurface detail={reviewTracking} codeEntry="" onCode={() => undefined} onConfirm={() => undefined} /></Frame>;
  if (name === "carrier-code") return <Frame><TrackingSurface detail={reviewTracking} codeEntry="" onCode={() => undefined} onConfirm={() => undefined} canConfirm={false} testID="screen-carrier-code" /></Frame>;
  if (name === "receive") {
    return (
      <Frame>
        <ReceiveSurface
          orderNumber="PO-1042"
          photoReady={false}
          onPhoto={() => undefined}
          onSubmit={() => undefined}
          onChange={() => undefined}
          lines={[{ id: "line-1", name: "Jasmine rice 5kg", remaining: 4, received: "4", accepted: "4", reason: "", notes: "" }]}
        />
      </Frame>
    );
  }

  if (name === "desk") return <DeskSurface deskPath="/orders" onOpen={() => undefined} onSignOut={() => undefined} />;
  if (name === "offline") return <ScreenState title={t("state.offline")} action={t("action.retry")} onPress={() => undefined} />;
  if (name === "error") return <ScreenState title={t("state.error")} action={t("action.retry")} onPress={() => undefined} />;
  if (name === "config") return <ConfigSurface />;
  return <SignInSurface onSignIn={() => undefined} />;
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.paperDeep }}>
      <ChromeBar />
      {children}
    </View>
  );
}
