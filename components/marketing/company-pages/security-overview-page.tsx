'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/language-context';

const T: ReadonlyArray<readonly [string, string]> = [
  ["Security overview", "نظرة على الأمان"],
  ["Clear access boundaries.", "حدود وصول واضحة."],
  ["One network, separate organization workspaces. Public discovery does not grant access to purchasing records or institutional data.", "شبكة واحدة، ومساحات عمل منفصلة لكل مؤسسة. الاكتشاف العام لا يمنح وصولًا إلى سجلات الشراء أو البيانات المؤسسية."],
  ["The authorization path", "مسار التخويل"],
  ["Per request", "لكل طلب"],
  ["Session", "الجلسة"],
  ["Clerk authenticates the session", "يتحقق Clerk من الجلسة"],
  ["Verified email", "البريد المتحقق منه"],
  ["The server resolves an active database user", "الخادم يحدد مستخدمًا فعّالًا في قاعدة البيانات"],
  ["Role and tenant", "الدور والمستأجر"],
  ["Persisted role, tenant and record relationship", "الدور والمستأجر والعلاقة بالسجل، محفوظة"],
  ["The record", "السجل"],
  ["Checked on the record, not on the menu", "يُفحص على السجل نفسه، لا في القائمة"],
  ["Navigation visibility is not authorization.", "ظهور التنقل ليس تخويلًا."],
  ["Three controls, and what each one does not claim.", "ثلاثة ضوابط، وما لا تدّعيه كل واحدة."],
  ["Each control below states its own boundary.", "كل ضابط أدناه يذكر حدّه هو."],
  ["Identity and authorization", "الهوية والتخويل"],
  ["Clerk authenticates sessions. The server resolves an active database user using the verified primary email, then checks the persisted role, tenant and record relationship.", "يتحقق Clerk من الجلسات، ويحدد الخادم مستخدمًا فعّالًا في قاعدة البيانات عبر البريد الأساسي المتحقق منه، ثم يفحص الدور والمستأجر والعلاقة بالسجل."],
  ["Boundary", "الحد"],
  ["Navigation visibility is not authorization.", "ظهور التنقل ليس تخويلًا."],
  ["Audit and sharing", "المراجعة والمشاركة"],
  ["Administrators can review their organization's audit records. External institutional access is explicitly scoped, expiring and revocable.", "يستطيع المسؤولون مراجعة سجلات المراجعة لمؤسستهم، والوصول المؤسسي الخارجي يكون محدد النطاق وله تاريخ انتهاء وقابل للإلغاء."],
  ["Boundary", "الحد"],
  ["HotelsVendors does not run credit scoring or make lending decisions.", "لا تُجري HotelsVendors تقييمًا ائتمانيًا ولا تتخذ قرارات إقراض."],
  ["Operational verification", "التحقق التشغيلي"],
  ["Production identity configuration, encryption, backup recovery and institution connections require operational verification.", "إعداد الهوية في بيئة التشغيل والتشفير والنسخ الاحتياطي والاستعادة واتصالات المؤسسات تحتاج إلى تحقق تشغيلي."],
  ["Boundary", "الحد"],
  ["These controls are not a security certification.", "هذه الضوابط ليست شهادة أمنية."],
  ["Who can see what.", "من يرى ماذا."],
  ["Access is decided by the record relationship, not by which page a person can reach.", "الوصول يُحدد بالعلاقة بالسجل، لا بالصفحة التي يستطيع الشخص الوصول إليها."],
  ["01", "01"],
  ["Public", "عام"],
  ["Catalogue and vendor pages. No purchasing records and no institutional data.", "صفحات الكتالوج والموردين. لا سجلات شراء ولا بيانات مؤسسية."],
  ["02", "02"],
  ["Organization", "المؤسسة"],
  ["Members, requirements, approvals and receiving for that organization only.", "الأعضاء والمتطلبات والاعتمادات والاستلام لتلك المؤسسة وحدها."],
  ["03", "03"],
  ["Institution", "المؤسسة المالية"],
  ["Explicitly scoped, expiring and revocable. Never open-ended.", "محدد النطاق، وله تاريخ انتهاء، وقابل للإلغاء. وليس مفتوحًا."],
  ["HOTELSVENDORS does not run credit scoring or make lending decisions.", "لا تُجري HotelsVendors تقييمًا ائتمانيًا ولا تتخذ قرارات إقراض."],
  ["Check your own permissions.", "راجع صلاحياتك."],
  ["Administrators can review their organization's audit records and who holds access.", "يستطيع المسؤولون مراجعة سجلات المراجعة لمؤسستهم ومن يحمل الوصول."],
  ["View your workspace permissions", "عرض صلاحيات مساحة العمل"],
  ["Talk to us", "تحدث إلينا"],
  ["Support", "الدعم"],
];

const A: ReadonlyArray<readonly [string, string]> = [];  // EMPTY_A

export function SecurityOverviewPage() {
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
<div><p className="eyebrow">{t(0)}</p><h1 className="hv" style={{maxWidth: '13ch'}}>{t(1)}</h1>
<p className="lead">{t(2)}</p></div>
<div><div className="plate plate--dark">
<div className="plate-h"><span className="lbl">{t(3)}</span><span className="chip chip--dark ">{t(4)}</span></div>
<div className="rec-body"><div className="parties" style={{marginTop: '0'}}><div className="party"><b>{t(5)}</b><span>{t(6)}</span></div><div className="party"><b>{t(7)}</b><span>{t(8)}</span></div><div className="party"><b>{t(9)}</b><span>{t(10)}</span></div><div className="party"><b>{t(11)}</b><span>{t(12)}</span></div></div></div>
<div className="rec-foot">{t(13)}</div></div></div>
</div></section>
<section className="sec rule"><div className="wrap">
<div className="sec-head"><div><h2 className="hv">{t(14)}</h2></div><p className="lead" style={{margin: '0'}}>{t(15)}</p></div>
<div className="ccard3"><div className="sc"><b>{t(16)}</b><p>{t(17)}</p><div className="bd"><span className="bl">{t(18)}</span><span className="tx">{t(19)}</span></div></div><div className="sc"><b>{t(20)}</b><p>{t(21)}</p><div className="bd"><span className="bl">{t(22)}</span><span className="tx">{t(23)}</span></div></div><div className="sc"><b>{t(24)}</b><p>{t(25)}</p><div className="bd"><span className="bl">{t(26)}</span><span className="tx">{t(27)}</span></div></div></div>
</div></section>
<section className="sec sec--dark"><div className="wrap">
<div className="sec-head"><div><h2 className="hv">{t(28)}</h2></div><p className="lead" style={{margin: '0'}}>{t(29)}</p></div>
<div className="tiers"><div className="tier"><span className="tn">{t(30)}</span><b>{t(31)}</b><p>{t(32)}</p></div><div className="tier"><span className="tn">{t(33)}</span><b>{t(34)}</b><p>{t(35)}</p></div><div className="tier"><span className="tn">{t(36)}</span><b>{t(37)}</b><p>{t(38)}</p></div></div>
<p className="cap" style={{color: 'var(--onDark2)', marginTop: '22px'}}>{t(39)}</p>
</div></section>
<section className="sec sec--surface rule"><div className="wrap">
<h2 className="hv">{t(40)}</h2><p className="lead">{t(41)}</p><div className="actions"><Link className="btn btn--ink" href="/sign-in">{t(42)}</Link><Link className="btn btn--ghost" href="/contact">{t(43)}</Link><Link className="btn btn--ghost" href="/support">{t(44)}</Link></div>
</div></section>

    
    </main>
  );
}
