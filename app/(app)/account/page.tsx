import { OpsHeader, OpsSection } from "@/components/ops/primitives";
import { DeviceCapabilities } from "@/components/v2/device-capabilities";
import { ProfileCompletionForm, type ProfileCompletionState } from "@/components/v2/profile-completion-form";
import { requireActorRole } from "@/lib/v2-auth";
import { prisma } from "@/lib/prisma";

async function loadProfileCompletion(actor: { platformRole: string; tenantId: string; hotelId: string | null; supplierId: string | null }): Promise<ProfileCompletionState | null> {
  if (actor.platformRole !== "HOTEL" && actor.platformRole !== "SUPPLIER") return null;
  const tenant = await prisma.tenant.findFirst({ where: { id: actor.tenantId, deletedAt: null }, select: { taxId: true, verificationStatus: true } });
  if (actor.platformRole === "HOTEL") {
    const hotel = await prisma.hotel.findFirst({
      where: { tenantId: actor.tenantId, ...(actor.hotelId ? { id: actor.hotelId } : {}), deletedAt: null },
      select: { name: true, commercialReg: true },
    });
    return {
      orgName: hotel?.name ?? "",
      commercialReg: hotel?.commercialReg ?? "",
      taxId: tenant?.taxId ?? null,
      taxStatus: tenant?.verificationStatus ?? "UNVERIFIED",
    };
  }
  const supplier = await prisma.supplier.findFirst({
    where: { tenantId: actor.tenantId, ...(actor.supplierId ? { id: actor.supplierId } : {}), deletedAt: null },
    select: { name: true, commercialReg: true },
  });
  return {
    orgName: supplier?.name ?? "",
    commercialReg: supplier?.commercialReg ?? "",
    taxId: tenant?.taxId ?? null,
    taxStatus: tenant?.verificationStatus ?? "UNVERIFIED",
  };
}

export default async function AccountPage() {
  const actor = await requireActorRole(["HOTEL", "SUPPLIER", "SHIPPING", "FACTORING", "ADMIN"]);
  const profile = await loadProfileCompletion(actor);
  return <>
    <OpsHeader
      eyebrow="Account"
      title="What this device can do"
      lead="The same account on two devices. This list comes from the capability matrix, so it says what this role can actually do here and on the HOVIN phone."
    />
    {profile ? (
      <OpsSection title="Profile completion" hint="Commercial registration is required before RFQ, purchase orders or funding. Tax-ID verification remains a separate admin decision; ETA document UUIDs are issued per invoice.">
        <ProfileCompletionForm initial={profile} />
      </OpsSection>
    ) : null}
    <OpsSection title="Capabilities for this role" hint="English and Arabic follow the workspace language.">
      <DeviceCapabilities role={actor.platformRole} />
    </OpsSection>
  </>;
}
