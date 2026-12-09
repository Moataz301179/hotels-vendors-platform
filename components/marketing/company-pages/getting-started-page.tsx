'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/language-context';

const T: ReadonlyArray<readonly [string, string]> = [
  ["Before you join", "قبل الانضمام"],
  ["Start with the organisation that will do the work.", "ابدأ بالمؤسسة التي ستقوم بالعمل."],
  ["HotelsVendors activates hotel and supplier workspaces for defined organisations. Carriers and funders come in through partner review.", "تُفعّل HotelsVendors مساحات الفنادق والموردين لمؤسسات محددة. أما الناقلون والممولون فيدخلون عبر مراجعة شراكة."],
  ["Guided onboarding", "تسجيل موجّه"],
  ["4 steps", "4 خطوات"],
  ["1 · Your role", "1 · دورك"],
  ["Hotel or supplier", "فندق أم مورّد"],
  ["2 · Organisation", "2 · المؤسسة"],
  ["Registered name and country", "الاسم المسجل والدولة"],
  ["3 · Members", "3 · الأعضاء"],
  ["Who approves, who receives", "من يعتمد ومن يستلم"],
  ["4 · First record", "4 · أول سجل"],
  ["A requirement or a catalogue line", "متطلب أو بند كتالوج"],
  ["The guide asks the role first. There is no generic trial account.", "الدليل يسأل عن الدور أولًا. لا حساب تجريبي عام."],
  ["Choose the public role. The guide does the rest.", "اختر الدور العام، والدليل يتولى الباقي."],
  ["Three ways in, and each one starts from the organisation rather than from a form.", "ثلاثة مداخل، وكل واحد يبدأ من المؤسسة لا من استمارة."],
  ["Hotels", "الفنادق"],
  ["Available now", "متاح الآن"],
  ["Create the organisation profile, set member permissions, then source and route purchasing through approval.", "أنشئ ملف المؤسسة، وحدد صلاحيات الأعضاء، ثم وجّه المشتريات عبر الاعتماد."],
  ["Organisation profile first, then members", "ملف المؤسسة أولًا ثم الأعضاء"],
  ["Requirements routed through approval", "المتطلبات تمر عبر الاعتماد"],
  ["Receiving recorded by the property", "الفندق يسجل الاستلام"],
  ["Hotels", "صفحة الفنادق"],
  ["→", "→"],
  ["Suppliers", "الموردون"],
  ["Available now", "متاح الآن"],
  ["Create the vendor profile, complete the required review, then publish eligible listings and answer assigned RFQs.", "أنشئ ملف المورّد، وأكمل المراجعة المطلوبة، ثم انشر البنود المؤهلة وأجب طلبات العروض المسندة."],
  ["Profile and review before anything publishes", "الملف والمراجعة قبل أي نشر"],
  ["Catalogue items checked one by one", "مراجعة بنود الكتالوج بندًا بندًا"],
  ["Assigned requests only", "طلبات العروض المسندة فقط"],
  ["Suppliers", "صفحة الموردين"],
  ["→", "→"],
  ["Partners", "الشركاء"],
  ["Partner review", "مراجعة شراكة"],
  ["Carriers and funders use provisioned access. Each organisation keeps its own commercial, underwriting and operating authority.", "الناقلون والممولون يستخدمون وصولًا مهيأً، وكل مؤسسة تحتفظ بسلطتها التجارية والائتمانية والتشغيلية."],
  ["Carrier access through partner review", "وصول الناقلين عبر مراجعة شراكة"],
  ["Funder access through partner review", "وصول الممولين عبر مراجعة شراكة"],
  ["Your authority stays yours", "سلطتك تبقى لك"],
  ["Partner enquiry", "استفسار شراكة"],
  ["→", "→"],
  ["No transaction before a credit line.", "لا معاملة قبل خط ائتمان."],
  ["An order, a referral and a payout all wait for a credit line to be in place. The network records the evidence; the licensed party carries the money.", "الأمر والإحالة والصرف كلها تنتظر وجود خط ائتمان. الشبكة تسجل الأدلة، والطرف المرخص يحمل المال."],
  ["Role", "الدور"],
  ["Organisation", "المؤسسة"],
  ["Members", "الأعضاء"],
  ["Credit line", "خط الائتمان"],
  ["First record", "أول سجل"],
  ["Credit line first", "خط الائتمان أولًا"],
  ["Nothing is transacted before a credit line is in place.", "لا تُنفذ معاملة قبل وجود خط ائتمان."],
  ["The funder carries its own rails", "الممول يحمل مساره"],
  ["Payment processing stays with the licensed provider, not the network.", "معالجة المدفوعات تبقى لدى المزوّد المرخّص، لا الشبكة."],
  ["Partners are reviewed", "الشركاء يُراجعون"],
  ["Carrier and funder access is provisioned, not self-served.", "وصول الناقلين والممولين مهيأ، لا ذاتي."],
  ["What the guide will ask for.", "ما سيسأل عنه الدليل."],
  ["Four things, in order, and nothing before them.", "أربعة أشياء بالترتيب، ولا شيء قبلها."],
  ["The guide · questions", "الدليل · الأسئلة"],
  ["Onboarding", "التسجيل"],
  ["Your role", "دورك"],
  ["Hotel or supplier, asked first", "فندق أم مورّد، يُسأل أولًا"],
  ["Your organisation", "مؤسستك"],
  ["The registered name and the country it operates in", "الاسم المسجل والدولة التي تعمل فيها"],
  ["Your people", "أعضاؤك"],
  ["Who approves, who receives", "من يعتمد ومن يستلم"],
  ["Your work", "عملك"],
  ["The properties you run, or the lines you supply", "الفنادق التي تديرها أو البنود التي توردها"],
  ["Answers stay with the organisation that gave them.", "الإجابات تبقى مع المؤسسة التي قدمتها."],
  ["Begin with your role.", "ابدأ من دورك."],
  ["The guide asks one question first, then builds the workspace around the answer.", "يسأل الدليل سؤالًا واحدًا أولًا، ثم يبني المساحة على أساس الجواب."],
  ["Start the guide", "ابدأ الدليل"],
  ["Partner enquiry", "استفسار شراكة"],
  ["All solutions", "كل الحلول"],
];

const A: ReadonlyArray<readonly [string, string]> = [];  // EMPTY_A

export function GettingStartedPage() {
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
<div><p className="eyebrow">{t(0)}</p><h1 className="hv" style={{maxWidth: '17ch'}}>{t(1)}</h1>
<p className="lead">{t(2)}</p></div>
<div><div className="plate plate--dark">
<div className="plate-h"><span className="lbl">{t(3)}</span><span className="chip chip--dark ">{t(4)}</span></div>
<div className="rec-body"><div className="parties" style={{marginTop: '0'}}><div className="party"><b>{t(5)}</b><span>{t(6)}</span></div><div className="party"><b>{t(7)}</b><span>{t(8)}</span></div><div className="party"><b>{t(9)}</b><span>{t(10)}</span></div><div className="party"><b>{t(11)}</b><span>{t(12)}</span></div></div></div>
<div className="rec-foot">{t(13)}</div></div></div>
</div></section>
<section className="sec rule"><div className="wrap">
<div className="sec-head"><div><h2 className="hv">{t(14)}</h2></div><p className="lead" style={{margin: '0'}}>{t(15)}</p></div>
<div className="rolegrid rolegrid--3"><div className="rc"><div className="rh"><b>{t(16)}</b><span className="chip chip--ok ">{t(17)}</span></div><p className="sub">{t(18)}</p><ul><li>{t(19)}</li><li>{t(20)}</li><li>{t(21)}</li></ul><Link className="go" href="/solutions/hotels"><span>{t(22)}</span><em>{t(23)}</em></Link></div><div className="rc"><div className="rh"><b>{t(24)}</b><span className="chip chip--ok ">{t(25)}</span></div><p className="sub">{t(26)}</p><ul><li>{t(27)}</li><li>{t(28)}</li><li>{t(29)}</li></ul><Link className="go" href="/solutions/suppliers"><span>{t(30)}</span><em>{t(31)}</em></Link></div><div className="rc"><div className="rh"><b>{t(32)}</b><span className="chip chip--warn ">{t(33)}</span></div><p className="sub">{t(34)}</p><ul><li>{t(35)}</li><li>{t(36)}</li><li>{t(37)}</li></ul><Link className="go" href="/contact"><span>{t(38)}</span><em>{t(39)}</em></Link></div></div>
</div></section>
<section className="sec sec--dark"><div className="wrap">
<div className="sec-head"><div><h2 className="hv">{t(40)}</h2></div><p className="lead" style={{margin: '0'}}>{t(41)}</p></div>
<div className="states"><div className="st done"><span className="dot"></span><span className="t">{t(42)}</span><span className="line"></span></div><div className="st done"><span className="dot"></span><span className="t">{t(43)}</span><span className="line"></span></div><div className="st now"><span className="dot"></span><span className="t">{t(44)}</span><span className="line"></span></div><div className="st"><span className="dot"></span><span className="t">{t(45)}</span><span className="line"></span></div><div className="st"><span className="dot"></span><span className="t">{t(46)}</span></div></div>
<div className="points points--row"><div><b>{t(47)}</b><span>{t(48)}</span></div><div><b>{t(49)}</b><span>{t(50)}</span></div><div><b>{t(51)}</b><span>{t(52)}</span></div></div>
</div></section>
<section className="sec sec--surface rule"><div className="wrap split">
<div><h2 className="hv">{t(53)}</h2><p className="lead">{t(54)}</p></div>
<div className="plate plate--guide"><div className="plate-h"><span className="lbl">{t(55)}</span><span className="chip  ">{t(56)}</span></div>
<div className="rec-body"><div className="parties" style={{marginTop: '0'}}><div className="party"><b>{t(57)}</b><span>{t(58)}</span></div><div className="party"><b>{t(59)}</b><span>{t(60)}</span></div><div className="party"><b>{t(61)}</b><span>{t(62)}</span></div><div className="party"><b>{t(63)}</b><span>{t(64)}</span></div></div></div>
<div className="rec-foot">{t(65)}</div></div>
</div></section>
<section className="sec sec--dark"><div className="wrap">
<h2 className="hv">{t(66)}</h2><p className="lead">{t(67)}</p><div className="actions"><Link className="btn btn--primary" href="/sign-up">{t(68)}</Link><Link className="btn btn--secondary" href="/contact">{t(69)}</Link><Link className="btn btn--secondary" href="/solutions">{t(70)}</Link></div>
</div></section>

    
    </main>
  );
}
