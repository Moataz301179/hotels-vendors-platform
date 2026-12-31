"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { EditorialReveal, HairlineExpand, StaggerIndex, StaggerIndexItem } from "@/components/marketing/motion-primitives";
import styles from "./solutions-index-page.module.css";

/* The four routes into the record, with how each side enters. */
const ROUTES = [
  {
    href: "/solutions/hotels",
    name: ["Hotels", "الفنادق"],
    role: ["The buyer", "المشتري"],
    body: [
      "Run requirement, comparison, approval and receiving on one record your finance team can defend.",
      "أدر المتطلب والمقارنة والاعتماد والاستلام على سجل واحد تستطيع ماليتك الدفاع عنه.",
    ],
    entry: "self" as const,
  },
  {
    href: "/solutions/suppliers",
    name: ["Suppliers", "الموردون"],
    role: ["The seller", "البائع"],
    body: [
      "Answer the lines allocated to you, with your terms kept between you and the hotel that asked.",
      "أجب على البنود المسندة إليك، وتبقى شروطك بينك وبين الفندق الذي طلب.",
    ],
    entry: "self" as const,
  },
  {
    href: "/solutions/carriers",
    name: ["Carriers", "الناقلون"],
    role: ["The movement", "الحركة"],
    body: [
      "Accept assigned movements and record the scheduled and picked-up states hotel docks receive against.",
      "اقبل الشحنات المسندة وسجّل حالتي الجدولة والتحميل التي يعمل عليها رصيف الفندق.",
    ],
    entry: "controlled" as const,
  },
  {
    href: "/solutions/funders",
    name: ["Funders", "الممولون"],
    role: ["The liquidity", "السيولة"],
    body: [
      "Review consented evidence before a referral opens, and keep every credit decision with you.",
      "راجع الأدلة المصرح بها قبل أن تُفتح الإحالة، وابقِ كل قرار ائتمان لديك.",
    ],
    entry: "controlled" as const,
  },
] as const;

const AUTHORITY = [
  {
    title: ["One record from requirement to receipt.", "سجل واحد من المتطلب إلى الاستلام."],
    body: [
      "Specification, quote, approval, order and receiving evidence stay attached to the purchase they belong to.",
      "تبقى المواصفة والعرض والاعتماد والأمر ودليل الاستلام مرتبطة بالشراء الذي تخصه.",
    ],
  },
  {
    title: ["Each side reaches its own scope.", "كل طرف يصل إلى نطاقه وحده."],
    body: [
      "Every role reads the record through the scope its organisation was granted, and nothing crosses organisations without a grant.",
      "يقرأ كل دور السجل عبر النطاق الذي مُنح لمؤسسته، ولا يعبر أي شيء بين المؤسسات دون تفويض.",
    ],
  },
  {
    title: ["Approval belongs to a person.", "الاعتماد لشخص."],
    body: [
      "Software assembles the comparison; a named approver acts on it.",
      "يجمع البرنامج المقارنة، ويتصرف عليها معتمد مُسمّى.",
    ],
  },
  {
    title: ["Changes carry their author.", "التغييرات تحمل مؤلفها."],
    body: [
      "Every edit on the record shows who made it and when.",
      "كل تعديل على السجل يوضح من أجراه ومتى.",
    ],
  },
] as const;

const ROUTE_LINKS = [
  { href: "/solutions/hotels", label: ["Hotels", "الفنادق"] },
  { href: "/solutions/suppliers", label: ["Suppliers", "الموردون"] },
  { href: "/solutions/carriers", label: ["Carriers", "الناقلون"] },
  { href: "/solutions/funders", label: ["Funders", "الممولون"] },
] as const;

export function SolutionsIndexPage() {
  const { isArabic, dir } = useLanguage();

  return (
    <main className={styles.page} dir={dir}>
      {/* Band 1 · Hero — dark */}
      <section className={styles.heroBand} aria-labelledby="ix-hero-title">
        <div className={styles.shell} data-hero-grid="">
          <div className={styles.heroCopy}>
            <EditorialReveal>
              <p className={styles.bandLabel}>{isArabic ? "الحلول" : "Solutions"}</p>
              <h1 id="ix-hero-title" className={styles.display}>
                {isArabic ? "شراء واحد، أربعة أطراف على السجل." : "One purchase, four sides of the record."}
              </h1>
              <p className={styles.lead}>
                {isArabic
                  ? "الفنادق والموردون والناقلون والممولون المستقلون يحمل كل منهم جزءًا من الشراء نفسه. تربط HotelsVendors التسليمات وتُبقي كل قرار لدى الطرف الذي يملكه."
                  : "Hotels, suppliers, carriers and independent funders each hold a piece of the same purchase. HotelsVendors connects the handoffs and keeps every decision with the side that owns it."}
              </p>
              <div className={styles.actions}>
                <Link href="/register" className={styles.primaryBtn}>
                  {isArabic ? "أنشئ مساحة عمل" : "Create a workspace"}
                </Link>
                <Link href="/contact" className={styles.ghostBtn}>
                  {isArabic ? "تحدث إلى الفريق" : "Talk to the team"}
                </Link>
              </div>
            </EditorialReveal>
          </div>
          <div className={styles.heroPlate}>
            <Image
              src="/hero/source/terrace-table.jpeg"
              alt={isArabic ? "طاولة على شرفة فندقية، ثمرة شراء يمر عبر أربعة أطراف" : "A hotel terrace table, the result of a purchase that crosses four sides"}
              fill
              priority
              sizes="(max-width: 900px) 100vw, 42vw"
              style={{ objectFit: "cover", objectPosition: "center 60%" }}
            />
          </div>
        </div>
      </section>

      {/* Band 2 · Four routes — light, signature stagger */}
      <section className={styles.routesBand} aria-labelledby="ix-routes-title">
        <div className={styles.shell}>
          <EditorialReveal>
            <h2 id="ix-routes-title" className={styles.sectionTitle}>
              {isArabic ? "أربعة مداخل إلى السجل نفسه." : "Four routes into the same record."}
            </h2>
          </EditorialReveal>
          <HairlineExpand className={styles.headRule} delay={0.1} />
          <StaggerIndex className={styles.routeGrid}>
            {ROUTES.map((route) => (
              <StaggerIndexItem key={route.href} as="article" className={styles.routeCard}>
                <p className={styles.routeRole}>{isArabic ? route.role[1] : route.role[0]}</p>
                <h3 className={styles.routeName}>{isArabic ? route.name[1] : route.name[0]}</h3>
                <p className={styles.routeBody}>{isArabic ? route.body[1] : route.body[0]}</p>
                <p className={styles.routeMeta}>
                  <span
                    className={[
                      styles.modeChip,
                      route.entry === "controlled" ? styles.modeChipControlled : "",
                    ].join(" ")}
                  >
                    {route.entry === "self"
                      ? isArabic
                        ? "تسجيل مباشر"
                        : "Self-serve"
                      : isArabic
                        ? "تهيئة مُتحكم بها"
                        : "Controlled onboarding"}
                  </span>
                </p>
                <Link href={route.href} className={styles.routeLink}>
                  {isArabic ? "افتح المسار" : "Open the route"}
                  <ArrowRight size={15} aria-hidden="true" className={styles.routeArrow} />
                </Link>
              </StaggerIndexItem>
            ))}
          </StaggerIndex>
        </div>
      </section>

      {/* Band 3 · Authority — dark */}
      <section className={styles.authorityBand} aria-labelledby="ix-authority-title">
        <div className={styles.shell}>
          <EditorialReveal>
            <h2 id="ix-authority-title" className={styles.sectionTitle}>
              {isArabic ? "التسليمات تتصل. الصلاحيات لا تنتقل." : "The handoffs connect. The authority does not move."}
            </h2>
          </EditorialReveal>
          <div className={styles.scopeList}>
            {AUTHORITY.map((item, index) => (
              <EditorialReveal key={item.title[0]} delay={0.06 * index} className={styles.scopeRow}>
                <h3 className={styles.scopeTitle}>{isArabic ? item.title[1] : item.title[0]}</h3>
                <p className={styles.scopeBody}>{isArabic ? item.body[1] : item.body[0]}</p>
              </EditorialReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Band 4 · Two doors + route index — light */}
      <section className={styles.closeBand} aria-labelledby="ix-close-title">
        <div className={styles.shell} data-close-grid="">
          <div className={styles.closeCopy}>
            <div className={styles.brandRow}>
              <Image src="/logo-horse.png" alt="" width={30} height={30} aria-hidden="true" />
              <span className={styles.brandName}>HotelsVendors</span>
            </div>
            <h2 id="ix-close-title" className={styles.sectionTitle}>
              {isArabic ? "بابان إلى الشبكة." : "Two doors into the network."}
            </h2>
            <div className={styles.doorList}>
              <div className={styles.door}>
                <h3 className={styles.doorTitle}>
                  {isArabic ? "تسجيل مباشر" : "Self-serve"}
                </h3>
                <p className={styles.doorBody}>
                  {isArabic
                    ? "تسجّل الفنادق والموردون مباشرة وتنشئ مساحة عملها بنفسها."
                    : "Hotels and suppliers register directly and set up their own workspace."}
                </p>
                <Link href="/register" className={styles.inkBtn}>
                  {isArabic ? "اذهب إلى التسجيل" : "Go to registration"}
                </Link>
              </div>
              <div className={styles.door}>
                <h3 className={styles.doorTitle}>
                  {isArabic ? "تهيئة مُتحكم بها" : "Controlled onboarding"}
                </h3>
                <p className={styles.doorBody}>
                  {isArabic
                    ? "تُهيَّأ حسابات الناقلين والممولين بعد مراجعة شراكة، فيكون كل حساب واضحًا حول من يتصرف وما يبقى خاصًا."
                    : "Carrier and funder accounts are provisioned after a partner review, so each account is clear about who acts and what stays private."}
                </p>
                <Link href="/contact" className={styles.lineBtn}>
                  {isArabic ? "ابدأ محادثة شراكة" : "Start a partner conversation"}
                </Link>
              </div>
            </div>
          </div>
          <div className={styles.closeAside}>
            <div className={styles.closePlate}>
              <Image
                src="/src-albatros-marina.webp"
                alt={isArabic ? "واجهة مارينا فندقية حيث تلتقي عمليات الضيافة" : "Hotel marina front where hospitality operations meet"}
                fill
                sizes="(max-width: 900px) 100vw, 46vw"
                style={{ objectFit: "cover", objectPosition: "center" }}
              />
            </div>
            <nav className={styles.routeIndex} aria-label={isArabic ? "مسارات الحلول" : "Solution routes"}>
              {ROUTE_LINKS.map((route) => (
                <Link key={route.href} href={route.href} className={styles.routeIndexLink}>
                  <span>{isArabic ? route.label[1] : route.label[0]}</span>
                  <ArrowRight size={14} aria-hidden="true" className={styles.routeArrow} />
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </section>
    </main>
  );
}
