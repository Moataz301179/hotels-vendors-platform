import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/lib/i18n/translations";
import { canonicalUrl, localePath } from "@/lib/seo";
import type { SeoEntry } from "@/lib/seo/seo-pages";
import styles from "./seo-landing-page.module.css";

const HOTEL_CTA = { en: "Register as Hotel", ar: "سجل كفندق" } as const;
const SUPPLIER_CTA = { en: "Register as Supplier", ar: "سجل كمورد" } as const;

/** JSON-LD strings are authored here, never supplied by a query parameter. */
function jsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function SeoLandingPage({
  entry,
  locale,
  path,
}: {
  entry: SeoEntry;
  locale: Locale;
  path: string;
}) {
  const currentUrl = canonicalUrl(localePath(path, locale));

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${currentUrl}#breadcrumb`,
    itemListElement: entry.breadcrumb.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.label,
      item: crumb.href
        ? canonicalUrl(localePath(crumb.href, locale))
        : currentUrl,
    })),
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${currentUrl}#faq`,
    mainEntity: entry.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };

  // Product nodes deliberately carry no `offers`: prices, stock and supplier
  // identity stay behind the authenticated commercial workflow.
  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${currentUrl}#references`,
    name: entry.referencesTitle,
    inLanguage: locale,
    itemListElement: entry.references.map((name, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Product",
        name,
        category: entry.h1,
        image: canonicalUrl(entry.image),
      },
    })),
  };

  // The marketing layout already provides the document <main>; a second one
  // would violate the landmark structure screen readers rely on.
  return (
    <div className={`hv-public-page ${styles.page}`}>
      <nav className={styles.breadcrumbs} aria-label={locale === "ar" ? "مسار التنقل" : "Breadcrumb"}>
        <ol>
          {entry.breadcrumb.map((crumb, index) => (
            <li key={`${crumb.label}-${index}`}>
              {crumb.href ? (
                <Link href={localePath(crumb.href, locale)}>{crumb.label}</Link>
              ) : (
                <span aria-current="page">{crumb.label}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <section className="hv-public-hero" aria-labelledby="seo-h1">
        <div className={`shell ${styles.heroGrid}`}>
          <div>
            <h1 id="seo-h1">{entry.h1}</h1>
            <p>{entry.lead}</p>
            <div className={styles.actions}>
              <Link href="/hotels/join" className={styles.ctaButton}>
                {HOTEL_CTA[locale]}
              </Link>
              <Link href="/suppliers/join" className={styles.secondaryButton}>
                {SUPPLIER_CTA[locale]}
              </Link>
            </div>
          </div>
          <div className={styles.media}>
            <Image
              src={entry.image}
              alt={entry.imageAlt}
              fill
              sizes="(max-width: 820px) 100vw, 45vw"
              className={styles.image}
              priority
            />
          </div>
        </div>
      </section>

      {entry.sections.map((section) => (
        <section className={`hv-public-section ${styles.section}`} key={section.heading}>
          <div className="shell">
            <div className={styles.sectionGrid}>
              <h2>{section.heading}</h2>
              <div>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                ))}
                {section.bullets ? (
                  <ul>
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      ))}

      <section className="hv-public-alt-section" aria-labelledby="seo-references">
        <div className="shell">
          <h2 id="seo-references">{entry.referencesTitle}</h2>
          <ul className={styles.references}>
            {entry.references.map((reference) => (
              <li key={reference}>{reference}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`hv-public-section ${styles.faq}`} aria-labelledby="seo-faq">
        <div className="shell">
          <h2 id="seo-faq">
            {locale === "ar" ? "الأسئلة الشائعة" : "Frequently asked questions"}
          </h2>
          {entry.faqs.map((faq) => (
            <details key={faq.question}>
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="hv-public-close">
        <div className="shell">
          <h2>
            {locale === "ar"
              ? "ابدأ بطلب منظّم"
              : "Start with a structured requirement"}
          </h2>
          <div className={styles.actions}>
            <Link href="/hotels/join" className={styles.ctaButton}>
              {HOTEL_CTA[locale]}
            </Link>
            <Link href="/suppliers/join" className={styles.secondaryButton}>
              {SUPPLIER_CTA[locale]}
            </Link>
          </div>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(itemListSchema) }}
      />
    </div>
  );
}
