import { View } from "react-native";
import { useRouter } from "expo-router";
import { useAppSession } from "../../src/session/appSession";
import { usePhoneContext } from "../../src/session/usePhone";
import { AccountSurface } from "../../src/screens/surfaces";
import { Pan, T } from "../../src/components/ui";
import { useLocale } from "../../src/i18n";

export default function Account() {
  const phone = usePhoneContext();
  const session = useAppSession();
  const router = useRouter();
  const { t } = useLocale();
  if (!phone.home) return null;
  const signInPath = session.mode === "dev" ? "/dev-sign-in" : "/sign-in";
  return (
    <View style={{ flex: 1 }}>
      <AccountSurface
        account={phone.home.account}
        onSignOut={() => {
          void phone.signOut().then(() => router.replace(signInPath));
        }}
      />
      {phone.home.credit ? (
        <View style={{ paddingHorizontal: 20, paddingBottom: 20 }}>
          <Pan style={{ gap: 6 }}>
            <T kind="caption" tone="muted">{t("home.credit.title")}</T>
            <T kind="headline">{`${phone.home.credit.available.toLocaleString()} EGP ${t("home.credit.available")}`}</T>
            <T kind="caption" tone="muted">{`${t("home.credit.limit")} ${phone.home.credit.limit.toLocaleString()} EGP · ${t("home.credit.used")} ${phone.home.credit.used.toLocaleString()} EGP`}</T>
          </Pan>
        </View>
      ) : null}
    </View>
  );
}
