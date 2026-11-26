"use client";

import Link from "next/link";
import { useId } from "react";
import { Brand } from '@/components/v2/brand';
import { useLanguage } from "@/lib/i18n/language-context";
import type { TranslationKey } from "@/lib/i18n/translations";
import styles from "./site-footer.module.css";
function Social({ kind, gradientId }: { kind: "facebook" | "instagram" | "linkedin"; gradientId?: string }) {
  if (kind === "facebook") return <svg aria-hidden viewBox="0 0 24 24" className={`${styles.socialIcon} ${styles.socialFacebook}`} fill="currentColor"><path d="M13.6 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5H17V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.5v3h2.8v8h3.3Z" /></svg>;
  if (kind === "instagram") {
    const stroke = gradientId ? `url(#${gradientId})` : "currentColor";
    return (
      <svg aria-hidden viewBox="0 0 24 24" className={`${styles.socialIconStroke} ${styles.socialInstagram}`} strokeWidth="1.8">
        {gradientId ? (
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" className={styles.instagramStopGold} />
              <stop offset="48%" className={styles.instagramStopPink} />
              <stop offset="100%" className={styles.instagramStopPurple} />
            </linearGradient>
          </defs>
        ) : null}
        <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" stroke={stroke} />
        <circle cx="12" cy="12" r="4" stroke={stroke} />
        <circle cx="17.4" cy="6.7" r=".9" fill={stroke} stroke="none" />
      </svg>
    );
  }
  return <svg aria-hidden viewBox="0 0 24 24" className={`${styles.socialIcon} ${styles.socialLinkedin}`} fill="currentColor"><path d="M6.4 8.3H3.2V21h3.2V8.3Zm.2-3.9C6.6 3.3 5.8 2.5 4.8 2.5S3 3.3 3 4.4s.8 1.9 1.8 1.9 1.8-.8 1.8-1.9ZM21 13.7c0-3.8-2-5.6-4.8-5.6-2.2 0-3.2 1.2-3.8 2.1V8.3H9.2V21h3.2v-6.3c0-1.7.3-3.3 2.4-3.3 2 0 2.1 1.9 2.1 3.4V21H20v-6.3Z" /></svg>;
}
export function SiteFooter() {
  const { t } = useLanguage();
  const instagramGradientId = `hv-instagram-${useId().replace(/:/g, "")}`;
  return <footer className={`${styles.footer} hv-site-footer`} data-public-chrome><div className={styles.inner}>
    <div className={styles.grid}>
      <div className={styles.brandCol}><Brand /><p className={styles.brandText}>{t("footer.brand")}</p><figure className={styles.etaSealFigure}><img className={styles.etaSeal} src="/eta-seal.png" width={48} height={48} alt="Egyptian Tax Authority seal" /><figcaption style={{ fontSize: 11, opacity: 0.75, marginTop: 4 }}>Egyptian Tax Authority seal</figcaption></figure><div className={styles.socialRow}><span className={styles.socialLabel}>{t("footer.follow")}</span><a href="https://facebook.com/hotelsvendors" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className={styles.socialLink}><Social kind="facebook" /></a><a href="https://instagram.com/hotelsvendors" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={styles.socialLink}><Social kind="instagram" gradientId={instagramGradientId} /></a><a href="https://linkedin.com/company/hotelsvendors" target="_blank" rel="noopener noreferrer" aria-label="HOTELSVENDORS on LinkedIn" className={styles.socialLink}><Social kind="linkedin" /></a></div></div>
      <FooterColumn title={t("footer.platform")} links={[["/platform",t("footer.howItWorks")],["/marketplace",t("nav.catalogue")],["/solutions",t("footer.marketInsights")],["/eta-connect",t("footer.eInvoicing")],["/login",t("nav.signIn")]]} />
      <FooterColumn title={t("footer.partners")} links={[["/solutions/suppliers",t("footer.vendors")],["/solutions/carriers",t("footer.logistics")],["/solutions/funders",t("footer.finance")],["/contact",t("footer.partnerEnquiries")]]} />
      <FooterColumn title={t("footer.company")} links={[["/about",t("nav.about")],["/investors",t("nav.investors")],["/support",t("nav.support")],["/contact",t("nav.contact")]]} />
      <FooterColumn title={t("footer.legal")} links={[["/privacy",t("footer.privacy")],["/terms",t("footer.terms")]]} />
    </div><div className={styles.bottom}>&copy; {new Date().getFullYear()} {t("footer.rights")}</div>
  </div></footer>;
}

function FooterColumn({ title, links }: { title: string; links: Array<[string, string]> }) {
  return <div className={styles.linksCol}><div className={styles.heading}>{title}</div><ul className={styles.links}>{links.map(([href, label]) => <li key={href + label}><Link href={href} className={styles.link}>{label}</Link></li>)}</ul></div>;
}
