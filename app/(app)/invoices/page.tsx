import { getActor } from "@/lib/v2-auth";
import { InvoicesClient } from "@/components/v2/invoices-client";

export default async function InvoicesPage() {
  const actor = await getActor();
  const isReceivingClerk = actor?.platformRole === "HOTEL" && (actor as any).role === "RECEIVING_CLERK";
  if (isReceivingClerk) {
    return (
      <main className="shell" style={{ minHeight: "55vh", display: "grid", alignContent: "center", paddingTop: 56, paddingBottom: 56 }}>
        <div className="eyebrow">Access restricted</div>
        <h1 style={{ fontSize: "clamp(32px, 4vw, 48px)", letterSpacing: "-.04em", margin: "12px 0" }}>Invoices not available for receiving clerk.</h1>
        <p className="muted" style={{ maxWidth: 620, lineHeight: 1.7 }}>Receiving clerks can confirm quantities and receipt evidence, but cannot view invoice prices or financial invoice records.</p>
      </main>
    );
  }
  return <InvoicesClient />;
}
