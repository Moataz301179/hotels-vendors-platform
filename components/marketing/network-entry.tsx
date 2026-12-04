"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { useLanguage } from "@/lib/i18n/language-context";

import styles from "./network-entry.module.css";

const rolesEn = [
  {
    id: "hotel",
    index: "01",
    label: "Hotels",
    title: "Turn purchasing demand into one accountable operating record.",
    detail: "Bring requirements, approvals, purchase orders and receiving evidence into a workspace built for hotel teams and their properties.",
    facts: ["Control demand and approval authority", "Compare supply without publishing private terms", "Follow the record through delivery and receipt"],
    href: "/hotels/signup",
    action: "Register your hotel",
  },
  {
    id: "supplier",
    index: "02",
    label: "Vendors",
    title: "Serve qualified demand without exposing your commercial position.",
    detail: "Maintain catalogue evidence and respond when relevant work is allocated. Supplier identity remains sealed until the authorized commercial stage.",
    facts: ["Receive qualified hospitality demand", "Attach catalogue and commercial evidence", "Respond inside the controlled workflow"],
    href: "/suppliers/signup",
    action: "Register as a vendor",
  },
  {
    id: "receiving",
    index: "03",
    label: "Receiving",
    title: "Prove what arrived at the point of handoff.",
    detail: "HOVIN is the field path for delivery codes and goods-receipt evidence. The receiving team confirms quantity and condition before the record moves on.",
    facts: ["Confirm the assigned delivery handoff", "Capture goods-receipt evidence", "Keep the field action connected to the desk"],
    href: "/hovin",
    action: "See how HOVIN works",
  },
] as const;


const rolesAr = [
  { id: "hotel", index: "01", label: "الفنادق", title: "حوّل طلب الشراء إلى سجل تشغيلي واحد موثّق المسؤولية.", detail: "اجمع الاحتياجات والموافقات وأوامر الشراء وأدلة الاستلام في مساحة عمل مصممة لفرق الفنادق وعقاراتها.", facts: ["تحكّم في الطلب وصلاحية الموافقة", "قارن العروض دون نشر الشروط الخاصة", "تابع السجل حتى التسليم والاستلام"], href: "/hotels/signup", action: "سجّل فندقك" },
  { id: "supplier", index: "02", label: "الموردون", title: "لبِّ الطلب المؤهَّل دون كشف موقفك التجاري.", detail: "حافظ على أدلة الكتالوج وردّ عند إسناد عمل مناسب. تبقى هوية المورد محجوبة حتى المرحلة التجارية المصرّح بها.", facts: ["استقبل طلب ضيافة مؤهَّلًا", "أرفق أدلة الكتالوج والأدلة التجارية", "ردّ داخل المسار المضبوط"], href: "/suppliers/signup", action: "سجّل كمورد" },
  { id: "receiving", index: "03", label: "الاستلام", title: "أثبت ما وصل عند نقطة التسليم.", detail: "HOVIN هو مسار الميدان لرموز التسليم وأدلة استلام البضاعة. يؤكد فريق الاستلام الكمية والحالة قبل أن ينتقل السجل.", facts: ["أكّد تسليم الشحنة المسندة", "التقط دليل استلام البضاعة", "أبقِ إجراء الميدان مرتبطًا بالمكتب"], href: "/hovin", action: "تعرّف على HOVIN" },
] as const;

type RoleId = (typeof rolesEn)[number]["id"];
type RoleItem = { id: RoleId; index: string; label: string; title: string; detail: string; facts: readonly string[]; href: string; action: string };

export function NetworkEntry() {
  const [activeId, setActiveId] = useState<RoleId>("hotel");
  const { locale } = useLanguage();
  const isAr = locale === "ar";
  const roles = (isAr ? rolesAr : rolesEn) as readonly RoleItem[];
  const activeIndex = roles.findIndex((role) => role.id === activeId);
  const active = roles[activeIndex];
  const baseId = useId();

  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const backwards = event.key === "ArrowLeft" || event.key === "ArrowUp";
    const next = event.key === "Home" ? 0 : event.key === "End" ? roles.length - 1 : (index + (backwards ? -1 : 1) + roles.length) % roles.length;
    setActiveId(roles[next].id);
    document.getElementById(`${baseId}-role-${next}`)?.focus();
  }

  return (
    <section className={styles.join} aria-labelledby={`${baseId}-join-title`}>
      <div className={styles.shell}>
        <div className={styles.heading}>
          <h2 id={`${baseId}-join-title`}>{isAr ? "دورك يصبح اتصالًا حيًا بسلسلة التعاملات التجارية." : "Your role becomes a live connection into the commercial trail."}</h2>
          <p>{isAr ? "اختر نقطة الدخول التي تناسب عملك. تلتقط الفنادق الطلب، ويردّ الموردون على العمل المؤهَّل، ويعيد HOVIN تسليم الاستلام إلى السجل المحمي نفسه." : "Choose the entry point that matches your operation. Hotels capture demand, vendors respond to qualified work, and HOVIN carries the receiving handoff back into the same protected record."}</p>
        </div>

        <div className={styles.tabs} role="tablist" aria-label="Choose your network role">
          {roles.map(({ id, index, label }, roleIndex) => (
            <button
              className={styles.tab}
              data-active={activeId === id ? "true" : "false"}
              id={`${baseId}-role-${roleIndex}`}
              key={id}
              onClick={() => setActiveId(id)}
              onKeyDown={(event) => move(event, roleIndex)}
              role="tab"
              aria-selected={activeId === id}
              aria-controls={`${baseId}-console`}
              tabIndex={activeId === id ? 0 : -1}
              type="button"
            >
              <small>{index}</small>
              <strong>{label}</strong>
            </button>
          ))}
        </div>

        <div className={styles.console} id={`${baseId}-console`} role="tabpanel" aria-labelledby={`${baseId}-role-${activeIndex}`}>
          <div>
            <h3>{active.title}</h3>
            <p className={styles.detail}>{active.detail}</p>
            <Link href={active.href} className={styles.action}>
              {active.action} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <ol className={styles.facts}>
            {active.facts.map((fact, index) => <li key={fact}><span>{String(index + 1).padStart(2, "0")}</span><strong>{fact}</strong></li>)}
          </ol>
        </div>

        <div className={styles.rail}>
          <span>{isAr ? "يدخل الناقلون والممولون عبر إدراج شراكة مضبوط." : "Carriers and funders enter through controlled partner onboarding."}</span>
          <Link href="/contact">{isAr ? "استفسارات الشراكة" : "Partner enquiries"} <ArrowRight size={14} aria-hidden="true" /></Link>
        </div>
        <div className={styles.rail}>
          <span>{isAr ? "هل تحتاج نموذج التشغيل الكامل قبل اختيار المسار؟" : "Need the complete operating model before choosing a lane?"}</span>
          <Link href="/getting-started">{isAr ? "افتح الجولة الإرشادية" : "Open the guided walkthrough"} <ArrowRight size={14} aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}
