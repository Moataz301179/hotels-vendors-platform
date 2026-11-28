import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from "@/lib/auth/eligibility";

function extractField(text: string, patterns: RegExp[]) {
  for (const p of patterns) {
    const m = text.match(p);
    if (m?.[1]) return m[1].trim();
  }
  return "";
}

export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "ADMIN") {
    try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === "ACTIVE_ELIGIBILITY_REQUIRED") return NextResponse.json({ error: "ACTIVE_ELIGIBILITY_REQUIRED" }, { status: 403 }); throw e; }
  }
  const body = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text : "";
  const fileName = typeof body?.fileName === "string" ? body.fileName : "";
  if (!text) return NextResponse.json({ error: "Invoice text is required for draft extraction. Human review required before submission." }, { status: 400 });

  const draft = {
    invoiceNumber: extractField(text, [/invoice\s*(?:no|number|#)?[:\s]*([A-Z0-9\-\/]+)/i, /INV[-\s]?([A-Z0-9\-\/]+)/i]) || fileName.replace(/\.[^.]+$/, "").slice(0, 40),
    issueDate: extractField(text, [/issue\s*date[:\s]*([0-9]{4}-[0-9]{2}-[0-9]{2}|[0-9]{1,2}[\/\-][0-9]{1,2}[\/\-][0-9]{2,4})/i]),
    dueDate: extractField(text, [/due\s*date[:\s]*([0-9]{4}-[0-9]{2}-[0-9]{2}|[0-9]{1,2}[\/\-][0-9]{1,2}[\/\-][0-9]{2,4})/i]),
    subtotal: extractField(text, [/subtotal[:\s]*([0-9,.]+)/i]),
    vatAmount: extractField(text, [/vat(?: amount)?[:\s]*([0-9,.]+)/i, /tax[:\s]*([0-9,.]+)/i]),
    total: extractField(text, [/total[:\s]*([0-9,.]+)/i, /amount due[:\s]*([0-9,.]+)/i]),
  };

  return NextResponse.json({
    draft,
    requiresHumanReview: true,
    autoApprove: false,
    note: "Extracted fields are draft suggestions only. Review and submit manually; no auto-approval.",
  });
}
