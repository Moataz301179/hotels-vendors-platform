'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/language-context';

const T: ReadonlyArray<readonly [string, string]> = [
  ["Product walkthrough", "مسار المنتج"],
  ["Follow one controlled sourcing workflow.", "اتبع مسار توريد واحدًا خاضعًا للضبط."],
  ["From a requirement to a receipt, the record stays connected across the people accountable for each handoff. This is the web workspace path.", "من المتطلب إلى إيصال الاستلام، يبقى السجل متصلًا بين الأشخاص المسؤولين عن كل تسليم. هذا هو المسار في مساحة العمل على الويب."],
  ["The record · one workflow", "السجل · مسار واحد"],
  ["6 handoffs", "6 تسليمات"],
  ["01", "01"],
  ["Requirement", "المتطلب"],
  ["Hotel states quantity and delivery need", "الفندق يحدد الكمية وحاجة التسليم"],
  ["02", "02"],
  ["Request for quotation", "طلب عرض السعر"],
  ["Eligible suppliers respond with terms", "الموردون المؤهلون يقدمون الشروط"],
  ["03", "03"],
  ["Purchase order", "أمر الشراء"],
  ["Hotel accepts one response", "الفندق يقبل عرضًا واحدًا"],
  ["04", "04"],
  ["Approval", "الاعتماد"],
  ["Authority gates the commitment", "السلطة تعتمد الالتزام"],
  ["05", "05"],
  ["Delivery time", "موعد التسليم"],
  ["Supplier commits a time", "المورّد يلتزم بموعد"],
  ["06", "06"],
  ["Goods receipt", "إيصال الاستلام"],
  ["Property records what arrived", "الفندق يسجل ما وصل"],
  ["A representation of the workflow, not live customer data or a simulated purchase order.", "تمثيل لسير العمل، لا بيانات عملاء حية ولا أمر شراء محاكى."],
  ["Six handoffs, one record.", "ستة تسليمات، وسجل واحد."],
  ["Each step names the party accountable for it. Nothing moves on until the current step is recorded.", "كل خطوة تحدد الطرف المسؤول عنها، ولا شيء ينتقل إلى الخطوة التالية قبل تسجيل الحالية."],
  ["01", "01"],
  ["A hotel records a requirement.", "الفندق يسجل متطلبًا."],
  ["Quantity and the delivery need, against the property that will receive it.", "الكمية وحاجة التسليم، مرتبطتين بالفندق الذي سيستلم."],
  ["Hotel", "الفندق"],
  ["02", "02"],
  ["Eligible suppliers receive the RFQ.", "الموردون المؤهلون يستلمون طلب العرض."],
  ["Each response carries complete commercial terms, so the comparison is like for like.", "كل عرض يحمل شروطًا تجارية كاملة، فتكون المقارنة على أساس واحد."],
  ["Suppliers", "الموردون"],
  ["03", "03"],
  ["The hotel accepts one response.", "الفندق يقبل عرضًا واحدًا."],
  ["The accepted terms become a purchase order on the same record.", "الشروط المقبولة تصبح أمر شراء على السجل نفسه."],
  ["Hotel", "الفندق"],
  ["04", "04"],
  ["Authority gates the approval.", "السلطة تعتمد قبل الالتزام."],
  ["Financial and organization authority decide before the commitment stands.", "السلطة المالية والمؤسسية تقرر قبل أن يصبح الالتزام قائمًا."],
  ["Finance and organization authority", "السلطة المالية والمؤسسية"],
  ["05", "05"],
  ["The supplier confirms the delivery time.", "المورّد يؤكد موعد التسليم."],
  ["A committed time, recorded against the order rather than agreed off the record.", "موعد ملتزم به، مسجل على الأمر لا متفق عليه خارج السجل."],
  ["Supplier", "المورّد"],
  ["06", "06"],
  ["The property records the receipt.", "الفندق يسجل الاستلام."],
  ["Quantities and evidence land in a goods receipt that closes the loop.", "الكميات والإثباتات تدخل في إيصال استلام يغلق الدورة."],
  ["Property", "الفندق"],
  ["Approval is a gate, not a message.", "الاعتماد بوابة، لا رسالة."],
  ["The purchase order only stands once the authority that carries the commitment has approved it. The record shows who approved, when, and on what terms.", "أمر الشراء لا يقوم إلا بعد اعتماد السلطة التي تحمل الالتزام، والسجل يبين من اعتمد ومتى وعلى أي شروط."],
  ["One accountable party per handoff", "مسؤول واحد لكل تسليم"],
  ["Each step has a named owner inside the organization, not a shared inbox.", "كل خطوة لها مالك محدد داخل المؤسسة، لا صندوق بريد مشترك."],
  ["The gate is recorded", "البوابة مسجلة"],
  ["Approval sits between the accepted response and the purchase order.", "الاعتماد يقع بين العرض المقبول وأمر الشراء."],
  ["The receipt closes the loop", "الإيصال يغلق الدورة"],
  ["What arrived is recorded against what was ordered, on the same record.", "ما وصل يسجل مقابل ما طُلب، على السجل نفسه."],
  ["The property floor runs on HOVIN.", "العمل في الفندق يجري على HOVIN."],
  ["Receipt evidence, quantity confirmation, ETA updates and approvals happen where the work happens, and land on the same record the office sees.", "إثبات الاستلام وتأكيد الكميات وتحديث مواعيد الوصول والاعتمادات تجري حيث يجري العمل، وتصل إلى السجل نفسه الذي تراه الإدارة."],
  ["HOVIN · mobile workspace", "HOVIN · مساحة العمل المحمولة"],
  ["On the property floor", "داخل الفندق"],
  ["Record receipt", "تسجيل الاستلام"],
  ["The goods receipt opens against the purchase order", "إيصال الاستلام يُفتح مقابل أمر الشراء"],
  ["Confirm quantity", "تأكيد الكمية"],
  ["Quantities confirmed as received, line by line", "الكميات تُؤكد كما وردت، بندًا بندًا"],
  ["Attach evidence", "إرفاق الإثبات"],
  ["Photos and documents attached to the line", "صور ومستندات تُرفق بالبند"],
  ["Review ETA", "مراجعة موعد الوصول"],
  ["The delivery time checked and updated from the floor", "الموعد يُراجع ويُحدَّث من موقع العمل"],
  ["All four are organization-scoped operational work.", "الأربعة جميعًا عمل تشغيلي داخل نطاق المؤسسة."],
  ["Walk it with your own records.", "جرّب المسار على سجلاتك."],
  ["Start the guide and the workspace is built around your organization's role.", "ابدأ الدليل، وتُبنى مساحة العمل حول دور مؤسستك."],
  ["Start the guide", "ابدأ الدليل"],
  ["Explore HOVIN", "استكشف HOVIN"],
  ["All solutions", "كل الحلول"],
];

const A: ReadonlyArray<readonly [string, string]> = [];  // EMPTY_A

export function WalkthroughPage() {
  const { locale } = useLanguage();
  const ar = locale === 'ar';
  const i = ar ? 1 : 0;
  const t = (n: number) => T[n][i];
  const a = (n: number) => A[n][i];
  return (
    <main className="hv-page">
      {ar && (
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&family=Noto+Naskh+Arabic:wght@400;500;600;700&display=swap"
          precedence="default"
        />
      )}


<section className="hero"><div className="wrap hero-in">
<div><p className="eyebrow">{t(0)}</p><h1 className="hv" style={{maxWidth: '16ch'}}>{t(1)}</h1>
<p className="lead">{t(2)}</p></div>
<div><div className="plate plate--dark">
<div className="plate-h"><span className="lbl">{t(3)}</span><span className="chip chip--dark ">{t(4)}</span></div>
<div className="chain chain--tight"><div className="cn"><span className="dot">{t(5)}</span><div><b>{t(6)}</b><em>{t(7)}</em></div></div><div className="cn"><span className="dot">{t(8)}</span><div><b>{t(9)}</b><em>{t(10)}</em></div></div><div className="cn"><span className="dot">{t(11)}</span><div><b>{t(12)}</b><em>{t(13)}</em></div></div><div className="cn"><span className="dot">{t(14)}</span><div><b>{t(15)}</b><em>{t(16)}</em></div></div><div className="cn"><span className="dot">{t(17)}</span><div><b>{t(18)}</b><em>{t(19)}</em></div></div><div className="cn"><span className="dot">{t(20)}</span><div><b>{t(21)}</b><em>{t(22)}</em></div></div></div>
<div className="rec-foot">{t(23)}</div></div></div>
</div></section>
<section className="sec rule"><div className="wrap">
<div className="sec-head"><div><h2 className="hv">{t(24)}</h2></div><p className="lead" style={{margin: '0'}}>{t(25)}</p></div>
<div className="flow6"><div className="fs"><span className="fn">{t(26)}</span><b>{t(27)}</b><p>{t(28)}</p><span className="who">{t(29)}</span></div><div className="fs"><span className="fn">{t(30)}</span><b>{t(31)}</b><p>{t(32)}</p><span className="who">{t(33)}</span></div><div className="fs"><span className="fn">{t(34)}</span><b>{t(35)}</b><p>{t(36)}</p><span className="who">{t(37)}</span></div><div className="fs"><span className="fn">{t(38)}</span><b>{t(39)}</b><p>{t(40)}</p><span className="who">{t(41)}</span></div><div className="fs"><span className="fn">{t(42)}</span><b>{t(43)}</b><p>{t(44)}</p><span className="who">{t(45)}</span></div><div className="fs"><span className="fn">{t(46)}</span><b>{t(47)}</b><p>{t(48)}</p><span className="who">{t(49)}</span></div></div>
</div></section>
<section className="sec sec--dark"><div className="wrap">
<div className="sec-head"><div><h2 className="hv">{t(50)}</h2></div><p className="lead" style={{margin: '0'}}>{t(51)}</p></div>
<div className="points points--row"><div><b>{t(52)}</b><span>{t(53)}</span></div><div><b>{t(54)}</b><span>{t(55)}</span></div><div><b>{t(56)}</b><span>{t(57)}</span></div></div>
</div></section>
<section className="sec sec--surface rule"><div className="wrap split">
<div><h2 className="hv">{t(58)}</h2><p className="lead">{t(59)}</p></div>
<div className="plate plate--guide"><div className="plate-h"><span className="lbl">{t(60)}</span><span className="chip  ">{t(61)}</span></div>
<div className="rec-body"><div className="parties" style={{marginTop: '0'}}><div className="party"><b>{t(62)}</b><span>{t(63)}</span></div><div className="party"><b>{t(64)}</b><span>{t(65)}</span></div><div className="party"><b>{t(66)}</b><span>{t(67)}</span></div><div className="party"><b>{t(68)}</b><span>{t(69)}</span></div></div></div>
<div className="rec-foot">{t(70)}</div></div>
</div></section>
<section className="sec sec--dark"><div className="wrap">
<h2 className="hv">{t(71)}</h2><p className="lead">{t(72)}</p><div className="actions"><Link className="btn btn--primary" href="/sign-up">{t(73)}</Link><Link className="btn btn--secondary" href="/hovin">{t(74)}</Link><Link className="btn btn--secondary" href="/solutions">{t(75)}</Link></div>
</div></section>

    
    </main>
  );
}
