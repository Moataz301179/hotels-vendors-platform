'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/language-context';

const T: ReadonlyArray<readonly [string, string]> = [
  ["Solutions", "الحلول"],
  ["The purchase should not live in four different places.", "يجب ألا تعيش عملية الشراء في أربعة أماكن متفرقة."],
  ["A hotel needs a clear requirement and a named approval. A supplier needs the exact line it is answering. The dock needs to record what actually arrived. Finance needs evidence it can review. HotelsVendors joins those handoffs without handing any party someone else's authority.", "يحتاج الفندق إلى متطلب واضح واعتماد باسم مسؤول. ويحتاج المورد إلى البند نفسه الذي يجيب عليه. ويحتاج الرصيف إلى تسجيل ما وصل فعلًا. وتحتاج المالية إلى دليل قابل للمراجعة. تربط HotelsVendors هذه التسليمات دون أن تمنح أي طرف صلاحية طرف آخر."],
  ["Purchase record · illustrative", "سجل شراء · توضيحي"],
  ["One controlled path", "مسار مضبوط واحد"],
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
  ["One requirement, four jobs, one trail of evidence.", "متطلب واحد، وأربع مهام، وأثر واحد للأدلة."],
  ["Start with the problem you have to solve.", "ابدأ بالمشكلة التي تحتاج إلى حلها."],
  ["The network is shared. The visibility and the decision rights are not. Each organisation sees only the handoff it is authorised to own.", "الشبكة مشتركة، لكن الرؤية وصلاحيات القرار ليست كذلك. كل مؤسسة ترى التسليم المصرح لها بملكيته فقط."],
  ["Hotels", "الفنادق"],
  ["Available today", "متاح اليوم"],
  ["A price is agreed in one thread, approved in another, and the short delivery is discovered only when the invoice arrives.", "يُتفق على السعر في محادثة، ويُعتمد في أخرى، ولا يُكتشف نقص التسليم إلا عند وصول الفاتورة."],
  ["Keep the specification, quote and approval on the same purchase record", "احفظ المواصفة والعرض والاعتماد على سجل الشراء نفسه"],
  ["Compare supplier answers line by line, not by screenshot", "قارن عروض الموردين بندًا ببند، لا عبر لقطات شاشة"],
  ["Hold the receiving difference before the invoice is treated as complete", "علّق فرق الاستلام قبل اعتبار الفاتورة مكتملة"],
  ["Hotels", "صفحة الفنادق"],
  ["→", "→"],
  ["Suppliers", "الموردون"],
  ["Available today", "متاح اليوم"],
  ["You are asked to quote against incomplete specs and then chased for a price while the buyer compares numbers in a spreadsheet.", "يُطلب منك عرض مقابل مواصفات ناقصة، ثم يُطلب منك السعر بينما يقارن المشتري الأرقام في جدول."],
  ["Receive an allocated request with the exact quantity and specification", "استلم طلبًا مسندًا بالكمية والمواصفات الدقيقتين"],
  ["Answer on the same line with your price and lead time", "أجب على البند نفسه بسعرك ومدة التوريد"],
  ["Keep private terms with the hotel that asked", "احتفظ بالشروط الخاصة مع الفندق الذي طلب"],
  ["Suppliers", "صفحة الموردين"],
  ["→", "→"],
  ["Carriers", "الناقلون"],
  ["Provisioned access", "وصول مخصص"],
  ["A delivery is arranged by phone, the dock cannot tell what changed, and the shortage has no owner.", "تُرتّب الشحنة عبر الهاتف، فلا يعرف الرصيف ما تغير، ويصبح النقص بلا مسؤول."],
  ["Accept or decline an assigned movement in the portal", "اقبل أو اعتذر عن شحنة مسندة من البوابة"],
  ["Record pickup, transit, delivery and the dock code", "سجّل التحميل والطريق والتسليم ورمز الرصيف"],
  ["Leave receiving and payment authority with the hotel", "اترك استلام البضاعة وصلاحية الدفع للفندق"],
  ["Carriers", "صفحة الناقلين"],
  ["→", "→"],
  ["Funders", "الممولون"],
  ["Partner review", "مراجعة شراكة"],
  ["The file arrives without a complete evidence trail, so underwriting starts with follow-up rather than a decision.", "يصل الملف دون مسار أدلة مكتمل، فيبدأ تقييم المخاطر بالمتابعة بدل القرار."],
  ["Consent recorded before the referral", "الموافقة مسجلة قبل الإحالة"],
  ["Order, delivery and receipt evidence together", "أدلة الأمر والتسليم والاستلام معًا"],
  ["Status returns to the record; the decision stays with the funder", "الحالة تعود إلى السجل ويبقى القرار للممول"],
  ["Funders", "صفحة الممولين"],
  ["→", "→"],
  ["Egypt has about 1,300 tourist hotel establishments and 235,000 rooms, against a stated target of 500,000 rooms. Source: GAFI, Tourist Hotel Development Project feasibility study, November 2025.", "يبلغ عدد منشآت الفنادق السياحية في مصر نحو 1,300 منشأة و235 ألف غرفة، مقابل مستهدف معلن عند 500 ألف غرفة. المصدر: الهيئة العامة للاستثمار والمناطق الحرة، دراسة جدوى مشروع تطوير الفنادق السياحية، نوفمبر 2025."],
  ["One record, four views.", "سجل واحد، أربع زوايا."],
  ["The same purchase, seen from each side. Nobody retypes a line, and nobody edits a field they do not hold.", "العملية نفسها كما يراها كل طرف. لا أحد يعيد كتابة سطر، ولا أحد يعدّل حقلًا لا يملكه."],
  ["Illustrative purchase · EGP 84,320", "شراء توضيحي · 84,320 ج.م"],
  ["Illustrative structure", "هيكل توضيحي"],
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
  ["Credit and disbursement stay with the licensed provider.", "الائتمان والصرف لدى المزوّد المرخّص."],
  ["No silent edits", "لا تعديل صامت"],
  ["Every change carries who made it and when.", "كل تغيير يحمل اسم من أجراه ووقته."],
  ["Start with the job you own.", "ابدأ بالمهمة التي تملكها."],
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
<div className="rolegrid"><div className="rc"><div className="rh"><b>{t(20)}</b><span className="chip chip--ok ">{t(21)}</span></div><p className="sub">{t(22)}</p><ul><li>{t(23)}</li><li>{t(24)}</li><li>{t(25)}</li></ul><Link className="go" href="/solutions/hotels"><span>{t(26)}</span><em>{t(27)}</em></Link></div><div className="rc"><div className="rh"><b>{t(28)}</b><span className="chip chip--ok ">{t(29)}</span></div><p className="sub">{t(30)}</p><ul><li>{t(31)}</li><li>{t(32)}</li><li>{t(33)}</li></ul><Link className="go" href="/solutions/suppliers"><span>{t(34)}</span><em>{t(35)}</em></Link></div><div className="rc"><div className="rh"><b>{t(36)}</b><span className="chip chip--ok ">{t(37)}</span></div><p className="sub">{t(38)}</p><ul><li>{t(39)}</li><li>{t(40)}</li><li>{t(41)}</li></ul><Link className="go" href="/solutions/carriers"><span>{t(42)}</span><em>{t(43)}</em></Link></div><div className="rc"><div className="rh"><b>{t(44)}</b></div><p className="sub">{t(46)}</p><ul><li>{t(47)}</li><li>{t(48)}</li><li>{t(49)}</li></ul><Link className="go" href="/solutions/funders"><span>{t(50)}</span><em>{t(51)}</em></Link></div></div>
<p className="cap" style={{marginTop: '22px', maxWidth: '80ch'}}>{t(52)}</p>
</div></section>
<section className="sec sec--dark"><div className="wrap split">
<div><h2 className="hv">{t(53)}</h2><p className="lead">{t(54)}</p></div>
<div className="plate"><div className="plate-h"><span className="lbl">{t(55)}</span></div>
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
