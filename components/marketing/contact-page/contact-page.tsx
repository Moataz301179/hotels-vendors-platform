"use client";

/* Contact page — rebuilt from scratch (2026-12). Nothing here is recycled
   from the previous pain-led contact concept: new copy, new files, new band
   order. The page is a subject router: it builds a pre-addressed mailto from
   typed fields and works without JavaScript, because every action renders as
   a real href. There is no form endpoint and none is invented. */

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@/lib/i18n/language-context";
import {
  EditorialReveal,
  StaggerIndex,
  StaggerIndexItem,
} from "@/components/marketing/motion-primitives";
import styles from "./contact-page.module.css";

type Bi = readonly [en: string, ar: string];

type TopicId = "hotel" | "supplier" | "hovin-install" | "partner";

const SUPPORT_INBOX = "support@hotelsvendors.com";

type Topic = {
  id: TopicId;
  /** Tab label. */
  label: Bi;
  /** Email subject line, pre-filled. */
  subject: Bi;
  /** Prompt placed in the body when the writer has not typed a message. */
  prompt: Bi;
  /** What this subject actually is, stated honestly. */
  blurb: Bi;
  /** Set only when the workspace is self-serve. */
  selfServe?: { href: string; label: Bi };
};

const TOPICS: readonly Topic[] = [
  {
    id: "hotel",
    label: ["Hotel workspace", "مساحة عمل الفنادق"],
    subject: ["Hotel workspace enquiry", "استفسار مساحة عمل فندق"],
    prompt: [
      "What does your purchasing team need first?",
      "ما أول ما يحتاجه فريق المشتريات لديك؟",
    ],
    blurb: [
      "The hotel workspace is self-serve: registration creates your organisation's account, and purchasing happens inside the workspace.",
      "مساحة عمل الفنادق تعمل بالتسجيل الذاتي: التسجيل ينشئ حساب مؤسستك، والشراء يتم من داخل المساحة.",
    ],
    selfServe: {
      href: "/register?type=hotel",
      label: ["Register the hotel workspace", "سجّل مساحة عمل الفندق"],
    },
  },
  {
    id: "supplier",
    label: ["Supplier workspace", "مساحة عمل المورّدين"],
    subject: ["Supplier workspace enquiry", "استفسار مساحة عمل مورّد"],
    prompt: [
      "Which categories do you stock, and what would you like to list?",
      "ما الفئات التي توردونها، وما الذي ترغبون في إدراجه؟",
    ],
    blurb: [
      "The supplier workspace is self-serve: registration lists your eligible products and connects you to hotel procurement requests.",
      "مساحة عمل المورّدين تعمل بالتسجيل الذاتي: التسجيل يعرض منتجاتك المؤهلة ويربطك بطلبات المشتريات الفندقية.",
    ],
    selfServe: {
      href: "/suppliers/signup",
      label: ["Register the supplier workspace", "سجّل مساحة عمل المورّد"],
    },
  },
  {
    id: "hovin-install",
    label: ["HOVIN install", "تثبيت HOVIN"],
    subject: ["HOVIN install request", "طلب تثبيت HOVIN"],
    prompt: [
      "Include the organisation name, the phone that will run HOVIN, and the work account email. Installs are issued per organisation.",
      "اذكر اسم المؤسسة والهاتف الذي سيعمل عليه HOVIN والبريد الوظيفي. التثبيت يُصدر لكل مؤسسة على حدة.",
    ],
    blurb: [
      "HOVIN is installed per organisation, directly on iPhone, with no App Store account. Write with your organisation name and the phone that will run it; the team registers the device and sends the direct install link.",
      "يُثبَّت HOVIN لكل مؤسسة على حدة، مباشرة على الآيفون ودون حساب App Store. اكتب لنا باسم المؤسسة والهاتف الذي سيعمل عليه التطبيق، ويسجّل الفريق الجهاز ويرسل رابط التثبيت المباشر.",
    ],
  },
  {
    id: "partner",
    label: ["Partner or funder", "شراكة أو تمويل"],
    subject: ["Partner or funder enquiry", "استفسار شراكة أو تمويل"],
    prompt: [
      "Who are you, which side of the trade do you operate on, and what would you like to discuss?",
      "من أنت، وأي جانب من التجارة تعمل عليه، وما الذي تريد مناقشته؟",
    ],
    blurb: [
      "Partner and funder participation starts with a written introduction: who you are, which side of the trade you operate on, and what you would like to discuss.",
      "تبدأ الشراكات والمشاركة في التمويل بتقديم كتابي: من أنت، وأي جانب من التجارة تعمل عليه، وما الذي تريد مناقشته.",
    ],
  },
];

const TOPIC_IDS: readonly TopicId[] = TOPICS.map((topic) => topic.id);

/* Reads ?topic= from the URL (the HOVIN install page links here with
   ?topic=hovin-install) and hands it to the page state. It renders nothing;
   it sits inside a Suspense boundary because useSearchParams requires one
   during prerendering. */
function TopicParamSync({ onTopic }: { onTopic: (topic: TopicId) => void }) {
  const params = useSearchParams();

  useEffect(() => {
    const raw = params.get("topic");
    if (raw && (TOPIC_IDS as readonly string[]).includes(raw)) {
      onTopic(raw as TopicId);
    }
  }, [params, onTopic]);

  return null;
}

function mailtoHref(subject: string, body: string): string {
  return `mailto:${SUPPORT_INBOX}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function ContactPage() {
  const { locale, isArabic } = useLanguage();
  const rtl = isArabic || locale === "ar";
  const index = rtl ? 1 : 0;
  const bi = (value: Bi) => value[index];
  const reduceMotion = useReducedMotion();

  const [topic, setTopic] = useState<TopicId>("hotel");
  const [name, setName] = useState("");
  const [org, setOrg] = useState("");
  const [message, setMessage] = useState("");

  const activeTopic = TOPICS.find((item) => item.id === topic) ?? TOPICS[0];

  /* One body builder for every state. With JavaScript the typed fields fill
     the lines; without it the defaults still produce a real, useful email. */
  const mailto = useMemo(() => {
    const lines = [
      name.trim() ? `From: ${name.trim()}` : "From:",
      org.trim() ? `Organisation: ${org.trim()}` : "Organisation:",
      "",
      message.trim() || activeTopic.prompt[index],
    ];
    return mailtoHref(activeTopic.subject[index], lines.join("\n"));
  }, [activeTopic, name, org, message, index]);

  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const focusTab = (nextIndex: number) => {
    setTopic(TOPICS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  const onTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    const forwardKey = rtl ? "ArrowLeft" : "ArrowRight";
    const backKey = rtl ? "ArrowRight" : "ArrowLeft";
    if (event.key === forwardKey) {
      event.preventDefault();
      focusTab((currentIndex + 1) % TOPICS.length);
    } else if (event.key === backKey) {
      event.preventDefault();
      focusTab((currentIndex - 1 + TOPICS.length) % TOPICS.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusTab(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusTab(TOPICS.length - 1);
    }
  };

  return (
    <main className={styles.page} dir={rtl ? "rtl" : "ltr"}>
      <Suspense fallback={null}>
        <TopicParamSync onTopic={setTopic} />
      </Suspense>

      {/* ── Band 1 · hero · black ─────────────────────────────────────── */}
      <section className={`${styles.bandBlack} ${styles.bandPad}`} aria-labelledby="contact-hero-title">
        <div className={styles.shell}>
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <EditorialReveal className={styles.brandRow}>
                <Image
                  src="/logo-icon.png"
                  alt=""
                  aria-hidden="true"
                  width={26}
                  height={31}
                  priority
                />
                <span className={styles.brandWord}>HOTELSVENDORS</span>
              </EditorialReveal>
              <EditorialReveal delay={0.06}>
                <h1 id="contact-hero-title" className={styles.display}>
                  {bi(["Start the conversation in writing.", "ابدأ المحادثة كتابةً."])}
                </h1>
              </EditorialReveal>
              <EditorialReveal delay={0.12}>
                <p className={styles.lead}>
                  {bi([
                    "Choose a subject and the page hands you a pre-addressed email to the team. Hotel and supplier workspaces open by registration, so you may not need to write at all.",
                    "اختر موضوعًا وتفتح لك الصفحة رسالة موجّهة مسبقًا إلى الفريق. ومساحتا العمل للفنادق والمورّدين تفتحان بالتسجيل، فقد لا تحتاج إلى الكتابة أصلًا.",
                  ])}
                </p>
              </EditorialReveal>
              <EditorialReveal delay={0.18} className={styles.heroActions}>
                <a className={styles.anchorLink} href="#contact-channels-title">
                  {bi(["See all three channels", "اطلع على الطرق الثلاث"])}
                </a>
                <a className={styles.textLink} href={`mailto:${SUPPORT_INBOX}`}>
                  {bi(["Email the team directly", "راسل الفريق مباشرة"])}
                </a>
              </EditorialReveal>
              <EditorialReveal delay={0.24}>
                <p className={`${styles.label} ${styles.heroMeta}`}>
                  {bi(["One inbox · a person reads every message", "صندوق واحد · كل رسالة يقرأها شخص"])} · {SUPPORT_INBOX}
                </p>
              </EditorialReveal>
            </div>
            <div className={styles.heroPlate}>
              <Image
                src="/hv-workspace-team.webp"
                alt={bi(["The team at work in hospitality operations", "الفريق أثناء العمل في العمليات الفندقية"])}
                fill
                priority
                sizes="(max-width: 1023px) 100vw, 40vw"
                style={{ objectFit: "cover", objectPosition: "center 35%" }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── Band 2 · channels + subject router · ivory ─────────────────── */}
      <section id="subjects" className={`${styles.bandIvory} ${styles.bandPad}`} aria-labelledby="contact-subjects-title">
        <div className={styles.shell}>
          <div className={styles.channelsBand}>
          <h2 id="contact-channels-title" className={styles.channelsTitle}>
            {bi(["Three ways to reach us", "ثلاث طرق للوصول إلينا"])}
          </h2>
          <StaggerIndex className={styles.channels}>
            <StaggerIndexItem className={styles.channel}>
              <p className={styles.channelLabel}>{bi(["WhatsApp · onboarding assistant", "واتساب · مساعدة التسجيل"])}</p>
              <a className={styles.channelValue} href="/whatsapp">
                {bi(["Chat with Ana", "تحدّث مع «آنا»"])}
              </a>
              <p className={styles.channelNote}>
                {bi(["Ana answers onboarding questions on WhatsApp and hands you to the team when a person is needed.", "«آنا» تجيب على أسئلة التسجيل في واتساب وتحوّلك إلى الفريق عند الحاجة لشخص."])}
              </p>
            </StaggerIndexItem>
            <StaggerIndexItem className={styles.channel}>
              <p className={styles.channelLabel}>{bi(["Email · the team inbox", "بريد · صندوق الفريق"])}</p>
              <a className={styles.channelValue} href={`mailto:${SUPPORT_INBOX}`}>
                {SUPPORT_INBOX}
              </a>
              <p className={styles.channelNote}>
                {bi(["Workspaces, HOVIN installs, partnerships and funding. A person reads every message.", "مساحات العمل وتثبيت HOVIN والشراكات والتمويل. كل رسالة يقرؤها شخص."])}
              </p>
            </StaggerIndexItem>
            <StaggerIndexItem className={styles.channel}>
              <p className={styles.channelLabel}>{bi(["Register · no message needed", "تسجيل · بدون رسالة"])}</p>
              <span className={styles.channelLinks}>
                <Link className={styles.channelValue} href="/register?type=hotel">{bi(["Hotel workspace", "مساحة فندق"])}</Link>
                <Link className={styles.channelValue} href="/suppliers/signup">{bi(["Supplier workspace", "مساحة مورد"])}</Link>
              </span>
              <p className={styles.channelNote}>
                {bi(["Hotel and supplier workspaces open by registration — you may not need to write at all.", "مساحتا العمل تفتحان بالتسجيل، فقد لا تحتاج إلى الكتابة أصلًا."])}
              </p>
            </StaggerIndexItem>
          </StaggerIndex>
          </div>

          <EditorialReveal className={styles.routerHead}>
            <h2 id="contact-subjects-title" className={styles.title}>
              {bi(["What are you writing about?", "ما موضوع رسالتك؟"])}
            </h2>
            <p className={styles.body}>
              {bi([
                "Four subjects. Each one opens a pre-addressed email to the team inbox, with your words already in the body.",
                "أربعة موضوعات. كل موضوع يفتح رسالة موجّهة مسبقًا إلى صندوق الفريق، وكلماتك جاهزة في متنها.",
              ])}
            </p>
          </EditorialReveal>

          <EditorialReveal delay={0.08}>
            <div role="tablist" aria-label={bi(["Contact subjects", "موضوعات التواصل"])}>
              <div className={styles.tabTrack}>
                {TOPICS.map((item, itemIndex) => {
                  const selected = item.id === activeTopic.id;
                  return (
                    <button
                      key={item.id}
                      ref={(node) => {
                        tabRefs.current[itemIndex] = node;
                      }}
                      type="button"
                      role="tab"
                      id={`contact-tab-${item.id}`}
                      aria-selected={selected}
                      aria-controls="contact-panel"
                      tabIndex={selected ? 0 : -1}
                      className={`${styles.tab} ${selected ? styles.tabActive : ""}`}
                      onClick={() => setTopic(item.id)}
                      onKeyDown={(event) => onTabKeyDown(event, itemIndex)}
                    >
                      <span>{bi(item.label)}</span>
                      <span className={selected ? styles.tick : styles.tickHidden} aria-hidden="true" />
                      {selected
                        ? reduceMotion
                          ? <span className={styles.tabUnderline} />
                          : (
                            <motion.span
                              className={styles.tabUnderline}
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{ duration: 0.24, ease: "easeOut" }}
                              style={{ transformOrigin: rtl ? "100% 50%" : "0% 50%" }}
                            />
                          )
                        : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </EditorialReveal>

          <div className={styles.panelArea}>
            <AnimatePresence mode="wait" initial={false}>
              {reduceMotion ? (
                <div key={activeTopic.id} className={styles.panelShell} role="tabpanel" id="contact-panel" aria-labelledby={`contact-tab-${activeTopic.id}`}>
                  <div className={styles.panelInfo}>
                    <p className={styles.body}>{bi(activeTopic.blurb)}</p>
                    <PanelActions topic={activeTopic} bi={bi} />
                  </div>
                  <ComposerSheet
                    bi={bi}
                    name={name}
                    org={org}
                    message={message}
                    onName={setName}
                    onOrg={setOrg}
                    onMessage={setMessage}
                    mailto={mailto}
                  />
                </div>
              ) : (
                <motion.div
                  key={activeTopic.id}
                  className={styles.panelShell}
                  role="tabpanel"
                  id="contact-panel"
                  aria-labelledby={`contact-tab-${activeTopic.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                >
                  <div className={styles.panelInfo}>
                    <p className={styles.body}>{bi(activeTopic.blurb)}</p>
                    <PanelActions topic={activeTopic} bi={bi} />
                  </div>
                  <ComposerSheet
                    bi={bi}
                    name={name}
                    org={org}
                    message={message}
                    onName={setName}
                    onOrg={setOrg}
                    onMessage={setMessage}
                    mailto={mailto}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* ── Band 3 · after you write · charcoal ───────────────────────── */}
      <section className={`${styles.bandCharcoal} ${styles.bandPad}`} aria-labelledby="contact-after-title">
        <div className={styles.shell}>
          <EditorialReveal className={styles.afterHead}>
            <h2 id="contact-after-title" className={styles.title}>
              {bi(["After you press send", "بعد الضغط على إرسال"])}
            </h2>
            <p className={styles.body}>
              {bi([
                "Nothing on this page promises a response time, because a person, not a pipeline, does the reading.",
                "لا شيء في هذه الصفحة يعد بوقت استجابة، لأن القارئ إنسان لا آلة.",
              ])}
            </p>
          </EditorialReveal>

          <EditorialReveal delay={0.08}>
            <figure style={{ margin: 0 }}>
              <div className={styles.brigadePlate}>
                <Image
                  src="/hero/source/kitchen-brigade.jpg"
                  alt={bi(["A hotel kitchen brigade during service", "فريق مطبخ فندقي أثناء الخدمة"])}
                  fill
                  sizes="(max-width: 1023px) 100vw, 66vw"
                  style={{ objectFit: "cover", objectPosition: "center 40%" }}
                />
              </div>
              <figcaption className={styles.caption}>
                {bi(["The trade this inbox serves.", "القطاع الذي يخدمه هذا الصندوق."])}
              </figcaption>
            </figure>
          </EditorialReveal>

          <StaggerIndex className={styles.stepList}>
            {[
              {
                title: bi(["The message arrives addressed", "تصل الرسالة موجّهة"]),
                body: bi([
                  `Your mail app opens with the subject set to the topic you chose, addressed to ${SUPPORT_INBOX}.`,
                  `يفتح تطبيق بريدك والرسالة موجهة إلى ${SUPPORT_INBOX} بموضوع مطابق للموضوع الذي اخترته.`,
                ]),
              },
              {
                title: bi(["A person reads it", "شخص يقرأها"]),
                body: bi([
                  "Someone on the team reads every message and replies from the same inbox.",
                  "أحد أعضاء الفريق يقرأ كل رسالة ويرد من الصندوق نفسه.",
                ]),
              },
              {
                title: bi(["The reply names the next step", "الرد يحمل الخطوة التالية"]),
                body: bi([
                  "A workspace link, install coordination for HOVIN, or the right partner conversation.",
                  "رابط مساحة عمل، أو تنسيق تثبيت HOVIN، أو محادثة مع الشريك المناسب.",
                ]),
              },
            ].map((step, stepIndex) => (
              <StaggerIndexItem key={step.title} className={styles.stepRow}>
                <span className={`${styles.stepIndex} ${styles.mono}`} aria-hidden="true">
                  {String(stepIndex + 1).padStart(2, "0")}
                </span>
                <div className={styles.stepBody}>
                  <h3 className={styles.stepTitle}>{step.title}</h3>
                  <p className={styles.body}>{step.body}</p>
                </div>
              </StaggerIndexItem>
            ))}
          </StaggerIndex>
        </div>
      </section>

      {/* ── Band 4 · small print · ivory ──────────────────────────────── */}
      <section className={`${styles.bandIvory} ${styles.bandPad}`} aria-labelledby="contact-faq-title">
        <div className={styles.shell}>
          <EditorialReveal className={styles.faqHead}>
            <h2 id="contact-faq-title" className={styles.title}>
              {bi(["Small print, plainly.", "تفاصيل صغيرة، بوضوح."])}
            </h2>
          </EditorialReveal>

          <StaggerIndex className={styles.faqGrid}>
            {[
              {
                q: bi(["Which parts are self-serve?", "أي الأجزاء تعمل بالتسجيل الذاتي؟"]),
                a: bi([
                  "Hotel and supplier workspaces. You can register without writing to us first. Partner and funder participation starts with a message.",
                  "مساحتا عمل الفنادق والمورّدين، ويمكنك التسجيل دون كتابة إلينا أولًا. أما الشراكة والتمويل فيبدآن برسالة.",
                ]),
              },
              {
                q: bi(["What should a HOVIN install request say?", "ماذا يتضمن طلب تثبيت HOVIN؟"]),
                a: bi([
                  "The organisation name and the phone that will run HOVIN. Installs are issued per organisation, so the request should come from the organisation that will use it.",
                  "اسم المؤسسة والهاتف الذي سيعمل عليه HOVIN. التثبيت يُصدر لكل مؤسسة على حدة، فليكن الطلب من المؤسسة نفسها التي ستستخدمه.",
                ]),
              },
              {
                q: bi(["Who actually replies?", "من يرد فعلًا؟"]),
                a: bi([
                  "A person on the team reads every message. Nothing on this page automates a reply, and no response time is promised.",
                  "شخص من الفريق يقرأ كل رسالة. لا شيء في هذه الصفحة يؤتمت الرد، ولا وعد بوقت استجابة.",
                ]),
              },
              {
                q: bi(["What happens to text typed on this page?", "ماذا يحدث للنص المكتوب هنا؟"]),
                a: bi([
                  "It stays in your browser and fills the email. Sending happens in your own mail application.",
                  "يبقى في متصفحك ويملأ الرسالة. والإرسال يتم في تطبيق بريدك أنت.",
                ]),
              },
            ].map((item) => (
              <StaggerIndexItem key={item.q} className={styles.faqItem}>
                <h3 className={styles.itemTitle}>{item.q}</h3>
                <p className={styles.body}>{item.a}</p>
              </StaggerIndexItem>
            ))}
          </StaggerIndex>
        </div>
      </section>

      {/* ── Band 5 · close · black ────────────────────────────────────── */}
      <section className={`${styles.bandBlack} ${styles.bandPad}`} aria-labelledby="contact-close-title">
        <div className={styles.shell}>
          <EditorialReveal className={styles.closeInner}>
            <h2 id="contact-close-title" className={styles.display}>
              {bi(["One address, read by people.", "عنوان واحد، ويقرؤه أشخاص."])}
            </h2>
            <a className={styles.mailtoBig} href={`mailto:${SUPPORT_INBOX}`}>
              {SUPPORT_INBOX}
            </a>
            <p className={`${styles.body} ${styles.closeNote}`}>
              {bi([
                "Email the team about workspaces, HOVIN installs, partnerships and funding. For onboarding questions while you find your way, the assistant Ana rides along on every page of this site.",
                "راسل الفريق حول مساحات العمل وتثبيت HOVIN والشراكات والتمويل. ولأسئلة البدء أثناء تعرفك على المنصة، المساعدة «آنا» موجودة على كل صفحة من هذا الموقع.",
              ])}
            </p>
            <div className={styles.closeLinks}>
              <a className={styles.anchorLink} href={`mailto:${SUPPORT_INBOX}`}>
                {bi(["Open your mail app", "افتح تطبيق بريدك"])}
              </a>
              <a className={styles.textLink} href="#subjects">
                {bi(["Back to the subjects", "عودة إلى الموضوعات"])}
              </a>
            </div>
          </EditorialReveal>
        </div>
      </section>
    </main>
  );
}

type BiFn = (value: Bi) => string;

function PanelActions({ topic, bi }: { topic: Topic; bi: BiFn }) {
  return (
    <div className={styles.infoActions}>
      {topic.selfServe ? (
        <>
          <p className={`${styles.label} ${styles.kicker}`}>
            {bi(["Self-serve — no email needed first", "تسجيل ذاتي — دون رسالة أولًا"])}
          </p>
          <Link className={styles.selfServe} href={topic.selfServe.href}>
            {bi(topic.selfServe.label)}
          </Link>
          <a className={`${styles.textLink} ${styles.writeLink}`} href={`mailto:${SUPPORT_INBOX}?subject=${encodeURIComponent(bi(topic.subject))}`}>
            {bi(["Or write with a question", "أو راسلنا بسؤال"])}
          </a>
        </>
      ) : (
        <p className={`${styles.label} ${styles.kicker}`}>
          {bi(["Starts with a message to the team", "يبدأ برسالة إلى الفريق"])}
        </p>
      )}
    </div>
  );
}

type ComposerProps = {
  bi: BiFn;
  name: string;
  org: string;
  message: string;
  onName: (value: string) => void;
  onOrg: (value: string) => void;
  onMessage: (value: string) => void;
  mailto: string;
};

function ComposerSheet({ bi, name, org, message, onName, onOrg, onMessage, mailto }: ComposerProps) {
  return (
    <div className={styles.sheet}>
      <div className={styles.sheetHead}>
        <h3 className={styles.itemTitle}>
          {bi(["Build the message", "أنشئ الرسالة"])}
        </h3>
        <p className={styles.sheetNote}>
          {bi([
            "Fields are optional. Whatever you type is placed into the email this button opens.",
            "الحقول اختيارية. كل ما تكتبه يُدرج في الرسالة التي يفتحها هذا الزر.",
          ])}
        </p>
      </div>
      <div className={styles.fields}>
        <div className={styles.field}>
          <label htmlFor="contact-name">{bi(["Your name", "اسمك"])}</label>
          <input
            id="contact-name"
            name="name"
            autoComplete="name"
            value={name}
            onChange={(event) => onName(event.target.value)}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="contact-org">{bi(["Organisation", "المؤسسة"])}</label>
          <input
            id="contact-org"
            name="organisation"
            autoComplete="organization"
            value={org}
            onChange={(event) => onOrg(event.target.value)}
          />
        </div>
        <div className={`${styles.field} ${styles.fieldWide}`}>
          <label htmlFor="contact-message">{bi(["Message", "الرسالة"])}</label>
          <textarea
            id="contact-message"
            name="message"
            rows={5}
            value={message}
            onChange={(event) => onMessage(event.target.value)}
          />
        </div>
      </div>
      <div className={styles.sendRow}>
        <a className={styles.ctaMail} href={mailto}>
          {bi(["Open in your mail app", "افتح في تطبيق البريد"])}
        </a>
        <p className={styles.sheetNote}>
          {bi([
            "Nothing is sent from this page, and nothing typed here is stored.",
            "لا يُرسل شيء من هذه الصفحة، ولا يُخزَّن ما تكتبه هنا.",
          ])}
        </p>
      </div>
    </div>
  );
}
