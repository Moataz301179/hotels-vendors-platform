import { useRouter } from "expo-router";
import { usePhoneContext } from "../../src/session/usePhone";
import { AccountSurface } from "../../src/screens/surfaces";
import { openSignedWebDesk } from "../../src/session/openWebDesk";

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
        void openSignedWebDesk(phone.client(), path).catch(() => undefined);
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
