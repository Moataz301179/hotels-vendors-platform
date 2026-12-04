import { useEffect } from "react";
import { type ReactNode } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { ScreenState, T } from "../src/components/ui";
import { TabClassificationSurface } from "../src/screens/TabClassificationSurface";
import { useLocale } from "../src/i18n";
import { visualReviewEnabled } from "../src/release/visualReview";
import { colors } from "../src/theme";
import {
  carrierHome,
  emptyHome,
  hotelHome,
  reviewNotifications,
  reviewOrders,
  reviewProducts,
  reviewQuotes,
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
  const { screen = "hotel-home" } = useLocalSearchParams<{ screen?: string }>();
  const { setLanguage, t } = useLocale();
  const visualReview = visualReviewEnabled({
    isDev: typeof __DEV__ !== "undefined" && __DEV__,
    flag: process.env.EXPO_PUBLIC_HOVIN_VISUAL_REVIEW,
  });
  if (!visualReview) return <Redirect href="/" />;
  const name = Array.isArray(screen) ? screen[0] : screen;
  useEffect(() => {
    setLanguage(name === "arabic-home" ? "ar" : "en");
  }, [name, setLanguage]);
  if (name === "sign-in") return <SignInSurface onSignIn={() => undefined} />;
  if (name === "hotel-home") return <Frame active={name}><HomeSurface home={hotelHome} review onOpenProposal={() => undefined} onOpenTask={() => undefined} /></Frame>;
  if (name === "supplier-home") return <Frame active={name}><HomeSurface home={supplierHome} review onOpenProposal={() => undefined} onOpenTask={() => undefined} testID="screen-supplier" /></Frame>;
  if (name === "carrier-home") return <Frame active={name}><HomeSurface home={carrierHome} review onOpenProposal={() => undefined} onOpenTask={() => undefined} testID="screen-carrier" /></Frame>;
  if (name === "empty") return <Frame active={name}><HomeSurface home={emptyHome} review onOpenProposal={() => undefined} onOpenTask={() => undefined} testID="screen-empty" /></Frame>;
  if (name === "arabic-home") return <Frame active={name}><HomeSurface home={hotelHome} review onOpenProposal={() => undefined} onOpenTask={() => undefined} testID="screen-arabic" /></Frame>;
  if (name === "work") return <Frame active={name}><WorkSurface workspace="hotel" home={hotelHome} onOpen={() => undefined} onOpenTask={() => undefined} /></Frame>;
  if (name === "alerts") return <Frame active={name}><AlertsSurface notifications={reviewNotifications} onMark={() => undefined} /></Frame>;
  if (name === "account") return <Frame active={name}><AccountSurface account={hotelHome.account} onSignOut={() => undefined} /></Frame>;
  if (name === "catalog") return <Frame active={name}><CatalogSurface products={reviewProducts} query="" onQuery={() => undefined} quantity="4" onQuantity={() => undefined} onRequest={() => undefined} /></Frame>;
  if (name === "quotes") return <Frame active={name}><QuotesSurface quotes={reviewQuotes} /></Frame>;
  if (name === "orders") return <Frame active={name}><OrdersSurface orders={reviewOrders} onOpen={() => undefined} /></Frame>;
  if (name === "handoff") return <Frame active={name}><HandoffSurface onOpenDesk={() => undefined} /></Frame>;
  if (name === "tabs") return <TabClassificationSurface />;
  if (name === "tracking") return <Frame active={name}><TrackingSurface detail={reviewTracking} codeEntry="" onCode={() => undefined} onConfirm={() => undefined} /></Frame>;
  if (name === "carrier-code") return <Frame active={name}><TrackingSurface detail={reviewTracking} codeEntry="" onCode={() => undefined} onConfirm={() => undefined} canConfirm={false} testID="screen-carrier-code" /></Frame>;
  if (name === "receive") {
    return (
      <Frame active={name}>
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

  if (name === "desk") return <Frame active={name}><DeskSurface deskPath="/orders" onOpen={() => undefined} onSignOut={() => undefined} /></Frame>;
  if (name === "offline") return <ScreenState title={t("state.offline")} action={t("action.retry")} onPress={() => undefined} />;
  if (name === "error") return <ScreenState title={t("state.error")} action={t("action.retry")} onPress={() => undefined} />;
  if (name === "config") return <ConfigSurface />;
  return <SignInSurface onSignIn={() => undefined} />;
}

const SCREENS = [
  "hotel-home", "orders", "tracking", "receive", "account", "alerts", "work", "catalog", "quotes", "handoff", "tabs", "sign-in",
] as const;

function Frame({ children, active }: { children: ReactNode; active: string }) {
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: colors.paperDeep }}>
      <ChromeBar />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: colors.paper }}>
        {SCREENS.map((s) => (
          <Pressable
            key={s}
            onPress={() => router.replace({ pathname: "/review", params: { screen: s } })}
            style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 0, borderWidth: 1, borderColor: active === s ? colors.blue : colors.frame, backgroundColor: active === s ? colors.blue : colors.card }}
          >
            <T kind="caption" style={{ color: active === s ? colors.onBlue : colors.ink }}>{s}</T>
          </Pressable>
        ))}
      </ScrollView>
      {children}
    </View>
  );
}
