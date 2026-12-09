'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/language-context';

const T: ReadonlyArray<readonly [string, string]> = [
  ["Join · Hotels", "الانضمام · الفنادق"],
  ["Turn a hotel need into one controlled commercial record.", "حوّل احتياج الفندق إلى سجل تجاري واحد مُحكم."],
  ["Create requirements, route approval and keep delivery evidence with the purchase record.", "أنشئ المتطلبات، ووجّه الاعتماد، واحفظ دليل التسليم مع سجل الشراء."],
  ["01", "01"],
  ["The ", "السؤال "],
  ["first", "الأول"],
  [" question is who you are.", ": من ينضم؟"],
  ["Joining is a short guided setup, not a form to fill in. The first question asks whether you are joining as a hotel or as a supplier, and the guide changes from there.", "الانضمام إعداد موجّه قصير، لا نموذج يُملأ. السؤال الأول يسأل هل تنضم كفندق أم كمورّد، ويتغيّر الدليل من هناك."],
  ["One question at a time", "سؤال واحد في كل خطوة"],
  ["The guide asks what it needs for your side of the market, and nothing else.", "الدليل يسأل ما يلزم لجانبك من السوق، ولا شيء غيره."],
  ["Hotel or supplier first", "الفندق أو المورّد أولًا"],
  ["The answer decides which guide you get, so a hotel never fills in supplier fields.", "الإجابة تحدّد الدليل الذي تحصل عليه، فلا يملأ الفندق حقول المورّد."],
  ["The workspace follows the answer", "المساحة تتبع الإجابة"],
  ["A hotel workspace for hotels, a vendor workspace for suppliers.", "مساحة فندق للفنادق، ومساحة مورّد للموردين."],
  ["Guided setup · step 1", "الإعداد الموجّه · الخطوة 1"],
  ["A hotel, hotel group or procurement team", "فندق أو مجموعة فنادق أو فريق مشتريات"],
  ["Selected", "محدَّد"],
  ["A supplier or vendor", "مورّد أو بائع"],
  ["The guide changes after this answer.", "يتغيّر الدليل بعد هذه الإجابة."],
  ["On day one · hotel workspace", "في اليوم الأول · مساحة الفندق"],
  ["Requirements", "المتطلبات"],
  ["Written with quantity, specification and delivery date", "مكتوبة بالكمية والمواصفات وموعد التسليم"],
  ["Approvals", "الاعتمادات"],
  ["Routed to the person named on the record", "تُوجَّه إلى الشخص المذكور في السجل"],
  ["Delivery evidence", "دليل التسليم"],
  ["Kept with the purchase record", "يُحفظ مع سجل الشراء"],
  ["02", "02"],
  ["Nothing", "لا يُشترى ولا يُباع شيء يوم الانضمام."],
  [" is bought or sold on the day you join.", ""],
  ["Purchasing stays closed until a credit line is in place on the account. Until then the workspace records requirements and approvals, and no order can be placed.", "يبقى الشراء مغلقًا حتى يكون خط ائتمان قائمًا على الحساب. وحتى ذلك الحين تسجّل المساحة المتطلبات والاعتمادات، ولا يمكن إصدار أمر شراء."],
  ["Account readiness · one record", "جاهزية الحساب · سجل واحد"],
  ["0 of 4 reached", "0 من 4 مكتملة"],
  ["Workspace", "المساحة"],
  ["Profile verified", "الملف موثَّق"],
  ["Credit line in place", "خط الائتمان قائم"],
  ["Purchasing open", "الشراء مفتوح"],
  ["The first two steps happen at sign-up. The credit line is arranged through the network's funders, and purchasing opens when it is in place.", "الخطوتان الأولى والثانية تحدثان عند التسجيل. وخط الائتمان يُرتَّب عبر ممولي الشبكة، ويفتح الشراء عندما يكون قائمًا."],
  ["State the record has reached", "حالة بلغها السجل"],
  ["State not reached yet", "حالة لم تُبلَغ بعد"],
  ["Where the record is now", "موضع السجل الآن"],
  ["03", "03"],
  ["What registration does ", "ما "],
  ["not", "لا"],
  [" do.", " يفعله التسجيل."],
  ["Registration creates a hotel workspace. It does not alter an existing account's role or give access to another organisation's records.", "التسجيل ينشئ مساحة فندق. وهو لا يغيّر دور حساب قائم ولا يمنح وصولًا إلى سجلات مؤسسة أخرى."],
  ["Hotel teams own their purchasing authority", "فريق الفندق يملك صلاحية الشراء"],
  ["The authority stays inside your organisation.", "الصلاحية تبقى داخل مؤسستك."],
  ["No access to another organisation's records", "لا وصول إلى سجلات مؤسسة أخرى"],
  ["Each organisation keeps its own records.", "لكل مؤسسة سجلاتها."],
  ["No role change on sign-up", "لا تغيير للدور عند التسجيل"],
  ["Registering never edits an existing account.", "التسجيل لا يعدّل حسابًا قائمًا."],
  ["04", "04"],
  ["Create the ", "أنشئ مساحة "],
  ["hotel", "الفندق"],
  [" workspace.", "."],
  ["For hotel groups, properties and authorised procurement teams.", "لمجموعات الفنادق والفنادق وفرق المشتريات المعتمدة."],
  ["Create a hotel workspace", "إنشاء مساحة فندق"],
  ["Joining as a supplier instead", "الانضمام كمورّد بدلًا من ذلك"],
  ["Access boundaries", "حدود الوصول"],
];

const A: ReadonlyArray<readonly [string, string]> = [
  ["A hotel guest supplies counter with stacked linen and amenities", "منضدة مستلزمات الضيافة في فندق: مفروشات مطوية ومستلزمات"],
];

export function HotelsJoinPage() {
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
<div className="hero-media"><img src="/category-guest-supplies.webp" srcSet="/category-guest-supplies-960.webp 960w, /category-guest-supplies.webp 1920w" sizes="100vw" alt={a(0)} width="1448" height="1086" decoding="async" /></div>
<div className="hero-band"><div className="wrap">
<p className="eyebrow">{t(0)}</p><h1 className="hv">{t(1)}</h1><p className="lead">{t(2)}</p>
</div></div>
</section>
<section className="sec rule"><div className="wrap split split--top split--text">
<div><div className="smark">{t(3)}</div><h2 className="hv">{t(4)}<span className="g">{t(5)}</span>{t(6)}</h2><p className="lead">{t(7)}</p><div className="points"><div><b>{t(8)}</b><span>{t(9)}</span></div><div><b>{t(10)}</b><span>{t(11)}</span></div><div><b>{t(12)}</b><span>{t(13)}</span></div></div></div>
<div className="stack2">
<div className="plate"><div className="plate-h"><span className="lbl">{t(14)}</span></div>
<div><div className="gopt gopt--on"><b>{t(15)}</b><span className="tag">{t(16)}</span></div><div className="gopt"><b>{t(17)}</b><span className="tag"></span></div></div>
<div className="rec-foot">{t(18)}</div></div>
<div className="plate"><div className="plate-h"><span className="lbl">{t(19)}</span></div>
<div className="rec-body"><div className="parties" style={{marginTop: '0'}}><div className="party"><b>{t(20)}</b><span>{t(21)}</span></div><div className="party"><b>{t(22)}</b><span>{t(23)}</span></div><div className="party"><b>{t(24)}</b><span>{t(25)}</span></div></div></div></div>
</div>
</div></section>
<section className="sec sec--dark"><div className="wrap">
<div className="shead"><div className="smark">{t(26)}</div><h2 className="hv"><span className="g">{t(27)}</span>{t(28)}</h2><p className="lead">{t(29)}</p></div>
<div className="prog">
<div className="prog-h"><span className="lbl">{t(30)}</span><span className="chip chip--dark ">{t(31)}</span></div>
<div className="states"><div className="st now"><span className="dot"></span><span className="t">{t(32)}</span><span className="line"></span></div><div className="st"><span className="dot"></span><span className="t">{t(33)}</span><span className="line"></span></div><div className="st"><span className="dot"></span><span className="t">{t(34)}</span><span className="line"></span></div><div className="st"><span className="dot"></span><span className="t">{t(35)}</span></div></div>
</div>
<div className="prog-foot">
<p className="sources">{t(36)}</p>
<ul className="legend">
<li><i className="lg lg--done"></i>{t(37)}</li>
<li><i className="lg"></i>{t(38)}</li>
<li><i className="lg lg--now"></i>{t(39)}</li>
</ul>
</div>
</div></section>
<section className="sec sec--surface rule"><div className="wrap split split--top">
<div><div className="smark">{t(40)}</div><h2 className="hv">{t(41)}<span className="g">{t(42)}</span>{t(43)}</h2><p className="lead">{t(44)}</p></div>
<div className="points"><div><b>{t(45)}</b><span>{t(46)}</span></div><div><b>{t(47)}</b><span>{t(48)}</span></div><div><b>{t(49)}</b><span>{t(50)}</span></div></div>
</div></section>
<section className="sec sec--dark"><div className="wrap split split--top split--close">
<div><div className="smark">{t(51)}</div><h2 className="hv">{t(52)}<span className="g">{t(53)}</span>{t(54)}</h2><p className="lead">{t(55)}</p></div>
<div className="actions actions--stack"><Link className="btn btn--primary" href="/hotels/signup">{t(56)}</Link><Link className="btn btn--secondary" href="/suppliers/join">{t(57)}</Link><Link className="btn btn--secondary" href="/security-overview">{t(58)}</Link></div>
</div></section>

    
    </main>
  );
}
