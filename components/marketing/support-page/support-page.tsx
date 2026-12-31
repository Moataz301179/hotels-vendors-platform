"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import {
  EditorialReveal,
  StaggerIndex,
  StaggerIndexItem,
} from "@/components/marketing/motion-primitives";
import styles from "./support-page.module.css";

type Bi = readonly [string, string];

const SUPPORT_EMAIL = "support@hotelsvendors.com";
const MAILTO = `mailto:${SUPPORT_EMAIL}`;
const editorialEase = [0.16, 1, 0.3, 1] as const;

function useBi() {
  const { locale, isArabic } = useLanguage();
  const index = isArabic || locale === "ar" ? 1 : 0;
  return (value: Bi) => value[index];
}

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */

const HERO = {
  eyebrow: ["Support", "الدعم"] as Bi,
  title: ["Answers before tickets.", "إجابات قبل التذاكر."] as Bi,
  lead: [
    "Most questions end on this page. It covers opening a workspace, organisation setup, access and the HOVIN install. When it runs out, write to support@hotelsvendors.com.",
    "معظم الأسئلة تنتهي عند هذه الصفحة. تغطي فتح مساحة العمل وإعداد المؤسسة والوصول وتثبيت HOVIN. وإذا لم تكفِ الصفحة، راسل support@hotelsvendors.com.",
  ] as Bi,
  primary: { label: ["Create a hotel workspace", "أنشئ مساحة فندق"] as Bi, href: "/register?type=hotel" },
  secondary: { label: ["Write to support", "راسل الدعم"] as Bi, href: MAILTO },
  image: {
    src: "/hero-entrance.jpg",
    alt: [
      "The entrance of a hotel property, photographed at ground level",
      "مدخل فندقي مصوّر من مستوى الأرض",
    ] as Bi,
    objectPosition: "center 60%",
  },
};

const SETUP = {
  title: ["Open the workspace, then finish the setup.", "افتح مساحة العمل، ثم أكمل الإعداد."] as Bi,
  lead: [
    "Registration is self-serve for both sides of the market, and each organisation decides its own roles inside the workspace.",
    "التسجيل ذاتي الخدمة للجانبين من السوق، وكل مؤسسة تحدد أدوارها داخل مساحتها.",
  ] as Bi,
  steps: [
    {
      title: ["Choose your side", "اختر جانبك"] as Bi,
      body: [
        "Hotels register as the buying side; suppliers register to list fixed prices and the quantities they can hold.",
        "تسجّل الفنادق كجهة شراء، ويسجّل الموردون لعرض أسعار ثابتة والكميات المتاحة لديهم.",
      ] as Bi,
      links: [
        { label: ["Hotel registration", "تسجيل فندق"] as Bi, href: "/register?type=hotel" },
        { label: ["Supplier sign-up", "تسجيل مورد"] as Bi, href: "/suppliers/signup" },
      ],
    },
    {
      title: ["Register with the work email", "سجّل ببريد العمل"] as Bi,
      body: [
        "One account per person, on the email the organisation already uses. Keep that email; support replies to it.",
        "حساب واحد لكل شخص، على البريد الذي تستخدمه المؤسسة أصلًا. احتفظ به؛ فالدعم يرد إليه.",
      ] as Bi,
      links: [],
    },
    {
      title: ["Finish organisation setup", "أكمل إعداد المؤسسة"] as Bi,
      body: [
        "Name the organisation and its properties, then give every member a role. Who may prepare, approve, order and receive is set here, and each screen keeps to it.",
        "سمِّ المؤسسة وفنادقها، ثم امنح كل عضو دورًا. مَن يُعدّ ويُعتمد ويُطلب ويستلم يُحدَّد هنا، وتلتزم به كل شاشة.",
      ] as Bi,
      links: [],
    },
    {
      title: ["Start the work", "ابدأ العمل"] as Bi,
      body: [
        "A requirement, its approval and the order sit on one record, so whoever joins later can read what happened without asking around.",
        "المتطلب واعتماده والأمر على سجل واحد، فيقرأ من ينضم لاحقًا ما جرى دون سؤال من حوله.",
      ] as Bi,
      links: [],
    },
  ],
};

const TOPICS = {
  title: ["Where each answer lives.", "أين تجد كل إجابة."] as Bi,
  lead: [
    "The doors most people need, in the order they need them.",
    "الأبواب التي يحتاجها معظم الناس، بالترتيب.",
  ] as Bi,
  image: {
    src: "/poolside.jpg",
    alt: ["A hotel pool deck in daylight", "مسبح فندقي في ضوء النهار"] as Bi,
    objectPosition: "center 60%",
  },
  cards: [
    {
      title: ["Sign-in and access", "الدخول والوصول"] as Bi,
      body: [
        "Sign in with the email you registered. If the workspace will not open, write from that same work email and describe the screen.",
        "سجّل الدخول بالبريد الذي سجّلت به. وإذا لم تُفتح مساحة العمل، راسلنا من البريد نفسه واصف الشاشة.",
      ] as Bi,
      link: { label: ["Email support", "راسل الدعم"] as Bi, href: MAILTO },
    },
    {
      title: ["Roles and authority", "الأدوار والصلاحيات"] as Bi,
      body: [
        "Setup decides who can act. Approvers are named on the record, and each role carries its own limits.",
        "الإعداد يحدد مَن يتصرف. المعتمدون مسمّون على السجل، ولكل دور حدوده.",
      ] as Bi,
      link: { label: ["Back to the setup path", "ارجع إلى مسار الإعداد"] as Bi, href: "#support-setup" },
    },
    {
      title: ["HOVIN on your phone", "HOVIN على هاتفك"] as Bi,
      body: [
        "A direct install issued to your organisation, with no App Store stop. The guide covers the scan, the build and the work account.",
        "تثبيت مباشر يصدر لمؤسستك دون متجر التطبيقات. الدليل يغطي المسح والنسخة وحساب العمل.",
      ] as Bi,
      link: { label: ["Open the install guide", "افتح دليل التثبيت"] as Bi, href: "/hovin/install" },
    },
    {
      title: ["The assistant in your workspace", "المساعد داخل مساحة العمل"] as Bi,
      body: [
        "It answers questions about how the product works, reading only what your role can see. Other organisations' records stay outside its reach.",
        "يجيب عن أسئلة كيفية عمل المنتج، ويقرأ ما يسمح به دورك فقط. سجلات المؤسسات الأخرى خارج نطاقه.",
      ] as Bi,
      link: null,
    },
  ],
};

const HOVIN = {
  title: ["HOVIN installs straight to the phone.", "HOVIN يُثبَّت مباشرة على الهاتف."] as Bi,
  lead: [
    "The install is issued to your organisation and opens bound to it. No App Store account is needed.",
    "التثبيت يصدر لمؤسستك ويرتبط بها من أول تشغيل. لا حاجة إلى حساب App Store.",
  ] as Bi,
  rows: [
    {
      label: ["iPhone", "آيفن"] as Bi,
      text: ["iOS 17 or later", "iOS 17 أو أحدث"] as Bi,
      chip: { label: ["Ready", "جاهز"] as Bi, tone: "ready" as const },
    },
    {
      label: ["Android", "أندرويد"] as Bi,
      text: ["Build in preparation", "النسخة قيد الإعداد"] as Bi,
      chip: { label: ["In preparation", "قيد الإعداد"] as Bi, tone: "prep" as const },
    },
    {
      label: ["Install link", "رابط التثبيت"] as Bi,
      text: ["Issued per organisation, one link per device.", "يصدر لكل مؤسسة، ورابط واحد لكل جهاز."] as Bi,
      chip: null,
    },
  ],
  cta: { label: ["Open the install guide", "افتح دليل التثبيت"] as Bi, href: "/hovin/install" },
  quiet: [
    "Install link refused? Email the phone model and the account email, and the team reissues it.",
    "رابط التثبيت لا يعمل؟ راسلنا بنموذج الهاتف وبريد الحساب، ويعيد الفريق إصداره.",
  ] as Bi,
};

const FAQ = {
  title: ["The questions that reach us.", "الأسئلة التي تصلنا."] as Bi,
  items: [
    {
      id: "faq-accounts",
      q: ["Two accounts got opened. Which one stands?", "فُتح حسابان. أيهما المعتمد؟"] as Bi,
      a: [
        "The account on the registered work email. A new sign-up does not repair an existing one; write to support@hotelsvendors.com from that email and describe the sign-in screen.",
        "الحساب على بريد العمل المسجّل. التسجيل الجديد لا يصلح حسابًا قائمًا؛ راسل support@hotelsvendors.com من ذلك البريد واصف شاشة تسجيل الدخول.",
      ] as Bi,
    },
    {
      id: "faq-approval",
      q: ["Who may approve an order?", "من يجوز له اعتماد أمر الشراء؟"] as Bi,
      a: [
        "Whoever organisation setup named, within the limits attached to their role. Before a decision, the approval screen sets the rate against the contract and the last price paid.",
        "من سُمّي في إعداد المؤسسة، ضمن حدود دوره. وقبل القرار، تعرض شاشة الاعتماد السعر مقابل العقد وآخر سعر مدفوع.",
      ] as Bi,
    },
    {
      id: "faq-hovin",
      q: ["How is HOVIN installed?", "كيف يُثبَّت HOVIN؟"] as Bi,
      a: [
        "Through the direct install issued to your organisation. The guide at /hovin/install covers the scan, the build and signing in with the work account. There is no App Store step.",
        "عبر التثبيت المباشر الصادر لمؤسستك. يغطي الدليل على /hovin/install المسح والنسخة وتسجيل الدخول بحساب العمل. لا خطوة لمتجر التطبيقات.",
      ] as Bi,
    },
    {
      id: "faq-assistant",
      q: ["What does the in-app assistant answer?", "عن ماذا يجيب المساعد داخل التطبيق؟"] as Bi,
      a: [
        "Questions about how the product works, like registration, roles and order records. It reads only what your role allows, and other organisations' records stay outside its reach.",
        "أسئلة عن كيفية عمل المنتج، كالتسجيل والأدوار وسجلات الأوامر. يقرأ ما يسمح به دوره فقط، وسجلات المؤسسات الأخرى خارج نطاقه.",
      ] as Bi,
    },
    {
      id: "faq-email",
      q: ["What should a support email include?", "ماذا تتضمن رسالة الدعم؟"] as Bi,
      a: [
        "The registered work email, the organisation name, what you tried and what the screen showed. For a purchase question, add the order reference.",
        "بريد العمل المسجّل، واسم المؤسسة، وما جرّبته وما أظهرته الشاشة. وإن كان السؤال عن عملية شراء، أضف مرجع الأمر.",
      ] as Bi,
    },
  ],
  close: {
    title: ["Write from the work email.", "اكتب من بريد العمل."] as Bi,
    body: [
      "support@hotelsvendors.com reaches the team behind the workspaces. Partnerships and press route through the contact page.",
      "يرد على support@hotelsvendors.com الفريق الذي يشغّل مساحات العمل. أما الشراكات والصحافة فلصفحة التواصل.",
    ] as Bi,
    contact: { label: ["Contact the team", "تواصل مع الفريق"] as Bi, href: "/contact" },
  },
};

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

function TextLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={styles.textLink}>
      {label}
      <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" className={styles.arrowIcon} />
    </Link>
  );
}

function StepList({ reduce }: { reduce: boolean }) {
  const bi = useBi();
  return (
    <div className={styles.stepsRail}>
      <motion.span
        className={styles.railLine}
        aria-hidden="true"
        initial={reduce ? false : { scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.9, ease: editorialEase }}
        style={{ transformOrigin: "top" }}
      />
      <motion.ol
        className={styles.steps}
        initial={reduce ? false : "hidden"}
        whileInView="show"
        viewport={{ once: true, amount: 0.12 }}
        variants={{ hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : 0.12 } } }}
      >
        {SETUP.steps.map((step, index) => (
          <motion.li key={bi(step.title)} className={styles.step} variants={{
            hidden: { opacity: 0, y: 16 },
            show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: editorialEase } },
          }}>
            <span className={styles.stepNum} aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className={styles.stepBody}>
              <h3 className={styles.stepTitle}>{bi(step.title)}</h3>
              <p className={styles.stepText}>{bi(step.body)}</p>
              {step.links.length > 0 ? (
                <div className={styles.stepLinks}>
                  {step.links.map((link) => (
                    <Link key={link.href} href={link.href} className={styles.stepLink}>
                      {bi(link.label)}
                      <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" className={styles.arrowIcon} />
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          </motion.li>
        ))}
      </motion.ol>
    </div>
  );
}

function FaqItem({
  item,
  open,
  onToggle,
  reduce,
  bi,
}: {
  item: (typeof FAQ.items)[number];
  open: boolean;
  onToggle: () => void;
  reduce: boolean;
  bi: (value: Bi) => string;
}) {
  const buttonId = `${item.id}-button`;
  const panelId = `${item.id}-panel`;
  return (
    <div className={styles.faqItem}>
      <h3 className={styles.faqHeading}>
        <button
          type="button"
          id={buttonId}
          className={styles.faqTrigger}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <span>{bi(item.q)}</span>
          <span className={`${styles.faqIcon} ${open ? styles.faqIconOpen : ""}`} aria-hidden="true">
            <Plus size={16} strokeWidth={1.5} />
          </span>
        </button>
      </h3>
      {reduce ? (
        open ? (
          <div id={panelId} role="region" aria-labelledby={buttonId} className={styles.faqPanel}>
            <p>{bi(item.a)}</p>
          </div>
        ) : null
      ) : (
        <AnimatePresence initial={false}>
          {open ? (
            <motion.div
              key="panel"
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className={styles.faqPanel}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: editorialEase }}
              style={{ overflow: "hidden" }}
            >
              <p>{bi(item.a)}</p>
            </motion.div>
          ) : null}
        </AnimatePresence>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function SupportPage() {
  const bi = useBi();
  const { isArabic, locale } = useLanguage();
  const rtl = isArabic || locale === "ar";
  const reduce = useReducedMotion() ?? false;
  const [openFaq, setOpenFaq] = useState<string | null>(FAQ.items[0].id);

  return (
    <main className={styles.page} dir={rtl ? "rtl" : "ltr"}>
      {/* Band 1 — hero, ivory */}
      <section className={styles.hero} aria-labelledby="support-title">
        <div className={styles.shell}>
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <EditorialReveal as="p" className={styles.label}>
                {bi(HERO.eyebrow)}
              </EditorialReveal>
              <EditorialReveal as="header" delay={0.05}>
                <h1 id="support-title" className={styles.heroTitle}>{bi(HERO.title)}</h1>
                <p className={styles.lead}>{bi(HERO.lead)}</p>
              </EditorialReveal>
              <EditorialReveal className={styles.heroActions} delay={0.12}>
                <Link href={HERO.primary.href} className={styles.ctaInk}>
                  {bi(HERO.primary.label)}
                  <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" className={styles.arrowIcon} />
                </Link>
                <TextLink href={HERO.secondary.href} label={bi(HERO.secondary.label)} />
              </EditorialReveal>
            </div>
            <div className={styles.heroPlate}>
              <div className={styles.heroPlateFrame}>
                <Image
                  src={HERO.image.src}
                  alt={bi(HERO.image.alt)}
                  fill
                  priority
                  sizes="(max-width: 900px) 100vw, 440px"
                  style={{ objectFit: "cover", objectPosition: HERO.image.objectPosition }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 2 — setup path, charcoal */}
      <section className={styles.setup} aria-labelledby="support-setup">
        <div className={styles.shell}>
          <EditorialReveal as="header" className={styles.sectionHead}>
            <h2 id="support-setup" className={styles.sectionTitle}>{bi(SETUP.title)}</h2>
            <p className={styles.sectionLead}>{bi(SETUP.lead)}</p>
          </EditorialReveal>
          <StepList reduce={reduce} />
        </div>
      </section>

      {/* Band 3 — topics, ivory */}
      <section className={styles.topics} aria-labelledby="support-topics">
        <div className={styles.shell}>
          <EditorialReveal as="header" className={styles.sectionHead}>
            <h2 id="support-topics" className={styles.sectionTitle}>{bi(TOPICS.title)}</h2>
            <p className={styles.sectionLead}>{bi(TOPICS.lead)}</p>
          </EditorialReveal>
          <div className={styles.topicsGrid}>
            <div className={styles.topicsPlate}>
              <Image
                src={TOPICS.image.src}
                alt={bi(TOPICS.image.alt)}
                fill
                sizes="(max-width: 900px) 100vw, 420px"
                style={{ objectFit: "cover", objectPosition: TOPICS.image.objectPosition }}
              />
            </div>
            <StaggerIndex className={styles.topicCards}>
              {TOPICS.cards.map((card) => (
                <StaggerIndexItem key={bi(card.title)} as="article" className={styles.topicCard}>
                  <h3 className={styles.topicTitle}>{bi(card.title)}</h3>
                  <p className={styles.topicBody}>{bi(card.body)}</p>
                  {card.link ? (
                    <TextLink href={card.link.href} label={bi(card.link.label)} />
                  ) : null}
                </StaggerIndexItem>
              ))}
            </StaggerIndex>
          </div>
        </div>
      </section>

      {/* Band 4 — HOVIN install, black */}
      <section className={styles.hovin} aria-labelledby="support-hovin">
        <div className={styles.shell}>
          <div className={styles.hovinGrid}>
            <EditorialReveal as="header" className={styles.hovinCopy}>
              <h2 id="support-hovin" className={styles.sectionTitle}>{bi(HOVIN.title)}</h2>
              <p className={styles.hovinLead}>{bi(HOVIN.lead)}</p>
              <div className={styles.hovinActions}>
                <Link href={HOVIN.cta.href} className={styles.ctaPaper}>
                  {bi(HOVIN.cta.label)}
                  <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" className={styles.arrowIcon} />
                </Link>
              </div>
              <p className={styles.hovinQuiet}>{bi(HOVIN.quiet)}</p>
            </EditorialReveal>
            <EditorialReveal className={styles.hovinPanel} delay={0.08}>
              <span className={styles.hovinMarkBox}>
                <Image
                  src="/brand/hovin/hovin-logo.png"
                  alt=""
                  aria-hidden="true"
                  width={900}
                  height={276}
                  className={styles.hovinMark}
                />
              </span>
              <ul className={styles.hovinRows}>
                {HOVIN.rows.map((row) => (
                  <li key={bi(row.label)} className={styles.hovinRow}>
                    <span className={styles.hovinLabel}>{bi(row.label)}</span>
                    <span className={styles.hovinText}>{bi(row.text)}</span>
                    {row.chip ? (
                      <span className={row.chip.tone === "ready" ? styles.chipReady : styles.chipPrep}>
                        {bi(row.chip.label)}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </EditorialReveal>
          </div>
        </div>
      </section>

      {/* Band 5 — FAQ and closing, ivory */}
      <section className={styles.faq} aria-labelledby="support-faq">
        <div className={styles.shell}>
          <EditorialReveal as="header" className={styles.sectionHead}>
            <h2 id="support-faq" className={styles.sectionTitle}>{bi(FAQ.title)}</h2>
          </EditorialReveal>
          <div className={styles.faqList}>
            {FAQ.items.map((item) => (
              <FaqItem
                key={item.id}
                item={item}
                bi={bi}
                reduce={reduce}
                open={openFaq === item.id}
                onToggle={() => setOpenFaq(openFaq === item.id ? null : item.id)}
              />
            ))}
          </div>

          <div className={styles.closeRow}>
            <div>
              <h3 className={styles.closeTitle}>{bi(FAQ.close.title)}</h3>
              <p className={styles.closeBody}>{bi(FAQ.close.body)}</p>
            </div>
            <div className={styles.closeActions}>
              <a className={styles.mailLine} href={MAILTO}>{SUPPORT_EMAIL}</a>
              <Link href={FAQ.close.contact.href} className={styles.ctaGhostInk}>
                {bi(FAQ.close.contact.label)}
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" className={styles.arrowIcon} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
