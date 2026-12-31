"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useLanguage } from "@/lib/i18n/language-context";
import { EditorialReveal, HairlineExpand } from "@/components/marketing/motion-primitives";
import styles from "./solutions-carriers-page.module.css";

const PARTNER_MAILTO = "mailto:support@hotelsvendors.com";

/* The recorded lifecycle the carrier portal works with today. */
const ROUTE_STATES = [
  { label: ["Scheduled", "مجدولة"] },
  { label: ["Picked up", "محمَّلة"] },
  { label: ["Delivered", "مسلَّمة"] },
] as const;

function RouteMoment() {
  const { isArabic, dir } = useLanguage();
  const reduce = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const inView = useInView(panelRef, { once: true, amount: 0.4 });
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!inView || reduce) return;
    if (step >= ROUTE_STATES.length - 1) return;
    const timer = window.setTimeout(() => setStep((s) => s + 1), 950);
    return () => window.clearTimeout(timer);
  }, [inView, step, reduce]);

  const current = reduce ? ROUTE_STATES.length - 1 : step;
  const done = current === ROUTE_STATES.length - 1;

  /* Physical percentages; flipped for RTL so the run reads right to left. */
  const stopAt = (index: number) => {
    const pct = index * (100 / (ROUTE_STATES.length - 1));
    return dir === "rtl" ? 100 - pct : pct;
  };

  return (
    <div ref={panelRef} className={styles.routePanel}>
      <div className={styles.routeHead}>
        <span className={styles.routeTag}>
          {isArabic ? "سجل الشحنة" : "Shipment record"}
        </span>
        <span className={styles.routeTagMuted}>
          {isArabic ? "حالات يعمل عليها الرصيف" : "States the dock works against"}
        </span>
      </div>
      <div className={styles.routeField}>
        {ROUTE_STATES.map((state, index) => (
          <span
            key={state.label[0]}
            className={[
              styles.routeChip,
              index <= current ? styles.routeChipActive : "",
              index === ROUTE_STATES.length - 1 && done ? styles.routeChipReady : "",
            ].join(" ")}
            style={{ left: `${stopAt(index)}%` }}
          >
            {isArabic ? state.label[1] : state.label[0]}
          </span>
        ))}
        <div className={styles.routeLine} aria-hidden="true" />
        {ROUTE_STATES.map((state, index) => (
          <span
            key={`stop-${state.label[0]}`}
            className={[
              styles.routeStop,
              index <= current ? styles.routeStopPassed : "",
              index === ROUTE_STATES.length - 1 && done ? styles.routeStopReady : "",
            ].join(" ")}
            style={{ left: `${stopAt(index)}%` }}
            aria-hidden="true"
          />
        ))}
        <motion.span
          className={styles.routeDot}
          initial={false}
          animate={{ left: `${stopAt(current)}%` }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          aria-hidden="true"
        />
      </div>
      <p className={styles.routeCaption}>
        {done
          ? isArabic
            ? "حالة التسليم مسجَّلة على السجل الذي يقرأه الرصيف والفندق."
            : "The delivery state is recorded on the record the dock and the hotel already read."
          : isArabic
            ? "تُسجَّل الحالات أثناء التنفيذ، فيعمل الرصيف دائمًا على الحالة الحالية."
            : "States are recorded as the run happens, so the dock works from the current one."}
      </p>
    </div>
  );
}

const PROBLEMS = [
  {
    title: ["Every change travels by call.", "كل تغيير ينتقل بمكالمة."],
    body: [
      "A pickup slips, the vehicle changes, and each update reaches one person at a time.",
      "يتأخر التحميل، وتتغير المركبة، وتصل كل تحديثة إلى شخص واحد في كل مرة.",
    ],
  },
  {
    title: ["A shortage has no named owner.", "النقص بلا مسؤول محدد."],
    body: [
      "When fewer units arrive than the order states, the carrier, the supplier and the dock each remember the handoff differently.",
      "عندما تصل وحدات أقل مما يذكر الأمر، يتذكر الناقل والمورّد والرصيف التسليم كلٌّ بطريقته.",
    ],
  },
  {
    title: ["The proof is one photo on one phone.", "الدليل صورة واحدة على هاتف واحد."],
    body: [
      "Nothing ties the delivery to the order, the count and the person who signed for it.",
      "لا شيء يربط التسليم بالأمر وبالعدد وبالشخص الذي وقع عليه.",
    ],
  },
] as const;

const STEPS = [
  {
    title: ["Partner review", "مراجعة الشراكة"],
    body: [
      "Write to the partner desk with your fleet, your lanes and your cold-chain capability. Accounts are provisioned after that review; carrier signup is not self-serve.",
      "راسل مكتب الشراكات بأسطولك وخطوطك وقدرتك على النقل المبرد. تُهيَّأ الحسابات بعد المراجعة، ولا يوجد تسجيل ذاتي للناقلين.",
    ],
  },
  {
    title: ["Accept the movements assigned to you", "اقبل الشحنات المسندة إليك"],
    body: [
      "You see the deliveries a hotel scheduled against your account. There is no open board of unclaimed jobs.",
      "ترى التسليمات التي جدولها فندق على حسابك. لا يوجد سوق مفتوح لشحنات بلا مالك.",
    ],
  },
  {
    title: ["Record each state", "سجّل كل حالة"],
    body: [
      "Scheduled and picked up are recorded by your team while the run happens, so the dock always works from the current state.",
      "يسجل فريقك حالتي الجدولة والتحميل أثناء التنفيذ، فيعمل الرصيف دائمًا على الحالة الحالية.",
    ],
  },
  {
    title: ["Hand over at the dock", "سلّم عند الرصيف"],
    body: [
      "A delivery code lets the receiving team check the handoff before it records the count. The goods receipt and the payment stay with the hotel.",
      "يتحقق فريق الاستلام من رمز التسليم قبل تسجيل العدد. ويبقى إيصال الاستلام والدفع للفندق.",
    ],
  },
] as const;

const SCOPE = [
  {
    title: ["Scheduled deliveries and pickup, on the record.", "تسليمات مجدولة وتحميل، على السجل."],
    body: [
      "The portal handles the scheduled-delivery and pickup workflow. A delivery completes when the dock confirms receipt against the order.",
      "يعالج البوابة مسار التسليم المجدول والتحميل. ويكتمل التسليم عندما يؤكد الرصيف الاستلام مقابل الأمر.",
    ],
  },
  {
    title: ["Live courier booking is not switched on.", "حجز النقل المباشر غير مفعَّل."],
    body: [
      "Booking against external courier systems is not part of the portal. Assignments and their states live on the shipment record.",
      "الحجز عبر أنظمة شركات التوصيل الخارجية ليس جزءًا من البوابة. الإسنادات وحالاتها تعيش على سجل الشحنة.",
    ],
  },
  {
    title: ["No live location feed.", "لا بث موقع مباشر."],
    body: [
      "The portal shows no telematics or GPS stream. A live feed would need a verified provider adapter, and none runs today.",
      "لا تعرض البوابة بثًا لخدمات تحديد الموقع. البث المباشر يحتاج موائمًا مُتحققًا من المزوّد، ولا يعمل أي واحد اليوم.",
    ],
  },
  {
    title: ["External connections only when verified.", "اتصالات خارجية فقط عند التحقق."],
    body: [
      "An ERP or telematics adapter is described on this page only after it is provisioned and verified. Nothing is promised ahead of that.",
      "لا يُوصف موائم ERP أو تحديد موقع على هذه الصفحة إلا بعد تهيئته والتحقق منه. ولا يُوعَد بشيء قبل ذلك.",
    ],
  },
  {
    title: ["Payment authority stays with the hotel.", "سلطة الدفع تبقى للفندق."],
    body: [
      "Your team records the movement. The hotel records the receipt and owns payment.",
      "يسجل فريقك الحركة. ويسجل الفندق الاستلام ويملك الدفع.",
    ],
  },
] as const;

export function SolutionsCarriersPage() {
  const { isArabic, dir } = useLanguage();

  return (
    <main className={styles.page} dir={dir}>
      {/* Band 1 · Hero — dark */}
      <section className={styles.heroBand} aria-labelledby="cv-hero-title">
        <div className={styles.shell} data-hero-grid="">
          <div className={styles.heroCopy}>
            <EditorialReveal>
              <p className={styles.bandLabel}>{isArabic ? "الحلول · الناقلون" : "Solutions · Carriers"}</p>
              <h1 id="cv-hero-title" className={styles.display}>
                {isArabic ? "الشحنة مُسندة. التسليم مُثبَت." : "The movement is assigned. The handoff is proven."}
              </h1>
              <p className={styles.lead}>
                {isArabic
                  ? "ينضم الناقلون إلى HotelsVendors عبر تهيئة شركاء مُتحكم بها، ثم يعملون من بوابة مبنية للتسليمات المجدولة للفنادق: يقبلون الشحنات المسندة إليهم، ويسجلون كل حالة، ويسلّمون الرصيف رمز تسليم."
                  : "Logistics partners join HotelsVendors through controlled onboarding, then work from a portal built for scheduled hotel deliveries: accept the movements assigned to you, record each state, and hand the dock a delivery code."}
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
              src="/poolside.jpg"
              alt={isArabic ? "مسبح ومنطقة استرخاء في منتجع فندقي تتصل به مسارات توريد الموردين" : "Resort poolside where supplier delivery routes meet the property"}
              fill
              priority
              sizes="(max-width: 900px) 100vw, 42vw"
              style={{ objectFit: "cover", objectPosition: "center 58%" }}
            />
          </div>
        </div>
      </section>

      {/* Band 2 · Problem — light */}
      <section className={styles.problemBand} aria-labelledby="cv-problem-title">
        <div className={styles.shell}>
          <EditorialReveal>
            <h2 id="cv-problem-title" className={styles.sectionTitle}>
              {isArabic ? "تسليم يُرتَّب هاتفيًا لا يترك أثرًا." : "A delivery arranged by phone leaves no trail."}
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
      <section className={styles.momentBand} aria-labelledby="cv-moment-title">
        <div className={styles.shell}>
          <EditorialReveal>
            <h2 id="cv-moment-title" className={styles.sectionTitle}>
              {isArabic ? "مجدولة، محمَّلة، مسلَّمة. على سجل واحد." : "Scheduled, picked up, delivered. On one record."}
            </h2>
          </EditorialReveal>
          <EditorialReveal delay={0.12}>
            <RouteMoment />
          </EditorialReveal>
          <EditorialReveal delay={0.2}>
            <p className={styles.momentNote}>
              {isArabic
                ? "الحالة تعيش على سجل الشحنة في HotelsVendors الذي يعمل منه الرصيف والفندق. هذا مسار تسليم مجدول، ولا يتضمن حجزًا مباشرًا ولا بثًا مباشرًا للموقع."
                : "Status lives on the HotelsVendors shipment record the dock and the hotel already work from. This is a scheduled-delivery workflow, and it stays off live booking and live location feeds."}
            </p>
          </EditorialReveal>
        </div>
      </section>

      {/* Band 4 · How you work — light */}
      <section className={styles.stepsBand} aria-labelledby="cv-steps-title">
        <div className={styles.shell}>
          <EditorialReveal>
            <h2 id="cv-steps-title" className={styles.sectionTitle}>
              {isArabic ? "أربع خطوات من المراجعة إلى تسليم مُثبَت." : "Four steps from review to a proven handoff."}
            </h2>
          </EditorialReveal>
          <HairlineExpand className={styles.headRule} delay={0.1} />
          <ol className={styles.stepList}>
            {STEPS.map((item, index) => (
              <li key={item.title[0]} className={styles.stepItem}>
                <EditorialReveal delay={0.08 * index} className={styles.stepRow}>
                  <span className={styles.stepNum} aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className={styles.rowTitle}>{isArabic ? item.title[1] : item.title[0]}</h3>
                    <p className={styles.rowBody}>{isArabic ? item.body[1] : item.body[0]}</p>
                  </div>
                </EditorialReveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Band 5 · Honest scope — dark */}
      <section className={styles.scopeBand} aria-labelledby="cv-scope-title">
        <div className={styles.shell}>
          <EditorialReveal>
            <h2 id="cv-scope-title" className={styles.sectionTitle}>
              {isArabic ? "ما هو في بوابة الناقل اليوم." : "What the carrier portal is today."}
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
      <section className={styles.closeBand} aria-labelledby="cv-close-title">
        <div className={styles.shell} data-close-grid="">
          <div className={styles.closeCopy}>
            <div className={styles.brandRow}>
              <Image src="/logo-horse.png" alt="" width={30} height={30} aria-hidden="true" />
              <span className={styles.brandName}>HotelsVendors</span>
            </div>
            <h2 id="cv-close-title" className={styles.sectionTitle}>
              {isArabic ? "اعرض خطوطك على مكتب الشراكات." : "Put your lanes in front of the partner desk."}
            </h2>
            <p className={styles.lead}>
              {isArabic
                ? "اكتب إلينا بأسطولك ومساراتك وقدرتك على النقل المبرد. يراجع مكتب الشراكات كل استفسار، وتُهيَّأ الحسابات انطلاقًا منه."
                : "Write with your fleet, your routes and your cold-chain capability. The partner desk reviews every enquiry and provisions accounts from there."}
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
              src="/hero/source/terrace-table.jpeg"
              alt={isArabic ? "طاولة على شرفة فندقية جاهزة للضيوف قبل وصول التوريدات" : "A hotel terrace table set for guests, supplied by scheduled deliveries"}
              fill
              sizes="(max-width: 900px) 100vw, 46vw"
              style={{ objectFit: "cover", objectPosition: "center 72%" }}
            />
          </div>
        </div>
      </section>
    </main>
  );
}
