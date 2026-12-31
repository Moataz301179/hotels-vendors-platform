"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import type { Action, Bi, PainLedContent } from "./types";
import styles from "./pain-led-page.module.css";

function useBi() {
  const { locale, isArabic } = useLanguage();
  const index = (isArabic || locale === "ar") ? 1 : 0;
  return (value: Bi) => value[index];
}

function PageAction({ action, primary }: { action: Action; primary?: boolean }) {
  const bi = useBi();
  const label = bi(action.label);
  if (action.variant === "link") {
    return (
      <Link href={action.href} className={styles.textLink}>
        {label}
        <ArrowRight size={15} aria-hidden="true" />
      </Link>
    );
  }
  return (
    <Link href={action.href} className={primary ? styles.primary : styles.secondary}>
      {label}
      <ArrowRight size={15} aria-hidden="true" />
    </Link>
  );
}

export function PainLedPage({ content, beforeClose }: { content: PainLedContent; beforeClose?: ReactNode }) {
  const bi = useBi();
  const { isArabic, locale, t } = useLanguage();
  const rtl = isArabic || locale === "ar";

  return (
    <main className={styles.page} dir={rtl ? "rtl" : "ltr"}>
      <section className={styles.hero}>
        <div className={`${styles.shell} ${content.image ? styles.heroGrid : ""}`}>
          <div>
            <p className={styles.eyebrow}>{bi(content.eyebrow)}</p>
            <h1 className={styles.title}>{bi(content.title)}</h1>
            <p className={styles.lead}>{bi(content.lead)}</p>
            {content.actions?.length ? (
              <div className={styles.actions}>
                {content.actions.map((action, index) => (
                  <PageAction key={`${action.href}-${index}`} action={action} primary={index === 0} />
                ))}
              </div>
            ) : null}
          </div>
          {content.image ? (
            <div className={styles.heroImage}>
              <Image
                src={content.image.src}
                alt={bi(content.image.alt)}
                fill
                sizes="(max-width: 900px) 100vw, 46vw"
                priority
              />
            </div>
          ) : null}
        </div>
      </section>

      <section className={styles.problemSection} aria-labelledby="page-problems-title">
        <div className={styles.shell}>
          <div className={styles.sectionHead}>
            <div>
              <p className={styles.eyebrow}>{bi(content.problems.eyebrow)}</p>
              <h2 id="page-problems-title" className={styles.heading}>{bi(content.problems.title)}</h2>
            </div>
            {content.problems.lead ? <p className={styles.sectionLead}>{bi(content.problems.lead)}</p> : null}
          </div>
          <div className={styles.problemList}>
            {content.problems.items.map((item, index) => (
              <article key={bi(item.title)} className={styles.problem}>
                <span className={styles.problemIndex} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{bi(item.title)}</h3>
                  <p>{bi(item.body)}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.resolutionSection} aria-labelledby="page-resolution-title">
        <div className={styles.shell}>
          <div className={styles.sectionHead}>
            <div>
              <p className={styles.eyebrow}>{bi(content.resolution.eyebrow)}</p>
              <h2 id="page-resolution-title" className={styles.heading}>{bi(content.resolution.title)}</h2>
            </div>
            {content.resolution.lead ? <p className={styles.sectionLead}>{bi(content.resolution.lead)}</p> : null}
          </div>
          <ol className={styles.stepList}>
            {content.resolution.steps.map((step, index) => (
              <li key={bi(step.title)} className={styles.step}>
                <span className={styles.stepIndex} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <div className={styles.stepBody}>
                  <h3>{bi(step.title)}</h3>
                  <p>{bi(step.body)}</p>
                </div>
                {step.owner ? <span className={styles.owner}>{bi(step.owner)}</span> : null}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {content.founder ? (
        <section className={styles.founderSection} aria-labelledby="page-founder-title">
          <div className={styles.shell}>
            {(() => {
              const key = (value: string) => value.replace(/^t\("|"\)$/g, "");
              return (
                <>
                  <p className={styles.eyebrow}>{t(key(content.founder.eyebrowKey))}</p>
                  <h2 id="page-founder-title" className={styles.heading}>{t(key(content.founder.titleKey))}</h2>
                  <p className={styles.founderName}>{t(key(content.founder.nameKey))}</p>
                  <div className={styles.founderBody}>
                    <p>{t(key(content.founder.experienceKey))}</p>
                    <p>{t(key(content.founder.originKey))}</p>
                    <p>{t(key(content.founder.todayKey))}</p>
                  </div>
                </>
              );
            })()}
          </div>
        </section>
      ) : null}

      {content.tools?.items.length ? (
        <section className={styles.toolSection} aria-labelledby="page-tools-title">
          <div className={styles.shell}>
            <div className={styles.sectionHead}>
              <div>
                <p className={styles.eyebrow}>{bi(content.tools.eyebrow)}</p>
                <h2 id="page-tools-title" className={styles.heading}>{bi(content.tools.title)}</h2>
              </div>
              {content.tools.lead ? <p className={styles.sectionLead}>{bi(content.tools.lead)}</p> : null}
            </div>
            <div className={styles.toolGrid}>
              {content.tools.items.map((tool, index) => (
                <article key={bi(tool.name)} className={styles.tool}>
                  <span className={styles.toolIndex} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <h3>{bi(tool.name)}</h3>
                  <p className={styles.toolSolves}>{bi(tool.solves)}</p>
                  <p>{bi(tool.body)}</p>
                  {tool.cta ? <PageAction action={tool.cta} /> : null}
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {content.boundaries?.items.length ? (
        <section className={styles.boundarySection} aria-labelledby="page-boundaries-title">
          <div className={styles.shell}>
            <div className={styles.sectionHead}>
              <div>
                <p className={styles.eyebrow}>{bi(content.boundaries.eyebrow)}</p>
                <h2 id="page-boundaries-title" className={styles.heading}>{bi(content.boundaries.title)}</h2>
              </div>
              {content.boundaries.lead ? <p className={styles.sectionLead}>{bi(content.boundaries.lead)}</p> : null}
            </div>
            <div className={styles.boundaryGrid}>
              {content.boundaries.items.map((item) => (
                <article key={bi(item.title)} className={styles.boundary}>
                  <Check size={18} aria-hidden="true" />
                  <div>
                    <h3>{bi(item.title)}</h3>
                    <p>{bi(item.body)}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {beforeClose}

      <section className={styles.closeSection}>
        <div className={styles.shell}>
          <div className={styles.closePanel}>
            <div>
              <h2>{bi(content.close.title)}</h2>
              <p>{bi(content.close.body)}</p>
            </div>
            <div className={styles.closeActions}>
              {content.close.actions.map((action, index) => (
                <PageAction key={`${action.href}-${index}`} action={action} primary={index === 0} />
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
