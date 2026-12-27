import { useRouter } from "expo-router";
import { Linking } from "react-native";
import { usePhoneContext } from "../../src/session/usePhone";
import { AccountSurface } from "../../src/screens/surfaces";

export default function Account() {
  const phone = usePhoneContext();
  const router = useRouter();
  if (!phone.home) return null;
  return (
    <AccountSurface
      account={phone.home.account}
      capabilities={phone.home.plan.capabilities}
      onSignOut={() => {
        void phone.signOut().catch(() => undefined).finally(() => router.replace("/sign-in"));
      }}
      onOpenDesk={() => {
        const path = phone.home?.plan.deskPath || "/";
        const url = `https://www.hotelsvendors.com${path.startsWith("/") ? path : `/${path}`}`;
        void Linking.openURL(url);
      }}
      onDeleteAccount={() => {
        void phone
          .client()
          .deleteAccount()
          .then(() => phone.signOut().catch(() => undefined))
          .finally(() => router.replace("/sign-in"));
      }}
    />
  );
}
