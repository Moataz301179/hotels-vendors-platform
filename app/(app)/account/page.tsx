import { OpsHeader, OpsSection } from "@/components/ops/primitives";
import { DeviceCapabilities } from "@/components/v2/device-capabilities";
import { requireActorRole } from "@/lib/v2-auth";

export default async function AccountPage() {
  const actor = await requireActorRole(["HOTEL", "SUPPLIER", "SHIPPING", "FACTORING", "ADMIN"]);
  return <>
    <OpsHeader
      eyebrow="Account"
      title="What this device can do"
      lead="The same account on two devices. This list comes from the capability matrix, so it says what this role can actually do here and on the HOVIN phone."
    />
    <OpsSection title="Capabilities for this role" hint="English and Arabic follow the workspace language.">
      <DeviceCapabilities role={actor.platformRole} />
    </OpsSection>
  </>;
}
