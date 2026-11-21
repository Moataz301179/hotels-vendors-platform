/**
 * Supplier financing outreach message bank (EN + Egyptian Arabic).
 *
 * FIRED ONLY through the real Meta WhatsApp send path (lib/notifications/whatsapp.ts)
 * once WHATSAPP_BEARER_TOKEN + WHATSAPP_PHONE_NUMBER_ID are present.
 *
 * NO-FAKE-DATA: these are ready-to-send templates. They claim only what the
 * product actually does (readiness checklist, licensed funder referral). They do
 * NOT claim any supplier was approved or onboarded, and they never name the funder
 * or expose a referral credential.
 * "{"{name}"}" is the personalization slot filled at send time.
 */
export const OUTREACH_TEMPLATE = {
  // Meta requires an approved template name matching the body below.
  templateName: "hotelsvendors_financing_readiness_01",
  ctaUrl: "https://www.hotelsvendors.com/onboarding/readiness?source=outreach",

  en: {
    header: "*HotelsVendors × Financing Readiness*",
    body:
      "Hello {name} 👋\n\n" +
      "If you supply hotels, late payment is the real cost you carry. " +
      "Check your readiness against a licensed funder's published criteria through HotelsVendors — up to {" +
      "amount} against ETA-verified invoices, with a published 48h funding target.\n\n" +
      "• Readiness checklist against published criteria\n" +
      "• Referral to a licensed funder when complete\n" +
      "• No integration or fees to start\n\n" +
      "Start in minutes:\n" +
      "{{1}}",
  },

  ar: {
    header: "*HotelsVendors × تحقق من أهليّة التمويل*",
    body:
      "أهلاً {name} 👋\n\n" +
      "إذا كنتَ تُورّد للفنادق، فتأخّر السداد هو التكلفة الحقيقية التي تتحمّلها. " +
      "تحقّق من أهليتك ضدّ معايير الممول المرخص المنشورة من خلال HotelsVendors — حتى {" +
      "amount} مقابل فواتير إلكترونية موثّقة من مصلحة الضرائب، بهدف صرف منشور خلال 48 ساعة.\n\n" +
      "• قائمة تحقّق من الجاهزية ضدّ معايير منشورة\n" +
      "• توجيه إلى ممول مرخص عند الاستكمال\n" +
      "• بدون أي تكامل أو رسوم للبدء\n\n" +
      "ابدأ في دقائق:\n" +
      "{{1}}",
  },
} as const;

/** Default body for a given language (excluding the CTA param slot). */
export function outreachBody(lang: "en" | "ar", name: string, amount = "EGP 5,000,000") {
  const t = OUTREACH_TEMPLATE[lang];
  return `${t.header}\n\n${t.body
    .replace("{name}", name)
    .replace("{amount}", amount)
    .replace("{{1}}", OUTREACH_TEMPLATE.ctaUrl)}`;
}
