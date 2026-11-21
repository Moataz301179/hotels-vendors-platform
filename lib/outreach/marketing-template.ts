/**
 * HotelsVendors marketing email (English) — sells the HotelsVendors service with
 * an attached financing-readiness path to a licensed funder.
 *
 * HONESTY (NO-FAKE-DATA): only markets what the product genuinely does —
 * procurement SaaS, readiness checklist against published criteria, and referral
 * to a licensed funder. It does NOT name the funder, expose a referral credential,
 * or invent revenue, onboardings, or guarantees. The CTA routes through the
 * readiness wizard, never directly to the funder.
 */

export const HV_CTA = "https://www.hotelsvendors.com/onboarding/readiness?source=marketing-edge";

export function hvMarketingSubject(): string {
  return "Procurement that connects you to licensed financing";
}

export function hvMarketingHtml(company: string, num: number): string {
  const cta = `https://www.hotelsvendors.com/onboarding/readiness?source=marketing-edge&sourceId=${num}`;
  const green = "#314B43";
  const gold = "#8a6d3b";
  const dark = "#111827";
  return `
  <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: ${dark};">
    <h2 style="color: ${green}; margin: 0 0 4px;">${company}</h2>
    <p style="margin: 0 0 16px; font-size: 12px; color: ${gold}; font-weight: 600;">HotelsVendors × Financing Readiness</p>
    <p>Hello ${company} team,</p>
    <p>You already know the strain of unpaid invoices — cash sits in your debtors&#8217; books while you carry supplier costs. <strong>HotelsVendors</strong> is procurement software with an embedded answer: buy the way you buy today, and check your readiness against a licensed funder&#8217;s published criteria through our platform.</p>
    <ul style="font-size: 14px; line-height: 1.7;">
      <li>Same working-capital credit assessment on your invoices</li>
      <li>Referral to a licensed funder when ready</li>
      <li>ETA-verified, no integration needed to start</li>
    </ul>
    <p style="font-size: 14px;">Start your financing readiness check through the HotelsVendors portal:</p>
    <a href="${cta}" style="display: inline-block; padding: 12px 26px; background: ${green}; color: #fff; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 12px 0;">Start Readiness Checklist</a>
    <p style="font-size: 12px; color: #666; border-top: 1px solid #eee; padding-top: 12px;">Sent by HotelsVendors · If this isn&#8217;t relevant, we apologise — reply &#8220;unsubscribe&#8221; and we&#8217;ll remove you.</p>
  </div>`;
}

export function hvMarketingText(company: string, num: number): string {
  const cta = `https://www.hotelsvendors.com/onboarding/readiness?source=marketing-edge&sourceId=${num}`;
  return `Hello ${company} team,

You already know the strain of unpaid invoices — cash sits in your debtors' books while you carry supplier costs.

HotelsVendors is procurement software with an embedded answer: buy the way you buy today, and check your readiness against a licensed funder&#8217;s published criteria through our platform.

• Same working-capital credit assessment on your invoices
• Referral to a licensed funder when ready
• ETA-verified, no integration needed to start

Start your financing readiness check:
${cta}

Sent by HotelsVendors · reply "unsubscribe" to opt out.`;
}
