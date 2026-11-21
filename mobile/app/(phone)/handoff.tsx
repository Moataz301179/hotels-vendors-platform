import { useRouter } from "expo-router";
import { usePhoneContext } from "../../src/session/usePhone";
import { HandoffSurface } from "../../src/screens/surfaces";

export default function Handoff() {
  const phone = usePhoneContext();
  const router = useRouter();
  return (
    <HandoffSurface
      queued={phone.queued}
      onOpenDesk={() => router.push("/desk")}
    />
  );
}
