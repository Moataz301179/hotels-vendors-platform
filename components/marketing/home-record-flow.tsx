"use client";

/**
 * The consolidated proof panel: one class, one frame, one state at a time.
 *
 * The class is the purchase record. Its five states (offer, price check,
 * delivery match, tax invoice, funding request) are frames of the same card,
 * and the step strip inside the card marks which one is on screen. The visual
 * carries the frame edge to edge; the words sit beside it.
 *
 * Field labels and the three check sentences are the copy lane's, verbatim.
 */

import type { CSSProperties, ReactNode } from "react";
import styles from "./home-record-flow.module.css";
import { RecordArtefact } from "./record-artefacts";

export type Locale = "en" | "ar";
export type Media = { src?: string; alt?: string };

const COPY = {
  en: {
    className: "From quote to payment",
    heading: "The purchase stays on one record.",
    line: "Each offer, price check, delivery match, tax invoice and funding request is recorded here.",
    record: "INV-2481 \u00b7 Supplier A",
    taxSheet: [
      ["Invoice", "INV-2481"],
      ["Supplier", "Supplier A"],
      ["Order", "PO-2481"],
      ["Receipt", "GRN-0412"],
    ],
    checks: [
      "The invoice matches the order.",
      "The supplier tax number matches.",
      "The buyer tax number matches.",
    ],
    cleared: "Cleared for settlement",
  },
  ar: {
    className: "\u0645\u0646 \u0627\u0644\u0639\u0631\u0636 \u0625\u0644\u0649 \u0627\u0644\u0633\u062f\u0627\u062f",
    heading: "\u062a\u0628\u0642\u0649 \u0639\u0645\u0644\u064a\u0629 \u0627\u0644\u0634\u0631\u0627\u0621 \u0639\u0644\u0649 \u0633\u062c\u0644 \u0648\u0627\u062d\u062f.",
    line: "\u064a\u064f\u0633\u062c\u0644 \u0647\u0646\u0627 \u0643\u0644 \u0639\u0631\u0636 \u0648\u0641\u062d\u0635 \u0633\u0639\u0631 \u0648\u0645\u0637\u0627\u0628\u0642\u0629 \u062a\u0633\u0644\u064a\u0645 \u0648\u0641\u0627\u062a\u0648\u0631\u0629 \u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a\u0629 \u0648\u0637\u0644\u0628 \u062a\u0645\u0648\u064a\u0644.",
    record: "INV-2481 \u00b7 \u0627\u0644\u0645\u0648\u0631\u062f \u0623",
    taxSheet: [
      ["\u0627\u0644\u0641\u0627\u062a\u0648\u0631\u0629", "INV-2481"],
      ["\u0627\u0644\u0645\u0648\u0631\u062f", "\u0627\u0644\u0645\u0648\u0631\u062f \u0623"],
      ["\u0623\u0645\u0631 \u0627\u0644\u0634\u0631\u0627\u0621", "PO-2481"],
      ["\u0645\u062d\u0636\u0631 \u0627\u0644\u0627\u0633\u062a\u0644\u0627\u0645", "GRN-0412"],
    ],
    checks: [
      "\u0627\u0644\u0641\u0627\u062a\u0648\u0631\u0629 \u0645\u0637\u0627\u0628\u0642\u0629 \u0644\u0623\u0645\u0631 \u0627\u0644\u0634\u0631\u0627\u0621.",
      "\u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u0636\u0631\u064a\u0628\u064a \u0644\u0644\u0645\u0648\u0631\u062f \u0645\u0637\u0627\u0628\u0642.",
      "\u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u0636\u0631\u064a\u0628\u064a \u0644\u0644\u0645\u0634\u062a\u0631\u064a \u0645\u0637\u0627\u0628\u0642.",
    ],
    cleared: "\u0645\u0641\u0631\u062c \u0639\u0646\u0647\u0627 \u0644\u0644\u062a\u0633\u0648\u064a\u0629",
  },
} as const;

type Copy = (typeof COPY)["en"] | (typeof COPY)["ar"];

function Icon({ i }: { i: number }) {
  return (
    <svg className={styles.icon} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
      {i === 0 ? (
        <>
          <path d="M3 1.5h6l4 4v9H3z" />
          <path d="M9 1.5v4h4" />
          <path d="M5.5 9h5M5.5 11.5h3" />
        </>
      ) : null}
      {i === 1 ? (
        <>
          <path d="M1.5 7.5 7.5 1.5H14.5v7L8.5 14.5z" />
          <circle cx="11.4" cy="4.6" r="1.1" />
        </>
      ) : null}
      {i === 2 ? <path d="M2.5 8.5 6 12l7.5-8" /> : null}
      {i === 3 ? (
        <>
          <path d="M8 1.5v8" />
          <path d="M4.8 6.6 8 9.8l3.2-3.2" />
          <path d="M1.8 13.5h12.4" />
        </>
      ) : null}
    </svg>
  );
}

function Check() {
  return (
    <svg className={styles.tick} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M2.5 8.5 6 12l7.5-8" />
    </svg>
  );
}

/* Five states run across four steps, so the mark travels the line: the
   dot sits at the state's own point and each step lights as it is passed. */
function Strip({ state }: { state: number }) {
  const p = (state - 1) / 4;
  const steps = p * 3;
  const parked = Math.abs(steps - Math.round(steps)) < 0.001;
  return (
    <div className={styles.strip} aria-hidden="true" style={{ "--p": p } as CSSProperties}>
      <span className={styles.stripLine} />
      <span className={styles.stripFill} />
      {[0, 1, 2, 3].map((i) => (
        <span
          className={styles.stripStep}
          key={i}
          data-done={steps >= i - 0.001 ? "true" : "false"}
          data-current={parked && i === Math.round(steps) ? "true" : "false"}
        >
          <Icon i={i} />
        </span>
      ))}
      {parked ? null : <span className={styles.stripDot} />}
    </div>
  );
}

/* The slot a bought photograph or a real screen drops into: a panel in the
   record's own row, the size of a sheet, so the picture reads as an object on
   the desk beside the documents. Empty, the row closes up and nothing moves. */
function MediaPanel({ src, alt }: { src?: string; alt?: string }) {
  if (!src) return null;
  return (
    <figure className={styles.mediaPanel}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.mediaImg} src={src} alt={alt ?? ""} />
    </figure>
  );
}

function Fields({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return (
    <dl className={styles.fields}>
      {rows.map(([k, v]) => (
        <div className={styles.fieldRow} key={k}>
          <dt>{k}</dt>
          <dd>
            <bdi>{v}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}

const STATE_WORD = {
  en: {
    1: "Awarded",
    2: "Price checked",
    3: "Delivered",
    4: "Invoiced",
    5: "With the funder",
  },
  ar: {
    1: "\u0645\u0631\u0633\u0649",
    2: "\u062a\u0645 \u0641\u062d\u0635 \u0627\u0644\u0633\u0639\u0631",
    3: "\u062a\u0645 \u0627\u0644\u062a\u0633\u0644\u064a\u0645",
    4: "\u0645\u0641\u0648\u062a\u0631\u0629",
    5: "\u0639\u0646\u062f \u0627\u0644\u0645\u0645\u0648\u0644",
  },
} as const;

function Visual({ state, t, media, locale }: { state: number; t: Copy; media?: Media; locale: Locale }) {
  const kinds = { 1: "offer", 2: "priceCheck", 3: "deliveryMatch", 5: "funding" } as const;
  const kind = kinds[state as 1 | 2 | 3 | 5];
  const word = STATE_WORD[locale][state as 1 | 2 | 3 | 4 | 5];

  return (
    <div
      className={styles.visual}
      data-artefact={kind ?? "invoice"}
      data-media={media?.src ? "true" : "false"}
    >
      <div className={styles.artefactSlot}>
        {kind ? (
          <RecordArtefact kind={kind} locale={locale} />
        ) : (
          <div className={styles.invoiceSheet}>
            <div className={styles.invoiceCol}>
              <Fields rows={t.taxSheet} />
            </div>
            <div className={styles.checkCol}>
              {t.checks.map((check) => (
                <div className={styles.checkRow} key={check}>
                  <span className={styles.checkMark}>
                    <Check />
                  </span>
                  <span className={styles.checkText}>{check}</span>
                </div>
              ))}
              <span className={styles.cleared}>{t.cleared}</span>
            </div>
            <MediaPanel src={media?.src} alt={media?.alt} />
          </div>
        )}
      </div>
      <div className={styles.stateBand}>
        <span className={styles.stateWord}>{word}</span>
      </div>
    </div>
  );
}

export function RecordStripGallery({ locale = "en" }: { locale?: Locale }): ReactNode {
  const t = COPY[locale];
  return (
    <section className={styles.root} dir={locale === "ar" ? "rtl" : "ltr"} lang={locale}>
      <div className={styles.gallery}>
        {[1, 2, 3, 4, 5].map((n) => (
          <div className={styles.galleryRow} key={n}>
            <span className={styles.galleryNum}>{String(n).padStart(2, "0")}</span>
            <div className={styles.galleryStrip}>
              <Strip state={n} />
            </div>
          </div>
        ))}
        <div className={styles.galleryCaption}>{t.className}</div>
      </div>
    </section>
  );
}

const STATES = [1, 2, 3, 4, 5] as const;

/** Handover width at each state boundary, in progress units. The outgoing
 *  state fades out across the first half, the incoming one rises across the
 *  second, so two headlines are never readable at the same time. */
const HANDOVER = 0.06;

export function HomeRecordFlow({
  locale = "en",
  progress = 0,
  staticMode = false,
  media,
}: {
  locale?: Locale;
  /** 0 to 1 across the five states. Renders a fixed state; the shell drives it
      from scroll and passes a value for tests and stills. */
  progress?: number;
  /** Renders the five states stacked at full opacity. The shell's
      reduced-motion branch renders this instead of animating. */
  staticMode?: boolean;
  media?: Media;
}): ReactNode {
  const t = COPY[locale];
  const clamped = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  const active = Math.round(clamped * (STATES.length - 1)) + 1;

  // Fade-through, not crossfade: the outgoing state is fully out before the
  // incoming one begins. The gap between them is one instant, not a blink.
  const slice = 1 / STATES.length;
  const half = HANDOVER / 2;
  const opacityOf = (n: number) => {
    const index = n - 1;
    const fadeIn = index === 0 ? 1 : Math.min(1, Math.max(0, (clamped - index * slice) / half));
    const fadeOut =
      index === STATES.length - 1
        ? 1
        : 1 - Math.min(1, Math.max(0, (clamped - ((index + 1) * slice - half)) / half));
    return Math.min(fadeIn, fadeOut);
  };
  const stateStyle = (n: number) => {
    const opacity = opacityOf(n);
    return {
      opacity,
      transform: `translateY(${(1 - opacity) * 24}px)`,
      visibility: (opacity > 0 ? "visible" : "hidden") as "visible" | "hidden",
      pointerEvents: (n === active ? "auto" : "none") as "auto" | "none",
    };
  };

  return (
    <section
      className={styles.root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      data-static={staticMode ? "true" : "false"}
      aria-label={t.className}
    >
      <div className={styles.stage}>
        {STATES.map((n) => (
          <article
            className={styles.panel}
            key={n}
            data-state={n}
            data-active={n === active ? "true" : "false"}
            aria-hidden={staticMode ? undefined : n !== active}
            style={staticMode ? undefined : stateStyle(n)}
          >
            <div className={styles.card}>
              <header className={styles.head}>
                <div className={styles.headMain}>
                  <span className={styles.className}>{t.className}</span>
                  <span className={styles.record}>{t.record}</span>
                </div>
                <div className={styles.headText}>
                  <h3 className={styles.heading}>{t.heading}</h3>
                  <p className={styles.line}>{t.line}</p>
                </div>
              </header>
              <Strip state={n} />
              <Visual state={n} t={t} media={media} locale={locale} />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default HomeRecordFlow;
