'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/language-context';

const T: ReadonlyArray<readonly [string, string]> = [
  ["Solutions · Hotels", "الحلول · الفنادق"],
  ["Buy as one organization, not one property at a time.", "اشترِ كمؤسسة واحدة، لا فندقًا تلو الآخر."],
  ["Recorded demand across your properties, one specification sent to the market, and approvals, orders and receiving kept on the same record.", "الطلب المسجل في فنادقك، ومواصفة واحدة تُرسل إلى السوق، والاعتمادات والأوامر والاستلام على السجل نفسه."],
  ["01", "01"],
  ["Send ", "أرسل مواصفة "],
  ["one", "واحدة"],
  [" specification. Compare like for like.", ". قارن على أساس واحد."],
  ["A requirement goes out with quantity, specification and delivery date. Answers come back on the same line, so price is not the only thing you are comparing.", "يخرج المتطلب بالكمية والمواصفات وموعد التسليم، وتعود العروض على السطر نفسه، فلا يكون السعر وحده ما تقارنه."],
  ["See recorded demand", "رؤية الطلب المسجل"],
  ["Available today", "متاح اليوم"],
  ["What your properties have already bought, in one place, before you ask the market.", "ما اشترته فنادقك بالفعل، في مكان واحد، قبل أن تسأل السوق."],
  ["Request supplier quotes", "طلب عروض من الموردين"],
  ["Available today", "متاح اليوم"],
  ["An exact specification sent as a requirement, with the responses kept side by side.", "مواصفة دقيقة تُرسل كمتطلب، والردود محفوظة جنبًا إلى جنب."],
  ["Follow orders and approvals", "متابعة الأوامر والاعتمادات"],
  ["Available today", "متاح اليوم"],
  ["Purchase orders, approvals and receiving tracked against the same record.", "أوامر الشراء والاعتمادات والاستلام متتبعة على السجل نفسه."],
  ["Combined demand · FY2026", "الطلب المجمّع · 2026"],
  ["Demo data", "بيانات تجريبية"],
  ["Linen and terry", "المفروشات والمناشف"],
  ["3 properties · 12,400 pcs", "3 فنادق · 12,400 قطعة"],
  ["Guest amenities", "مستلزمات الضيافة"],
  ["3 properties · 48,000 units", "3 فنادق · 48,000 وحدة"],
  ["HVAC filters", "فلاتر التكييف"],
  ["2 properties · 640 units", "فندقان · 640 وحدة"],
  ["Built from purchases your organization has already recorded. Demo figures.", "مبنية على مشتريات سجّلتها مؤسستك بالفعل. أرقام تجريبية."],
  ["Requirement · Linen, 12,400 pcs", "المتطلب · مفروشات، 12,400 قطعة"],
  ["Demo data", "بيانات تجريبية"],
  ["Supplier", "المورّد"],
  ["Unit price", "سعر الوحدة"],
  ["Lead time", "مدة التوريد"],
  ["Vendor A", "مورّد أ"],
  ["EGP 41.50", "41.50 ج.م"],
  ["10 days", "10 أيام"],
  ["Vendor B", "مورّد ب"],
  ["EGP 43.00", "43.00 ج.م"],
  ["7 days", "7 أيام"],
  ["Vendor C", "مورّد ج"],
  ["EGP 39.80", "39.80 ج.م"],
  ["21 days", "21 يومًا"],
  ["Answers stay on the record. Terms are visible only to the hotel that asked.", "الردود تبقى على السجل. الشروط يراها الفندق الذي طلب فقط."],
  ["02", "02"],
  ["The order, the approval and the receipt in ", "الأمر والاعتماد والاستلام في مكان "],
  ["one", "واحد"],
  [" place.", "."],
  ["Each state is a record, not a message. When the invoice arrives it is matched to the order and the receipt, instead of being filed next to a PDF.", "كل حالة سجل، لا رسالة. وعندما تصل الفاتورة تُطابق مع الأمر والاستلام، بدل أن تُحفظ بجوار ملف PDF."],
  ["Order progress · one record", "تقدم الأمر · سجل واحد"],
  ["3 of 5 reached", "3 من 5 مكتملة"],
  ["Request", "المتطلب"],
  ["Quotes", "العروض"],
  ["Order", "الأمر"],
  ["Received", "الاستلام"],
  ["ETA invoice", "الفاتورة الإلكترونية"],
  ["Every VAT-registered business in Egypt has had to issue e-invoices since 1 April 2023, and paper invoices stopped being valid on 1 July 2023. Source: Egyptian Tax Authority e-invoicing resolutions.", "كل منشأة مسجلة في ضريبة القيمة المضافة في مصر ملزمة بإصدار الفاتورة الإلكترونية منذ 1 أبريل 2023، ولم تعد الفاتورة الورقية سارية منذ 1 يوليو 2023. المصدر: قرارات مصلحة الضرائب المصرية بشأن الفاتورة الإلكترونية."],
  ["State the record has reached", "حالة بلغها السجل"],
  ["State not reached yet", "حالة لم تُبلغ بعد"],
  ["Where the record is now", "موضع السجل الآن"],
  ["03", "03"],
  ["What is ", "ما "],
  ["not", "ليس"],
  [" available yet.", " متاحًا بعد."],
  ["The page says what the product does today, so nobody signs up for a promise.", "الصفحة تقول ما يفعله المنتج اليوم، حتى لا يسجّل أحد على وعد."],
  ["Combined demand today reflects purchases your organization has already recorded. Cross-organization committed buying rounds are not yet available.", "الطلب المجمّع اليوم يعكس مشتريات سجّلتها مؤسستك بالفعل. جولات الشراء الملتزم بها بين المؤسسات ليست متاحة بعد."],
  ["Access follows your organization", "الوصول يتبع مؤسستك"],
  ["Each property sees what its role allows.", "كل فندق يرى ما يسمح به دوره."],
  ["No sharing without a grant", "لا مشاركة بدون تفويض"],
  ["Nothing is shared across organizations unless it is granted.", "لا يُشارك شيء بين المؤسسات إلا بتفويض."],
  ["No approval by software", "لا اعتماد من البرنامج"],
  ["The approver is a person named on the record.", "المعتمد شخص مذكور في السجل."],
  ["04", "04"],
  ["Start with what you ", "ابدأ بما اشتريته "],
  ["already", "بالفعل"],
  [" bought.", "."],
  ["Create the workspace, add the properties you run, and record the first requirement.", "أنشئ المساحة، وأضف الفنادق التي تديرها، وسجّل أول متطلب."],
  ["Create hotel workspace", "إنشاء مساحة الفندق"],
  ["All solutions", "كل الحلول"],
  ["Access boundaries", "حدود الوصول"],
];

const A: ReadonlyArray<readonly [string, string]> = [
  ["A hotel suite with the sea beyond the window", "جناح فندقي تطل نوافذه على البحر"],
];

export function HotelsPage() {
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


<section className="hero hero--img hero--scrim">
<div className="hero-media"><img src="/hero-clean.webp" srcSet="/hero-clean-960.webp 960w, /hero-clean.webp 1920w" sizes="100vw" alt={a(0)} width="1920" height="1080" decoding="async" /></div>
<div className="hero-band"><div className="wrap">
<p className="eyebrow">{t(0)}</p><h1 className="hv">{t(1)}</h1><p className="lead">{t(2)}</p>
</div></div>
</section>
<section className="sec rule"><div className="wrap split split--top split--text">
<div><div className="smark">{t(3)}</div><h2 className="hv">{t(4)}<span className="g">{t(5)}</span>{t(6)}</h2><p className="lead">{t(7)}</p><div className="points"><div><div className="pth"><b>{t(8)}</b><span className="chip chip--ok ">{t(9)}</span></div><span>{t(10)}</span></div><div><div className="pth"><b>{t(11)}</b><span className="chip chip--ok ">{t(12)}</span></div><span>{t(13)}</span></div><div><div className="pth"><b>{t(14)}</b><span className="chip chip--ok ">{t(15)}</span></div><span>{t(16)}</span></div></div></div>
<div className="stack2">
<div className="plate"><div className="plate-h"><span className="lbl">{t(17)}</span><span className="chip  ">{t(18)}</span></div>
<div className="rec-body"><div className="parties" style={{marginTop: '0'}}><div className="party"><b>{t(19)}</b><span>{t(20)}</span></div><div className="party"><b>{t(21)}</b><span>{t(22)}</span></div><div className="party"><b>{t(23)}</b><span>{t(24)}</span></div></div></div>
<div className="rec-foot">{t(25)}</div></div>
<div className="plate"><div className="plate-h"><span className="lbl">{t(26)}</span><span className="chip  ">{t(27)}</span></div>
<div className="rows"><table className="qtable"><thead><tr><th>{t(28)}</th><th>{t(29)}</th><th>{t(30)}</th></tr></thead><tbody><tr><td>{t(31)}</td><td>{t(32)}</td><td>{t(33)}</td></tr><tr><td>{t(34)}</td><td>{t(35)}</td><td>{t(36)}</td></tr><tr><td>{t(37)}</td><td>{t(38)}</td><td>{t(39)}</td></tr></tbody></table></div>
<div className="rec-foot">{t(40)}</div></div>
</div>
</div></section>
<section className="sec sec--dark"><div className="wrap">
<div className="shead"><div className="smark">{t(41)}</div><h2 className="hv">{t(42)}<span className="g">{t(43)}</span>{t(44)}</h2><p className="lead">{t(45)}</p></div>
<div className="prog">
<div className="prog-h"><span className="lbl">{t(46)}</span><span className="chip chip--dark ">{t(47)}</span></div>
<div className="states"><div className="st done"><span className="dot"></span><span className="t">{t(48)}</span><span className="line"></span></div><div className="st done"><span className="dot"></span><span className="t">{t(49)}</span><span className="line"></span></div><div className="st done"><span className="dot"></span><span className="t">{t(50)}</span><span className="line"></span></div><div className="st now"><span className="dot"></span><span className="t">{t(51)}</span><span className="line"></span></div><div className="st"><span className="dot"></span><span className="t">{t(52)}</span></div></div>
</div>
<div className="prog-foot">
<p className="sources">{t(53)}</p>
<ul className="legend">
<li><i className="lg lg--done"></i>{t(54)}</li>
<li><i className="lg"></i>{t(55)}</li>
<li><i className="lg lg--now"></i>{t(56)}</li>
</ul>
</div>
</div></section>
<section className="sec sec--surface rule"><div className="wrap split split--top">
<div><div className="smark">{t(57)}</div><h2 className="hv">{t(58)}<span className="g">{t(59)}</span>{t(60)}</h2><p className="lead">{t(61)}</p>
<div className="notice">{t(62)}</div></div>
<div className="points"><div><b>{t(63)}</b><span>{t(64)}</span></div><div><b>{t(65)}</b><span>{t(66)}</span></div><div><b>{t(67)}</b><span>{t(68)}</span></div></div>
</div></section>
<section className="sec sec--dark"><div className="wrap split split--top split--close">
<div><div className="smark">{t(69)}</div><h2 className="hv">{t(70)}<span className="g">{t(71)}</span>{t(72)}</h2><p className="lead">{t(73)}</p></div>
<div className="actions actions--stack"><Link className="btn btn--primary" href="/signup?role=hotel">{t(74)}</Link><Link className="btn btn--secondary" href="/solutions">{t(75)}</Link><Link className="btn btn--secondary" href="/security-overview">{t(76)}</Link></div>
</div></section>

    
    </main>
  );
}
