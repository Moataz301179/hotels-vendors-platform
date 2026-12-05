'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/language-context';

const T: ReadonlyArray<readonly [string, string]> = [
  ["Platform", "المنصة"],
  ["One record. Every handoff.", "سجل واحد. كل تسليم."],
  ["A requirement moves from request to invoice without losing its commercial context, or the authority of whoever acts next.", "المتطلب ينتقل من أول طلب إلى الفاتورة دون أن يفقد سياقه التجاري، ولا صلاحية من يتصرف في الخطوة التالية."],
  ["01", "01"],
  ["Four workspaces, ", "أربع مساحات عمل "],
  ["one record", "وسجل واحد"],
  [".", "."],
  ["Shared context does not make commercial data public, and it does not transfer decision rights. Each party sees the handoff its role is authorised to own.", "السياق المشترك لا يجعل البيانات التجارية علنية، ولا ينقل صلاحية القرار. كل طرف يرى التسليم الذي يملكه دوره فقط."],
  ["One record · PO-2411", "سجل واحد · PO-2411"],
  ["Demo data", "بيانات تجريبية"],
  ["Request", "الطلب"],
  ["Quantity, spec, delivery date", "الكمية والمواصفات وتاريخ التسليم"],
  ["Approval", "الاعتماد"],
  ["Named approver, budget line", "معتمِد بالاسم وبند في الموازنة"],
  ["Order", "أمر الشراء"],
  ["Supplier, price, terms", "المورّد والسعر والشروط"],
  ["Delivery", "التسليم"],
  ["Carrier, code, received count", "الناقل والرمز والكمية المستلمة"],
  ["ETA invoice", "الفاتورة الإلكترونية"],
  ["UUID, VAT, matched to the order", "المعرّف والضريبة ومطابقتها بالأمر"],
  ["Each stage writes once. Nothing is re-typed downstream.", "كل مرحلة تُسجَّل مرة واحدة، ولا يُعاد إدخال شيء بعدها."],
  ["Hotel", "الفندق"],
  ["Live", "متاح"],
  ["Frames the requirement, keeps approval authority, records what arrived.", "يحدد الطلب ويحتفظ بصلاحية الاعتماد ويسجل ما وصل."],
  ["Supplier", "المورّد"],
  ["Live", "متاح"],
  ["Maintains its own catalogue evidence, answers allocated requests only.", "يحتفظ بأدلة كتالوجه ويجيب الطلبات المخصصة له فقط."],
  ["Carrier", "الناقل"],
  ["Live", "متاح"],
  ["Accepts an assigned movement, records the delivery and the code.", "يقبل الشحنة المسندة ويسجل التسليم والرمز."],
  ["Funder", "الممول"],
  ["In development", "قيد التطوير"],
  ["Sees evidence, keeps every credit, payout and collection decision.", "يرى الأدلة ويحتفظ بكل قرار ائتمان وصرف وتحصيل."],
  ["02", "02"],
  ["What the record holds, ", "ما يحمله السجل، "],
  ["stage by stage", "مرحلة بمرحلة"],
  [".", "."],
  ["Five stages, one line of evidence. A stage is closed when the evidence for it is on the record, not when someone says it is.", "خمس مراحل وخط واحد من الأدلة. المرحلة تُقفل عند وجود دليلها على السجل، لا عند قول أحد إنها تمت."],
  ["01", "01"],
  ["Request", "الطلب"],
  ["Line, quantity, spec and delivery date. Every supplier answers the same line.", "البند والكمية والمواصفات وتاريخ التسليم. كل مورّد يجيب على البند نفسه."],
  ["Hotel", "الفندق"],
  ["02", "02"],
  ["Approval", "الاعتماد"],
  ["The decision goes to the named approver, on the web or on the phone.", "القرار يذهب إلى المعتمِد بالاسم، على الويب أو على الهاتف."],
  ["Hotel", "الفندق"],
  ["03", "03"],
  ["Order", "أمر الشراء"],
  ["Price, terms and the supplier are fixed on the record the hotel approved.", "السعر والشروط والمورّد تثبت على السجل الذي اعتمده الفندق."],
  ["Supplier", "المورّد"],
  ["04", "04"],
  ["Delivery", "التسليم"],
  ["The carrier records the handoff; the dock records the count and the photos.", "الناقل يسجل التسليم، والرصيف يسجل العدد والصور."],
  ["Carrier", "الناقل"],
  ["05", "05"],
  ["ETA invoice", "الفاتورة الإلكترونية"],
  ["The cleared e-invoice is matched to the order and the receipt.", "الفاتورة المعتمدة تُطابَق بأمر الشراء وإذن الاستلام."],
  ["Hotel", "الفندق"],
  ["03", "03"],
  ["Where the intelligence ", "أين "],
  ["stops", "يتوقف"],
  [".", " الذكاء."],
  ["The platform organises permissioned records into decision briefs. It does not invent a supplier result, approve a purchase, guarantee a saving or take a financing decision.", "المنصة تنظم السجلات المصرَّح بها في ملخصات قرار. لا تختلق نتيجة مورّد، ولا تعتمد شراءً، ولا تضمن وفرًا، ولا تتخذ قرار تمويل."],
  ["No invented supplier result", "لا نتيجة مورّد مختلقة"],
  ["A supplier appears on a record because the hotel's requirement was allocated to it.", "المورّد يظهر على السجل لأن طلب الفندق خُصص له."],
  ["No approval by software", "لا اعتماد من البرنامج"],
  ["The approver is a person with a name on the record, not a threshold.", "المعتمِد شخص باسمه على السجل، وليس حدًا رقميًا."],
  ["No financing decision", "لا قرار تمويل"],
  ["Credit, pricing and disbursement stay with the licensed provider.", "الائتمان والتسعير والصرف تبقى للمزوّد المرخَّص."],
  ["04", "04"],
  ["Built for ", "مبنية على "],
  ["Egyptian conditions", "الشروط المصرية"],
  [".", "."],
  ["E-invoicing has been compulsory for every VAT-registered business since 1 April 2023, and a paper invoice has had no standing since 1 July 2023. The invoice is therefore the last link in the record, not a separate system.", "الفاتورة الإلكترونية إلزامية لكل منشأة مسجلة في ضريبة القيمة المضافة منذ 1 أبريل 2023، والفاتورة الورقية بلا حجية منذ 1 يوليو 2023. لذلك الفاتورة آخر حلقة في السجل، لا نظام منفصل عنه."],
  ["Source: Egyptian Tax Authority e-invoicing resolutions; paper invoices invalid from 1 July 2023.", "المصدر: قرارات مصلحة الضرائب المصرية بشأن الفاتورة الإلكترونية؛ سقوط حجية الفاتورة الورقية من 1 يوليو 2023."],
  ["ETA invoice match", "مطابقة الفاتورة الإلكترونية"],
  ["Demo data", "بيانات تجريبية"],
  ["ETA UUID", "معرّف الفاتورة"],
  ["Accepted", "مقبولة"],
  ["Invoice total", "إجمالي الفاتورة"],
  ["EGP 84,320", "84,320 ج.م"],
  ["Order total", "إجمالي الأمر"],
  ["EGP 84,320", "84,320 ج.م"],
  ["Receipt", "الاستلام"],
  ["48 of 60 · 12 short", "48 من 60 · نقص 12"],
  ["Variance", "الفرق"],
  ["EGP 16,864 held", "16,864 ج.م محتجز"],
  ["Matched to the order and the receipt, not to a PDF.", "مطابقة بأمر الشراء وإذن الاستلام، لا بملف PDF."],
  ["05", "05"],
  ["Start with your ", "ابدأ ب"],
  ["workspace", "مساحة عملك"],
  [".", "."],
  ["One record, from the first request to the cleared invoice.", "سجل واحد من أول طلب إلى الفاتورة المعتمدة."],
  ["Open a workspace", "افتح مساحة عمل"],
  ["Read the About page", "اقرأ صفحة عن المنصة"],
];

const A: ReadonlyArray<readonly [string, string]> = [
  ["An in-room tablet, a printer and a router on a hotel room desk, with the bed and a window on the sea behind", "جهاز لوحي وطابعة وراوتر على مكتب غرفة فندق، وخلفها السرير ونافذة تطل على البحر"],
];

export function PlatformPage() {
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


<section className="hero hero--img">
<div className="hero-media"><img src="/category-hotel-technology.webp" srcSet="/category-hotel-technology-960.webp 960w, /category-hotel-technology.webp 1920w" sizes="100vw" alt={a(0)} width="1672" height="941" decoding="async" /></div>
<div className="hero-band"><div className="wrap">
<p className="eyebrow">{t(0)}</p><h1 className="hv">{t(1)}</h1><p className="lead">{t(2)}</p>
</div></div>
</section>
<section className="sec rule"><div className="wrap">
<div className="split split--top split--text">
<div><div className="smark">{t(3)}</div><h2 className="hv">{t(4)}<span className="g">{t(5)}</span>{t(6)}</h2><p className="lead">{t(7)}</p></div>
<div className="stack2"><div className="plate">
<div className="plate-h"><span className="lbl">{t(8)}</span><span className="chip  ">{t(9)}</span></div>
<div className="rec-body"><div className="parties" style={{marginTop: '0'}}><div className="party"><b>{t(10)}</b><span>{t(11)}</span></div><div className="party"><b>{t(12)}</b><span>{t(13)}</span></div><div className="party"><b>{t(14)}</b><span>{t(15)}</span></div><div className="party"><b>{t(16)}</b><span>{t(17)}</span></div><div className="party"><b>{t(18)}</b><span>{t(19)}</span></div></div></div>
<div className="rec-foot">{t(20)}</div></div></div>
</div>
<div className="quad" style={{marginTop: 'clamp(24px,3.4vw,40px)'}}><div className="role"><div className="rh"><b>{t(21)}</b><span className="chip chip--ok ">{t(22)}</span></div><p>{t(23)}</p></div><div className="role"><div className="rh"><b>{t(24)}</b><span className="chip chip--ok ">{t(25)}</span></div><p>{t(26)}</p></div><div className="role"><div className="rh"><b>{t(27)}</b><span className="chip chip--ok ">{t(28)}</span></div><p>{t(29)}</p></div><div className="role"><div className="rh"><b>{t(30)}</b><span className="chip chip--warn ">{t(31)}</span></div><p>{t(32)}</p></div></div>
</div></section>
<section className="sec sec--dark"><div className="wrap">
<div className="shead"><div className="smark">{t(33)}</div><h2 className="hv">{t(34)}<span className="g">{t(35)}</span>{t(36)}</h2><p className="lead">{t(37)}</p></div>
<div className="steps steps--five"><div className="step"><span className="n">{t(38)}</span><b>{t(39)}</b><p>{t(40)}</p><span className="who">{t(41)}</span></div><div className="step"><span className="n">{t(42)}</span><b>{t(43)}</b><p>{t(44)}</p><span className="who">{t(45)}</span></div><div className="step"><span className="n">{t(46)}</span><b>{t(47)}</b><p>{t(48)}</p><span className="who">{t(49)}</span></div><div className="step"><span className="n">{t(50)}</span><b>{t(51)}</b><p>{t(52)}</p><span className="who">{t(53)}</span></div><div className="step"><span className="n">{t(54)}</span><b>{t(55)}</b><p>{t(56)}</p><span className="who">{t(57)}</span></div></div>
</div></section>
<section className="sec sec--surface rule"><div className="wrap split split--top">
<div><div className="smark">{t(58)}</div><h2 className="hv">{t(59)}<span className="g">{t(60)}</span>{t(61)}</h2><p className="lead">{t(62)}</p></div>
<div className="points"><div><b>{t(63)}</b><span>{t(64)}</span></div><div><b>{t(65)}</b><span>{t(66)}</span></div><div><b>{t(67)}</b><span>{t(68)}</span></div></div>
</div></section>
<section className="sec sec--dark"><div className="wrap split split--top">
<div><div className="smark">{t(69)}</div><h2 className="hv">{t(70)}<span className="g">{t(71)}</span>{t(72)}</h2><p className="lead">{t(73)}</p>
<p className="cap" style={{marginTop: '16px', maxWidth: '52ch'}}>{t(74)}</p></div>
<div className="plate"><div className="plate-h"><span className="lbl">{t(75)}</span><span className="chip  ">{t(76)}</span></div>
<div className="rows"><div className="row"><span>{t(77)}</span><span className="v"><b>{t(78)}</b></span></div><div className="row"><span>{t(79)}</span><span className="v"><b>{t(80)}</b></span></div><div className="row"><span>{t(81)}</span><span className="v"><b>{t(82)}</b></span></div><div className="row"><span>{t(83)}</span><span className="v"><b>{t(84)}</b></span></div><div className="row"><span>{t(85)}</span><span className="v"><b>{t(86)}</b></span></div></div>
<div className="rec-foot">{t(87)}</div></div>
</div></section>
<section className="sec rule"><div className="wrap split split--top split--close">
<div><div className="smark">{t(88)}</div><h2 className="hv">{t(89)}<span className="g">{t(90)}</span>{t(91)}</h2><p className="lead">{t(92)}</p></div>
<div className="actions actions--stack"><Link className="btn btn--primary" href="/register">{t(93)}</Link><Link className="btn btn--secondary" href="/about">{t(94)}</Link></div>
</div></section>

    
    </main>
  );
}
