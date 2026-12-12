"use client";
import Link from "next/link";
import { BrandPlate } from "./brand-plate";
import { useLanguage } from "@/lib/i18n/language-context";
export function HomeHovinSection() {
  const { isArabic } = useLanguage();
  return <section data-brand-section="hovin" className="brand-hovin" aria-labelledby="home-hovin-title"><div className="brand-shell">
    <p className="brand-label">HOVIN</p><h2 id="home-hovin-title">{isArabic ? "راجع الطلبات والتسليمات من هاتفك." : "Review orders and deliveries from your phone."}</h2>
    <div className="brand-hovin-grid"><div><p>Keep receiving work close to the delivery. Check quantities, record exceptions and keep the purchase record with the team.</p><ul><li>Review incoming deliveries.</li><li>Match received quantities to the order.</li><li>Attach evidence when a delivery differs.</li></ul><Link href="/hovin">Explore HOVIN →</Link>
      <div className="brand-phone"><p className="brand-label">HOVIN · Receiving</p><h3>Check the delivery.</h3><dl><div><dt>Purchase order</dt><dd>PO-2481</dd></div><div><dt>Bath towels</dt><dd>200 / 200</dd></div><div><dt>Bed linen</dt><dd>133 / 135</dd></div></dl><p>Record the two missing sets before accepting the invoice.</p></div>
    </div><BrandPlate plate="poolside" /></div>
  </div></section>;
}
