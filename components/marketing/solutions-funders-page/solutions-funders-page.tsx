"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { useLanguage } from "@/lib/i18n/language-context";
import { EditorialReveal, HairlineExpand } from "@/components/marketing/motion-primitives";
import styles from "./solutions-funders-page.module.css";

const PARTNER_MAILTO = "mailto:support@hotelsvendors.com";

/* The evidence set a referral waits on. The referral opens only when all four hold. */
const EVIDENCE = [
  {
    label: ["Delivery confirmed against the order", "تأكيد التسليم مقابل الأمر"],
    state: ["CONFIRMED", "مؤكَّد"],
  },
  {
    label: ["Receipt accepted at the dock", "استلام مقبول عند الرصيف"],
    state: ["ACCEPTED", "مقبول"],
  },
  {
    label: ["E-invoice cleared", "فاتورة إلكترونية معتمدة"],
    state: ["CLEARED", "معتمدة"],
  },
  {
    label: ["Guarantee recorded", "ضمان مسجَّل"],
    state: ["RECORDED", "مسجَّل"],
  },
] as const;

const LAST_STEP = EVIDENCE.length; /* after all rows hold, the referral unlocks */

function EvidenceMoment() {
  const { isArabic } = useLanguage();
  const reduce = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const inView = useInView(panelRef, { once: true, amount: 0.35 });
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!inView || reduce) return;
    if (step >= LAST_STEP) return;
    const timer = window.setTimeout(() => setStep((s) => s + 1), 850);
    return () => window.clearTimeout(timer);
  }, [inView, step, reduce]);

  const current = reduce ? LAST_STEP : step;
  const unlocked = current >= LAST_STEP;

  return (
    <div ref={panelRef} className={styles.evidencePanel}>
      <div className={styles.evidenceHead}>
        <span className={styles.evidenceTag}>
          {isArabic ? "حزمة الأدلة" : "Evidence packet"}
        </span>
        <span className={styles.evidenceTagMuted}>
          {isArabic ? "يُحال بعد اكتمال الأربعة" : "Referred once all four hold"}
        </span>
      </div>
      <ul className={styles.evidenceList}>
        {EVIDENCE.map((item, index) => {
          const holds = current > index;
          return (
            <li
              key={item.state[0]}
              className={[styles.evidenceRow, holds ? styles.evidenceRowHolds : ""].join(" ")}
            >
              <span className={styles.evidenceIndex} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className={styles.evidenceLabel}>
                {isArabic ? item.label[1] : item.label[0]}
              </span>
              <span className={styles.evidenceState} data-holds={holds || undefined}>
                {holds ? (isArabic ? item.state[1] : item.state[0]) : isArabic ? "بانتظار" : "WAITING"}
              </span>
              <span
                className={[styles.evidenceTick, holds ? styles.evidenceTickOn : ""].join(" ")}
                aria-hidden="true"
              />
            </li>
          );
        })}
      </ul>
      <div className={styles.unlockRow} data-unlocked={unlocked || undefined}>
        <span className={styles.unlockDot} aria-hidden="true" />
        <span className={styles.unlockLabel}>
          {unlocked
            ? isArabic
              ? "الإحالة مفتوحة — بجميع الأدلة الأربعة."
              : "Referral open — all four facts hold."
            : isArabic
              ? "الإحالة تنتظر اكتمال الأدلة."
              : "Referral waiting on the evidence."}
        </span>
      </div>
    </div>
  );
}

const PROBLEMS = [
  {
    title: ["Evidence arrives in pieces.", "الأدلة تصل متفرقة."],
    body: [
      "Delivery, acceptance and invoice status come from three conversations with three people, and none of them share a trail.",
      "التسليم والقبول وحالة الفاتورة تأتي من ثلاث مكالمات مع ثلاثة أشخاص، بلا مسار مشترك بينها.",
    ],
  },
  {
    title: ["Consent is impossible to show.", "الموافقة يستحيل إثباتها."],
    body: [
      "Nobody can prove which organisation granted access, to which records, or until when.",
      "لا أحد يستطيع إثبات أي مؤسسة منحت الوصول، وإلى أي سجلات، وإلى متى.",
    ],
  },
  {
    title: ["The file reaches you second-hand.", "الملف يصلك متداولًا."],
    body: [
      "By the time the packet is complete enough to read, the decision it should have supported has already aged.",
      "بحلول اللحظة التي تكتمل فيها الحزمة بما يكفي للقراءة، يكون القرار الذي كان يجب أن تسانده قد تقادم.",
    ],
  },
] as const;

const PACKET = [
  {
    title: ["A workspace scoped to your organisation.", "مساحة محددة بنطاق مؤسستك."],
    body: [
      "Your assigned team sees only the packet it was granted. Every access is recorded against the grant that allowed it.",
      "يرى فريقك المسند الحزمة الممنوحة له فقط. ويُسجَّل كل وصول مقابل التفويض الذي سمح به.",
    ],
  },
  {
    title: ["Evidence in sequence.", "أدلة بتسلسلها."],
    body: [
      "Delivery confirmation, accepted receipt, cleared e-invoice and recorded guarantee arrive in the order they happened, each tied to the purchase it belongs to.",
      "يأتي تأكيد التسليم والاستلام المقبول والفاتورة الإلكترونية المعتمدة والضمان المسجَّل بترتيب وقوعها، وكلٌّ مرتبط بالشراء الذي يخصه.",
    ],
  },
  {
    title: ["Your outcome, your reference.", "نتيجتك، ومرجعك."],
    body: [
      "Your team records under review, approved, disbursed, settled or defaulted, with your own external reference attached.",
      "يسجل فريقك الحالة: قيد المراجعة أو مقبول أو مصروف أو مسدد أو متعثر، مع مرجعك الخارجي الخاص.",
    ],
  },
  {
    title: ["The decision stays yours.", "القرار يبقى لك."],
    body: [
      "HotelsVendors holds no underwriting authority. Pricing, terms and disbursement remain with your institution.",
      "لا تملك HotelsVendors أي سلطة تقييم ائتمان. ويبقى التسعير والشروط والصرف لمؤسستك.",
    ],
  },
] as const;

const SCOPE = [
  {
    title: ["No named partners.", "لا شركاء بأسماء."],
    body: [
      "HotelsVendors holds no registered institutional connection with any funder, and no funder is named on this page.",
      "لا تملك HotelsVendors اتصالًا مؤسسيًا مسجلًا مع أي ممول، ولا تُذكر أسماء ممولين على هذه الصفحة.",
    ],
  },
  {
    title: ["Referral-only access.", "وصول بالإحالة فقط."],
    body: [
      "A funder workspace is provisioned through controlled onboarding, and the referral itself opens only when the evidence is complete.",
      "تُهيَّأ مساحة الممول عبر تهيئة شركاء مُتحكم بها، وتُفتح الإحالة نفسها فقط عند اكتمال الأدلة.",
    ],
  },
  {
    title: ["Not a lender.", "ليست جهة إقراض."],
    body: [
      "HotelsVendors does not price credit, hold hotel funds or disburse payouts.",
      "لا تسعّر HotelsVendors الائتمان، ولا تحتفظ بأموال الفنادق، ولا تصرف المستحقات.",
    ],
  },
  {
    title: ["No offer on this page.", "لا عرض على هذه الصفحة."],
    body: [
      "Nothing here constitutes a facility, a rate or a commitment to fund. Credit decisions remain with the funder.",
      "لا شيء هنا يشكل تسهيلًا أو سعرًا أو التزامًا بالتمويل. وتبقى قرارات الائتمان للممول.",
    ],
  },
] as const;

export function SolutionsFundersPage() {
  const { isArabic, dir } = useLanguage();

  return (
    <main className={styles.page} dir={dir}>
      {/* Band 1 · Hero — dark */}
      <section className={styles.heroBand} aria-labelledby="fd-hero-title">
        <div className={styles.shell} data-hero-grid="">
          <div className={styles.heroCopy}>
            <EditorialReveal>
              <p className={styles.bandLabel}>{isArabic ? "الحلول · الممولون" : "Solutions · Funders"}</p>
              <h1 id="fd-hero-title" className={styles.display}>
                {isArabic ? "إحالات تُفتح عند اكتمال الدليل." : "Referrals that open on complete evidence."}
              </h1>
              <p className={styles.lead}>
                {isArabic
                  ? "شركاء تمويل مستقلون يوفرون السيولة مقابل مستحقات موثقة بالأدلة. تحيل HotelsVendors أدلة مشتريات بموافقة الفندق، ويسجل الشريك النتيجة. يبقى قرار الائتمان للممول، ولا تتحرك أي أموال داخل المنصة."
                  : "Independent finance partners provide liquidity against evidenced hotel receivables. HotelsVendors refers consented procurement evidence and the partner records the outcome. The credit decision stays with the funder, and no funds move inside the platform."}
              </p>
              <div className={styles.actions}>
                <a href={PARTNER_MAILTO} className={styles.primaryBtn}>
                  {isArabic ? "راسل مكتب الشراكات" : "Email the partner desk"}
                </a>
                <Link href="/contact" className={styles.ghostBtn}>
                  {isArabic ? "تحدث إلى الفريق" : "Talk to the team"}
                </Link>
              </div>
            </EditorialReveal>
          </div>
          <div className={styles.heroPlate}>
            <Image
              src="/lobby-marble.jpg"
              alt={isArabic ? "ردهة فندقية رخامية حيث تُدار قرارات الضيافة والتمويل" : "A marble hotel lobby, the ground the receivables grow from"}
              fill
              priority
              sizes="(max-width: 900px) 100vw, 42vw"
              style={{ objectFit: "cover", objectPosition: "center 42%" }}
            />
          </div>
        </div>
      </section>

      {/* Band 2 · Problem — light */}
      <section className={styles.problemBand} aria-labelledby="fd-problem-title">
        <div className={styles.shell}>
          <EditorialReveal>
            <h2 id="fd-problem-title" className={styles.sectionTitle}>
              {isArabic ? "يبدأ تقييم الائتمان بالمتابعة." : "Underwriting starts with follow-up."}
            </h2>
          </EditorialReveal>
          <HairlineExpand className={styles.headRule} delay={0.1} />
          <div className={styles.rowList}>
            {PROBLEMS.map((item, index) => (
              <EditorialReveal key={item.title[0]} delay={0.08 * index} className={styles.row}>
                <h3 className={styles.rowTitle}>{isArabic ? item.title[1] : item.title[0]}</h3>
                <p className={styles.rowBody}>{isArabic ? item.body[1] : item.body[0]}</p>
              </EditorialReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Band 3 · Signature moment — dark */}
      <section className={styles.momentBand} aria-labelledby="fd-moment-title">
        <div className={styles.shell}>
          <EditorialReveal>
            <h2 id="fd-moment-title" className={styles.sectionTitle}>
              {isArabic ? "أربع حقائق تتحقق، ثم تُفتح الإحالة." : "Four facts hold. Then the referral opens."}
            </h2>
          </EditorialReveal>
          <EditorialReveal delay={0.12}>
            <EvidenceMoment />
          </EditorialReveal>
          <EditorialReveal delay={0.2}>
            <p className={styles.momentNote}>
              {isArabic
                ? "تُجمَّع الأدلة من سجل المشتريات الذي يملكه الفندق بالفعل، وبموافقته الموثقة. وما دامت هناك حقيقة ناقصة، لا يُحال شيء."
                : "Evidence is assembled from the procurement record the hotel already owns, with its consent on file. While any fact is missing, nothing is referred."}
            </p>
          </EditorialReveal>
        </div>
      </section>

      {/* Band 4 · The packet — light */}
      <section className={styles.packetBand} aria-labelledby="fd-packet-title">
        <div className={styles.shell}>
          <EditorialReveal>
            <h2 id="fd-packet-title" className={styles.sectionTitle}>
              {isArabic ? "حزمة محددة النطاق، تُراجع بشروطك." : "A scoped packet, reviewed on your terms."}
            </h2>
          </EditorialReveal>
          <HairlineExpand className={styles.headRule} delay={0.1} />
          <div className={styles.rowList}>
            {PACKET.map((item, index) => (
              <EditorialReveal key={item.title[0]} delay={0.08 * index} className={styles.row}>
                <h3 className={styles.rowTitle}>{isArabic ? item.title[1] : item.title[0]}</h3>
                <p className={styles.rowBody}>{isArabic ? item.body[1] : item.body[0]}</p>
              </EditorialReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Band 5 · Honest scope — dark */}
      <section className={styles.scopeBand} aria-labelledby="fd-scope-title">
        <div className={styles.shell}>
          <EditorialReveal>
            <h2 id="fd-scope-title" className={styles.sectionTitle}>
              {isArabic ? "ما لا تدّعيه هذه الصفحة." : "What this page does not claim."}
            </h2>
          </EditorialReveal>
          <div className={styles.scopeList}>
            {SCOPE.map((item, index) => (
              <EditorialReveal key={item.title[0]} delay={0.06 * index} className={styles.scopeRow}>
                <h3 className={styles.scopeTitle}>{isArabic ? item.title[1] : item.title[0]}</h3>
                <p className={styles.scopeBody}>{isArabic ? item.body[1] : item.body[0]}</p>
              </EditorialReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Band 6 · Close — light */}
      <section className={styles.closeBand} aria-labelledby="fd-close-title">
        <div className={styles.shell} data-close-grid="">
          <div className={styles.closeCopy}>
            <div className={styles.brandRow}>
              <Image src="/logo-horse.png" alt="" width={30} height={30} aria-hidden="true" />
              <span className={styles.brandName}>HotelsVendors</span>
            </div>
            <h2 id="fd-close-title" className={styles.sectionTitle}>
              {isArabic ? "أحضر الصلاحية التي يعمل بها فريق الائتمان لديك." : "Bring the mandate your credit team already runs."}
            </h2>
            <p className={styles.lead}>
              {isArabic
                ? "اكتب إلينا بصلاحيتك وأنواع المستحقات التي تمولها. التهيئة مُتحكم بها، وأول إحالة تراها ستحمل أدلتها مكتملة."
                : "Write with your mandate and the receivables you fund. Onboarding is controlled, and the first referral you see will already carry its evidence."}
            </p>
            <div className={styles.actions}>
              <a href={PARTNER_MAILTO} className={styles.inkBtn}>
                {isArabic ? "راسل استفسارات الشركاء" : "Email partner enquiries"}
              </a>
              <Link href="/contact" className={styles.lineBtn}>
                {isArabic ? "صفحة التواصل" : "Contact page"}
              </Link>
            </div>
          </div>
          <div className={styles.closePlate}>
            <Image
              src="/atelier-lobby.jpg"
              alt={isArabic ? "لوبي الفندق حيث يلتقي شركاء الشبكة" : "Hotel lobby where the network's partners meet"}
              fill
              sizes="(max-width: 900px) 100vw, 46vw"
              style={{ objectFit: "cover", objectPosition: "center" }}
            />
          </div>
        </div>
      </section>
    </main>
  );
}
