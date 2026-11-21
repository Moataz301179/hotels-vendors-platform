/**
 * Supplier financing outreach (EN + Egyptian Arabic) — real supplier onboarding emails.
 *
 * Sent ONLY through the live Hostinger SMTP path (reem@hotelsvendors.com) via
 * lib/notifications/email.ts. NO-FAKE-DATA: invites claim only what the product
 * actually does (readiness checklist, licensed funder referral, published 48h target).
 * They do NOT claim any supplier was approved/onboarded, and they never name the
 * licensed funder or expose a referral credential.
 *
 * The CTA routes to the readiness wizard, never directly to the funder.
 */

export const FINANCING_CTA_BASE =
  "https://www.hotelsvendors.com/onboarding/readiness?source=outreach";

export function ctaFor(num: number): string {
  return `https://www.hotelsvendors.com/onboarding/readiness?source=outreach&sourceId=${num}`;
}

export function financingEmailSubject(lang: "en" | "ar"): string {
  return lang === "ar"
    ? "تحقق من أهليتك للتمويل من خلال HotelsVendors"
    : "Check your financing readiness with HotelsVendors";
}

export function financingWelcomeHtml(lang: "en" | "ar", company: string, num: number): string {
  const cta = ctaFor(num);
  const brandGreen = "#314B43";
  const gold = "#8a6d3b";
  const dark = "#111827";

  if (lang === "ar") {
    return `
    <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: ${dark}; direction: rtl; text-align: right;">
      <h2 style="color: ${brandGreen}; margin: 0 0 4px;">${company}</h2>
      <p style="margin: 0 0 16px; font-size: 12px; color: ${gold}; font-weight: 600;">تحقق من أهليتك للتمويل — HotelsVendors</p>
      <p>مرحباً فريق ${company}،</p>
      <p>إذا كُنتُمْ تُورّدون للفنادق، فتأخّر السداد هو التكلفة الحقيقية التي تتحمّلونها. يمكنكم التحقق من أهليتكم للتمويل من خلال قائمة التحقق الخاصة بـ HotelsVendors، وتحديد ما إذا كنتم تستوفون معايير الممول المرخص المنشورة.</p>
      <ul style="font-size: 14px; line-height: 1.7; padding-right: 18px;">
        <li>قائمة تحقّق من الجاهزية ضدّ معايير منشورة</li>
      <li>توجيه إلى ممول مرخص عند الاستكمال</li>
        <li>لا تكامل ولا رسوم للبدء</li>
      </ul>
      <a href="${cta}" style="display: inline-block; padding: 12px 26px; background: ${brandGreen}; color: #fff; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 16px 0;">ابدأ التحقق الآن</a>
      <p style="font-size: 12px; color: #666; border-top: 1px solid #eee; padding-top: 12px;">تم الإرسال من HotelsVendors · مع تحيات فريق HotelsVendors</p>
    </div>`;
  }

  // English
  return `
  <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: ${dark};">
    <h2 style="color: ${brandGreen}; margin: 0 0 4px;">${company}</h2>
    <p style="margin: 0 0 16px; font-size: 12px; color: ${gold}; font-weight: 600;">Financing Readiness — HotelsVendors</p>
    <p>Hello ${company} team,</p>
    <p>If your business carries unpaid invoices, late payment is the real cost you bear. You can check your readiness against a licensed funder's published criteria through HotelsVendors — no application is sent until you choose to continue.</p>
    <ul style="font-size: 14px; line-height: 1.7;">
      <li>Readiness checklist against published criteria</li>
      <li>Referral to a licensed funder when complete</li>
      <li>No integration and no fees to start</li>
    </ul>
    <a href="${cta}" style="display: inline-block; padding: 12px 26px; background: ${brandGreen}; color: #fff; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 16px 0;">Start Readiness Checklist</a>
    <p style="font-size: 12px; color: #666; border-top: 1px solid #eee; padding-top: 12px;">Sent by HotelsVendors · Best regards, the HotelsVendors team</p>
  </div>`;
}

export function financingWelcomeText(lang: "en" | "ar", company: string, num: number): string {
  const cta = ctaFor(num);
  if (lang === "ar") {
    return `مرحباً فريق ${company}،

إذا كُنتُمْ تُورّدون للفنادق، يمكنكم التحقق من أهليتكم للتمويل من خلال HotelsVendors ضدّ معايير الممول المرخص المنشورة.

• قائمة تحقّق من الجاهزية ضدّ معايير منشورة
• توجيه إلى ممول مرخص عند الاستكمال
• بدون تكامل أو رسوم

ابدأ التحقق الآن:
${cta}

فريق HotelsVendors`;
  }
  return `Hello ${company} team,

If your business carries unpaid invoices, late payment is the real cost you bear. You can check your readiness against a licensed funder's published criteria through HotelsVendors — no application is sent until you choose to continue.

• Readiness checklist against published criteria
• Referral to a licensed funder when complete
• No integration or fees to start

Start the readiness checklist:
${cta}

Best regards,
The HotelsVendors team`;
}

/** Force a language OR detect from company/location latin vs arabic presence. */
export function detectLang(name: string): "en" | "ar" {
  return /[\u0600-\u06FF]/.test(name) ? "ar" : "en";
}
