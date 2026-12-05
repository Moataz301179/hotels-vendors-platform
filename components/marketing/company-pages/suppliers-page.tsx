'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/language-context';

const T: ReadonlyArray<readonly [string, string]> = [
  ["Solutions · Suppliers", "الحلول · الموردون"],
  ["Qualified demand, not a directory listing.", "طلب مؤهل، لا إدراج في دليل."],
  ["Complete your operating profile, publish catalogue items for review, and answer the hotel requests assigned to your account.", "أكمل ملفك التشغيلي، وانشر بنود الكتالوج للمراجعة، وأجب طلبات الفنادق المسندة إلى حسابك."],
  ["01", "01"],
  ["Answer a request that was ", "أجب طلبًا "],
  ["written", "كُتب"],
  [" for you.", " لك."],
  ["A hotel sends an exact specification. You answer it on the record, with your price and lead time, and the hotel compares your answer with the others on the same line.", "يرسل الفندق مواصفة دقيقة، فتجيب عليها على السجل بسعرك ومدة توريدك، ويقارن الفندق ردك مع بقية الردود على السطر نفسه."],
  ["Complete your operating profile", "أكمل ملفك التشغيلي"],
  ["Available today", "متاح اليوم"],
  ["What you supply, where you deliver and how you operate.", "ما تورده، وأين تسلّم، وكيف تعمل."],
  ["Publish catalogue items for review", "انشر بنود الكتالوج للمراجعة"],
  ["Available today", "متاح اليوم"],
  ["Eligible items are checked before they appear anywhere.", "تُراجع البنود المؤهلة قبل أن تظهر في أي مكان."],
  ["Respond to assigned requests", "أجب الطلبات المسندة"],
  ["Available today", "متاح اليوم"],
  ["Answer the requests allocated to your account and keep the response on the record.", "أجب الطلبات المخصصة لحسابك واحفظ الرد على السجل."],
  ["Vendor account · demo", "حساب المورّد · تجريبي"],
  ["Demo data", "بيانات تجريبية"],
  ["Operating profile", "الملف التشغيلي"],
  ["Complete", "مكتمل"],
  ["Catalogue items", "بنود الكتالوج"],
  ["2 verified · 3 in review", "بندان موثقان · 3 قيد المراجعة"],
  ["Assigned requests", "الطلبات المسندة"],
  ["2 open", "طلبان مفتوحان"],
  ["Access follows assigned commercial relationships, not registration.", "الوصول يتبع علاقات تجارية مسندة، لا التسجيل."],
  ["Visibility · per request", "الظهور · لكل طلب"],
  ["Demo data", "بيانات تجريبية"],
  ["The hotel that asked", "الفندق الذي طلب"],
  ["Your response, price and lead time", "ردك وسعرك ومدة التوريد"],
  ["Other hotels", "فنادق أخرى"],
  ["Nothing", "لا شيء"],
  ["Your other customers", "عملاؤك الآخرون"],
  ["Nothing", "لا شيء"],
  ["Private terms stay private. A hotel sees your answer for its own request only.", "الشروط الخاصة تبقى خاصة. الفندق يرى ردك على طلبه هو فقط."],
  ["02", "02"],
  ["From profile to order, on ", "من الملف إلى الأمر، على سجل "],
  ["one", "واحد"],
  [" record.", "."],
  ["Verification, the assigned request and your answer sit in sequence, so the hotel can see what was reviewed and when you replied.", "التوثيق والطلب المسند وردك تأتي بالتسلسل، فيرى الفندق ما روجع ومتى أجبت."],
  ["Account progress · one record", "تقدم الحساب · سجل واحد"],
  ["3 of 5 reached", "3 من 5 مكتملة"],
  ["Profile", "الملف"],
  ["Catalogue review", "مراجعة الكتالوج"],
  ["Request assigned", "طلب مسند"],
  ["Response sent", "إرسال الرد"],
  ["Order", "الأمر"],
  ["Your answer closes against an e-invoice: every VAT-registered business in Egypt has had to issue e-invoices since 1 April 2023, and paper invoices stopped being valid on 1 July 2023. Source: Egyptian Tax Authority e-invoicing resolutions.", "ردك يُغلق بفاتورة إلكترونية: كل منشأة مسجلة في ضريبة القيمة المضافة في مصر ملزمة بإصدار الفاتورة الإلكترونية منذ 1 أبريل 2023، ولم تعد الفاتورة الورقية سارية منذ 1 يوليو 2023. المصدر: قرارات مصلحة الضرائب المصرية بشأن الفاتورة الإلكترونية."],
  ["State the record has reached", "حالة بلغها السجل"],
  ["State not reached yet", "حالة لم تُبلغ بعد"],
  ["Where the record is now", "موضع السجل الآن"],
  ["03", "03"],
  ["What registration does ", "ما "],
  ["not", "لا"],
  [" do.", " يفعله التسجيل."],
  ["Signing up is the start of a review, not a listing.", "التسجيل بداية مراجعة، لا إدراج."],
  ["Registration does not publish or verify your catalogue. Items are reviewed before they appear, and access follows assigned commercial relationships.", "التسجيل لا ينشر كتالوجك ولا يوثقه. تُراجع البنود قبل ظهورها، والوصول يتبع علاقات تجارية مسندة."],
  ["No listing by registration", "لا إدراج بمجرد التسجيل"],
  ["Publishing follows review of the item.", "النشر يأتي بعد مراجعة البند."],
  ["No access without an assignment", "لا وصول بدون إسناد"],
  ["You see the requests allocated to your account.", "ترى الطلبات المخصصة لحسابك."],
  ["No visibility into other terms", "لا اطلاع على شروط الآخرين"],
  ["Your prices stay with the hotel that asked.", "أسعارك تبقى مع الفندق الذي طلب."],
  ["04", "04"],
  ["Bring the catalogue you ", "ابدأ بالكتالوج الذي "],
  ["already", "لديك"],
  [" have.", "."],
  ["Create the vendor workspace, describe what you supply, and the first assigned request can be answered on the record.", "أنشئ مساحة المورّد، وصف ما تورده، وأول طلب مسند يمكن الإجابة عليه على السجل."],
  ["Create vendor workspace", "إنشاء مساحة المورّد"],
  ["All solutions", "كل الحلول"],
  ["Access boundaries", "حدود الوصول"],
];

const A: ReadonlyArray<readonly [string, string]> = [
  ["An engineering workbench with tools, parts and drawings laid out", "طاولة عمل هندسية عليها الأدوات والقطع والرسومات"],
];

export function SuppliersPage() {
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
<div className="hero-media"><img src="/category-engineering-ffe.webp" srcSet="/category-engineering-ffe-960.webp 960w, /category-engineering-ffe.webp 1920w" sizes="100vw" alt={a(0)} width="1448" height="1086" decoding="async" /></div>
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
<div className="rows"><div className="parties" style={{marginTop: '0'}}><div className="party"><b>{t(28)}</b><span>{t(29)}</span></div><div className="party"><b>{t(30)}</b><span>{t(31)}</span></div><div className="party"><b>{t(32)}</b><span>{t(33)}</span></div></div></div>
<div className="rec-foot">{t(34)}</div></div>
</div>
</div></section>
<section className="sec sec--dark"><div className="wrap">
<div className="shead"><div className="smark">{t(35)}</div><h2 className="hv">{t(36)}<span className="g">{t(37)}</span>{t(38)}</h2><p className="lead">{t(39)}</p></div>
<div className="prog">
<div className="prog-h"><span className="lbl">{t(40)}</span><span className="chip chip--dark ">{t(41)}</span></div>
<div className="states"><div className="st done"><span className="dot"></span><span className="t">{t(42)}</span><span className="line"></span></div><div className="st done"><span className="dot"></span><span className="t">{t(43)}</span><span className="line"></span></div><div className="st done"><span className="dot"></span><span className="t">{t(44)}</span><span className="line"></span></div><div className="st now"><span className="dot"></span><span className="t">{t(45)}</span><span className="line"></span></div><div className="st"><span className="dot"></span><span className="t">{t(46)}</span></div></div>
</div>
<div className="prog-foot">
<p className="sources">{t(47)}</p>
<ul className="legend">
<li><i className="lg lg--done"></i>{t(48)}</li>
<li><i className="lg"></i>{t(49)}</li>
<li><i className="lg lg--now"></i>{t(50)}</li>
</ul>
</div>
</div></section>
<section className="sec sec--surface rule"><div className="wrap split split--top">
<div><div className="smark">{t(51)}</div><h2 className="hv">{t(52)}<span className="g">{t(53)}</span>{t(54)}</h2><p className="lead">{t(55)}</p>
<div className="notice">{t(56)}</div></div>
<div className="points"><div><b>{t(57)}</b><span>{t(58)}</span></div><div><b>{t(59)}</b><span>{t(60)}</span></div><div><b>{t(61)}</b><span>{t(62)}</span></div></div>
</div></section>
<section className="sec sec--dark"><div className="wrap split split--top split--close">
<div><div className="smark">{t(63)}</div><h2 className="hv">{t(64)}<span className="g">{t(65)}</span>{t(66)}</h2><p className="lead">{t(67)}</p></div>
<div className="actions actions--stack"><Link className="btn btn--primary" href="/signup?role=vendor">{t(68)}</Link><Link className="btn btn--secondary" href="/solutions">{t(69)}</Link><Link className="btn btn--secondary" href="/security-overview">{t(70)}</Link></div>
</div></section>

    
    </main>
  );
}
