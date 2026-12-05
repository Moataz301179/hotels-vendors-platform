'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/language-context';

const T: ReadonlyArray<readonly [string, string]> = [
  ["Solutions", "الحلول"],
  ["Every party works from the same record.", "كل الأطراف تعمل من السجل نفسه."],
  ["The hotel raises the requirement, the supplier answers it, the carrier proves delivery, the funder carries the credit. Each one sees their own side of a single protected record, so nothing is retyped and nothing rests on a phone call.", "الفندق يطرح المتطلب، والمورّد يقدّم عرضه، والناقل يثبت التسليم، والممول يحمل الائتمان. كل طرف يرى جانبه من سجل واحد محمي، فلا إعادة كتابة ولا اعتماد على مكالمة هاتفية."],
  ["Record · PO-2411", "السجل · PO-2411"],
  ["Live", "متاح"],
  ["01", "01"],
  ["Hotel", "الفندق"],
  ["Raises the requirement, names the approver, records what arrived.", "يطرح المتطلب، ويسمّي المعتمد، ويسجل ما وصل."],
  ["02", "02"],
  ["Supplier", "المورّد"],
  ["Answers the allocated request and fixes price and terms on the order.", "يرد على الطلب المخصص ويثبّت السعر والشروط على الأمر."],
  ["03", "03"],
  ["Carrier", "الناقل"],
  ["Docks the count and the photos against the same record.", "يسجل العدد والصور على السجل نفسه."],
  ["04", "04"],
  ["Funder", "الممول"],
  ["Sees the consented referral. The licensed provider makes every credit decision.", "يرى الإحالة المبنية على الموافقة، والقرار الائتماني لدى المزوّد المرخّص."],
  ["One requirement, four parties, one trail of evidence.", "متطلب واحد، أربعة أطراف، وأثر واحد للأدلة."],
  ["Choose your side of the record.", "اختر جانبك من السجل."],
  ["The network is the same for everyone. What differs is the part of the record you are allowed to see, and the action you are accountable for.", "الشبكة واحدة للجميع. ما يختلف هو الجزء المسموح لك برؤيته، والفعل الذي تُحاسب عليه."],
  ["Hotels", "الفنادق"],
  ["Live", "متاح"],
  ["Procurement, engineering and finance working from one requirement instead of four spreadsheets.", "المشتريات والصيانة والمالية تعمل من متطلب واحد بدل أربعة جداول."],
  ["Raise a requirement with quantity, spec and delivery date", "طرح متطلب بالكمية والمواصفات وموعد التسليم"],
  ["Compare supplier answers on the same line", "مقارنة عروض الموردين على السطر نفسه"],
  ["Record receiving against the order", "تسجيل الاستلام مقابل أمر الشراء"],
  ["Hotels", "صفحة الفنادق"],
  ["→", "→"],
  ["Suppliers", "الموردون"],
  ["Live", "متاح"],
  ["Allocated demand, not a directory listing.", "طلب مخصص لك، لا إدراج في دليل."],
  ["A verified profile and catalogue", "ملف موثّق وكتالوج"],
  ["Requests that are already scoped", "طلبات محددة النطاق مسبقًا"],
  ["Order terms fixed in writing", "شروط الأمر مثبتة كتابةً"],
  ["Suppliers", "صفحة الموردين"],
  ["→", "→"],
  ["Carriers", "الناقلون"],
  ["Live", "متاح"],
  ["The handoff, the count and the proof.", "التسليم والعدد والإثبات."],
  ["Assigned delivery handoffs", "مهام تسليم مسندة إليك"],
  ["Exception notes on the same record", "ملاحظات الاستثناء على السجل نفسه"],
  ["Proof of receipt the hotel confirms", "إثبات استلام يؤكده الفندق"],
  ["Carriers", "صفحة الناقلين"],
  ["→", "→"],
  ["Funders", "الممولون"],
  ["In development", "قيد التطوير"],
  ["Consented referrals with the reconciliation attached.", "إحالات مبنية على موافقة، ومطابقة مرفقة بها."],
  ["Consent recorded before the referral", "الموافقة مسجلة قبل الإحالة"],
  ["Order and receipt evidence", "أدلة الأمر والاستلام"],
  ["Status back on the record, never the decision", "الحالة تعود على السجل، لا القرار"],
  ["Funders", "صفحة الممولين"],
  ["→", "→"],
  ["Egypt has about 1,300 tourist hotel establishments and 235,000 rooms, against a stated target of 500,000 rooms. Source: GAFI, Tourist Hotel Development Project feasibility study, November 2025.", "يبلغ عدد منشآت الفنادق السياحية في مصر نحو 1,300 منشأة و235 ألف غرفة، مقابل مستهدف معلن عند 500 ألف غرفة. المصدر: الهيئة العامة للاستثمار والمناطق الحرة، دراسة جدوى مشروع تطوير الفنادق السياحية، نوفمبر 2025."],
  ["One record, four views.", "سجل واحد، أربع زوايا."],
  ["The same purchase, seen from each side. Nobody retypes a line, and nobody edits a field they do not hold.", "العملية نفسها كما يراها كل طرف. لا أحد يعيد كتابة سطر، ولا أحد يعدّل حقلًا لا يملكه."],
  ["PO-2411 · EGP 84,320", "PO-2411 · 84,320 ج.م"],
  ["Demo data", "بيانات تجريبية"],
  ["Hotel", "الفندق"],
  ["Requirement, approvals, receipt, three supplier answers", "المتطلب والاعتمادات والاستلام وثلاثة عروض"],
  ["Supplier", "المورّد"],
  ["Its own line only: quantity, spec, delivery date", "سطره فقط: الكمية والمواصفات وموعد التسليم"],
  ["Carrier", "الناقل"],
  ["The handoff: count, photos, signature", "التسليم: العدد والصور والتوقيع"],
  ["Funder", "الممول"],
  ["Consented referral and the reconciliation status", "الإحالة المبنية على الموافقة وحالة المطابقة"],
  ["Views are set by the record, not by a settings page.", "الزوايا يحددها السجل، لا صفحة إعدادات."],
  ["What no role can do.", "ما لا يفعله أي طرف."],
  ["The boundary is the same for every party. That is what makes the record worth trusting.", "الحد نفسه لكل الأطراف، ولهذا يستحق السجل الثقة."],
  ["No invented supplier result", "لا نتيجة مورّد مُختلقة"],
  ["A supplier appears because the hotel's requirement was allocated to it.", "المورّد يظهر لأن متطلب الفندق خُصص له."],
  ["No approval by software", "لا اعتماد من البرنامج"],
  ["The approver is a person named on the record.", "المعتمد شخص مذكور في السجل."],
  ["No financing decision", "لا قرار تمويل"],
  ["Credit, pricing and disbursement stay with the licensed provider.", "الائتمان والتسعير والصرف لدى المزوّد المرخّص."],
  ["No silent edits", "لا تعديل صامت"],
  ["Every change carries who made it and when.", "كل تغيير يحمل اسم من أجراه ووقته."],
  ["Start where you sit.", "ابدأ من موقعك."],
  ["Choose the side of the record that matches your work.", "اختر جانب السجل الذي يطابق عملك."],
  ["For hotels", "للفنادق"],
  ["For suppliers", "للموردين"],
  ["For funders", "للممولين"],
];

const A: ReadonlyArray<readonly [string, string]> = [];  // EMPTY_A

export function SolutionsPage() {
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
<div className="chain"><div className="cn"><span className="dot">{t(5)}</span><div><b>{t(6)}</b><em>{t(7)}</em></div></div><div className="cn"><span className="dot">{t(8)}</span><div><b>{t(9)}</b><em>{t(10)}</em></div></div><div className="cn"><span className="dot">{t(11)}</span><div><b>{t(12)}</b><em>{t(13)}</em></div></div><div className="cn"><span className="dot">{t(14)}</span><div><b>{t(15)}</b><em>{t(16)}</em></div></div></div>
<div className="rec-foot">{t(17)}</div></div></div>
</div></section>
<section className="sec rule"><div className="wrap">
<div className="sec-head"><div><h2 className="hv">{t(18)}</h2></div><p className="lead" style={{margin: '0'}}>{t(19)}</p></div>
<div className="rolegrid"><div className="rc"><div className="rh"><b>{t(20)}</b><span className="chip chip--ok ">{t(21)}</span></div><p className="sub">{t(22)}</p><ul><li>{t(23)}</li><li>{t(24)}</li><li>{t(25)}</li></ul><Link className="go" href="/solutions/hotels"><span>{t(26)}</span><em>{t(27)}</em></Link></div><div className="rc"><div className="rh"><b>{t(28)}</b><span className="chip chip--ok ">{t(29)}</span></div><p className="sub">{t(30)}</p><ul><li>{t(31)}</li><li>{t(32)}</li><li>{t(33)}</li></ul><Link className="go" href="/solutions/suppliers"><span>{t(34)}</span><em>{t(35)}</em></Link></div><div className="rc"><div className="rh"><b>{t(36)}</b><span className="chip chip--ok ">{t(37)}</span></div><p className="sub">{t(38)}</p><ul><li>{t(39)}</li><li>{t(40)}</li><li>{t(41)}</li></ul><Link className="go" href="/solutions/carriers"><span>{t(42)}</span><em>{t(43)}</em></Link></div><div className="rc"><div className="rh"><b>{t(44)}</b><span className="chip chip--warn ">{t(45)}</span></div><p className="sub">{t(46)}</p><ul><li>{t(47)}</li><li>{t(48)}</li><li>{t(49)}</li></ul><Link className="go" href="/solutions/funders"><span>{t(50)}</span><em>{t(51)}</em></Link></div></div>
<p className="cap" style={{marginTop: '22px', maxWidth: '80ch'}}>{t(52)}</p>
</div></section>
<section className="sec sec--dark"><div className="wrap split">
<div><h2 className="hv">{t(53)}</h2><p className="lead">{t(54)}</p></div>
<div className="plate"><div className="plate-h"><span className="lbl">{t(55)}</span><span className="chip  ">{t(56)}</span></div>
<div className="rec-body"><div className="parties" style={{marginTop: '0'}}><div className="party"><b>{t(57)}</b><span>{t(58)}</span></div><div className="party"><b>{t(59)}</b><span>{t(60)}</span></div><div className="party"><b>{t(61)}</b><span>{t(62)}</span></div><div className="party"><b>{t(63)}</b><span>{t(64)}</span></div></div></div>
<div className="rec-foot">{t(65)}</div></div>
</div></section>
<section className="sec sec--surface rule"><div className="wrap split">
<div><h2 className="hv">{t(66)}</h2><p className="lead">{t(67)}</p></div>
<div className="points"><div><b>{t(68)}</b><span>{t(69)}</span></div><div><b>{t(70)}</b><span>{t(71)}</span></div><div><b>{t(72)}</b><span>{t(73)}</span></div><div><b>{t(74)}</b><span>{t(75)}</span></div></div>
</div></section>
<section className="sec sec--dark"><div className="wrap">
<h2 className="hv">{t(76)}</h2><p className="lead">{t(77)}</p><div className="actions"><Link className="btn btn--primary" href="/solutions/hotels">{t(78)}</Link><Link className="btn btn--secondary" href="/solutions/suppliers">{t(79)}</Link><Link className="btn btn--secondary" href="/solutions/funders">{t(80)}</Link></div>
</div></section>

    
    </main>
  );
}
