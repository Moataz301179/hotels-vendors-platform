'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/language-context';

const T: ReadonlyArray<readonly [string, string]> = [
  ["Solutions · Funders", "الحلول · الممولون"],
  ["Independent institutions. Consented evidence.", "مؤسسات مستقلة. أدلة بموافقة."],
  ["HotelsVendors surfaces the procurement record a hotel has already authorized, so an external funder can underwrite with context instead of a platform that pretends to be a bank.", "تعرض HotelsVendors سجل الشراء الذي فوّضه الفندق بالفعل، ليقيّم الممول الخارجي المخاطر بسياق حقيقي، لا بمنصة تدّعي أنها مصرف."],
  ["01", "01"],
  ["A referral opens only when the evidence is complete.", "الإحالة تُفتح فقط عندما يكتمل الدليل."],
  ["Four conditions, in order: delivery, a recorded payment guarantee, an accepted goods receipt and an ETA-accepted signed invoice. Until all four hold, there is nothing to underwrite.", "أربعة شروط بالترتيب: التسليم، وضمان سداد مسجل، واستلام بضاعة مقبول، وفاتورة موقعة مقبولة من مصلحة الضرائب. وقبل تحققها جميعًا لا يوجد ما يُقيَّم."],
  ["Hard-gated referrals", "إحالات مشروطة بالكامل"],
  ["Available now", "متاح الآن"],
  ["A supplier can open a referral only after all four conditions are on the record.", "لا يفتح المورّد إحالة إلا بعد تحقق الشروط الأربعة على السجل."],
  ["Funder workspace for status", "مساحة الممول للحالة"],
  ["Available now", "متاح الآن"],
  ["Assigned organisations review the packet and record their own outcome.", "المؤسسات المسندة تراجع الملف وتسجل نتيجتها."],
  ["Consented evidence only", "أدلة بموافقة فقط"],
  ["Available now", "متاح الآن"],
  ["Data sharing needs a verified connection and an explicit organization grant.", "مشاركة البيانات تحتاج اتصالًا موثقًا وتفويضًا صريحًا من المؤسسة."],
  ["A clear decision boundary", "حد قرار واضح"],
  ["Available now", "متاح الآن"],
  ["HotelsVendors is not a lender. It does not underwrite, price credit, hold hotel funds, or disburse supplier payouts. External funders own those decisions and contracts. The funder decides.", "HotelsVendors ليست جهة إقراض. لا تقيّم الائتمان ولا تسعّره ولا تحتفظ بأموال الفنادق ولا تصرف مستحقات الموردين. القرارات والعقود للممولين الخارجيين. الممول هو من يقرر."],
  ["Referral gate · demo", "بوابة الإحالة · تجريبي"],
  ["Demo data", "بيانات تجريبية"],
  ["Delivery", "التسليم"],
  ["Recorded", "مسجل"],
  ["Payment guarantee", "ضمان السداد"],
  ["Recorded", "مسجل"],
  ["Goods receipt", "استلام البضاعة"],
  ["Accepted", "مقبول"],
  ["ETA invoice", "الفاتورة الإلكترونية"],
  ["Accepted", "مقبولة"],
  ["The network records that no money moved. No money moves inside HotelsVendors.", "السجل يثبت أن المال لم يتحرك. لا أموال تنتقل داخل HotelsVendors."],
  ["Funder outcome · recorded on the packet", "نتيجة الممول · تسجل على الملف"],
  ["Demo data", "بيانات تجريبية"],
  ["Outcome", "النتيجة"],
  ["Recorded by", "يسجلها"],
  ["Under review", "قيد المراجعة"],
  ["Funder", "الممول"],
  ["Approved", "مقبول"],
  ["Funder", "الممول"],
  ["Disbursed", "مصروف"],
  ["Funder, external reference", "الممول، بمرجع خارجي"],
  ["Settled", "مسدد"],
  ["Funder", "الممول"],
  ["Defaulted", "متعثر"],
  ["Funder", "الممول"],
  ["Status returns to the record. The decision never leaves the funder.", "الحالة تعود إلى السجل. القرار لا يخرج من الممول."],
  ["02", "02"],
  ["The packet is the underwriting file.", "الملف هو ملف تقييم المخاطر."],
  ["Delivery, guarantee, receipt and invoice sit in sequence, with the organization grant that allowed the referral. Nothing is assembled from a phone call.", "التسليم والضمان والاستلام والفاتورة بالترتيب، مع تفويض المؤسسة الذي أتاح الإحالة. لا شيء يُجمع من مكالمة هاتفية."],
  ["Order progress · one record", "تقدم الأمر · سجل واحد"],
  ["4 of 6 reached", "4 من 6 مكتملة"],
  ["Delivery", "التسليم"],
  ["Guarantee", "الضمان"],
  ["Receipt", "الاستلام"],
  ["ETA invoice", "الفاتورة الإلكترونية"],
  ["Referral", "الإحالة"],
  ["Outcome", "النتيجة"],
  ["The invoice in the packet is the ETA-accepted e-invoice: compulsory for every VAT-registered business in Egypt since 1 April 2023, and paper invoices stopped being valid on 1 July 2023. Source: Egyptian Tax Authority e-invoicing resolutions.", "الفاتورة في الملف هي الفاتورة الإلكترونية المقبولة من مصلحة الضرائب: إلزامية لكل منشأة مسجلة في ضريبة القيمة المضافة في مصر منذ 1 أبريل 2023، ولم تعد الفاتورة الورقية سارية منذ 1 يوليو 2023. المصدر: قرارات مصلحة الضرائب المصرية بشأن الفاتورة الإلكترونية."],
  ["State the record has reached", "حالة بلغها السجل"],
  ["State not reached yet", "حالة لم تُبلغ بعد"],
  ["Where the record is now", "موضع السجل الآن"],
  ["03", "03"],
  ["Who finances, and what is not live.", "من يمول، وما ليس قائمًا بعد."],
  ["Partner paths are described, not claimed.", "مسارات الشركاء موصوفة، لا مُدّعاة."],
  ["No institutional connection is registered in production today. A partner name on a page is not evidence that a live API session exists.", "لا يوجد اتصال مؤسسي مسجل في بيئة التشغيل اليوم. واسم شريك على صفحة ليس دليلًا على وجود جلسة واجهة برمجية فعلية."],
  ["A licensed factoring path", "مسار تخصيم مرخص"],
  ["Adapter scaffolding exists. Live credentials and production routes are not provisioned in this release.", "هياكل الربط موجودة. بيانات الاعتماد الفعلية والمسارات الإنتاجية غير مهيأة في هذا الإصدار."],
  ["Institutional funders", "مؤسسات ومصارف"],
  ["The gateway supports registered adapters and consented snapshots. No connection is registered today.", "البوابة تدعم محولات مسجلة ولقطات بموافقة. ولا اتصال مسجل اليوم."],
  ["Regulatory honesty", "صراحة تنظيمية"],
  ["Factoring, lending and payment processing stay with licensed external parties.", "التخصيم والإقراض ومعالجة المدفوعات تبقى لدى أطراف خارجية مرخصة."],
  ["04", "04"],
  ["Engage as an independent finance partner.", "انضم كشريك تمويل مستقل."],
  ["Funder organisations are onboarded through partner review, and work from consented packets, never from invented eligibility.", "المؤسسات الممولة تُقبل عبر مراجعة شراكة، وتعمل من ملفات بموافقة، لا من أهلية مُختلقة."],
  ["Partner enquiry", "استفسار شراكة"],
  ["Investors overview", "نظرة للمستثمرين"],
  ["All solutions", "كل الحلول"],
];

const A: ReadonlyArray<readonly [string, string]> = [
  ["Hotel buildings along a marina at sunset, seen across the water", "مبانٍ فندقية على المارينا عند الغروب، تُرى من عبر الماء"],
];

export function FundersPage() {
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
<div className="hero-media"><img src="/src-albatros-marina.webp" srcSet="/src-albatros-marina-960.webp 960w, /src-albatros-marina.webp 1920w" sizes="100vw" alt={a(0)} width="1920" height="1280" decoding="async" /></div>
<div className="hero-band"><div className="wrap">
<p className="eyebrow">{t(0)}</p><h1 className="hv">{t(1)}</h1><p className="lead">{t(2)}</p>
</div></div>
</section>
<section className="sec rule"><div className="wrap split split--top split--text">
<div><div className="smark">{t(3)}</div><h2 className="hv">{t(4)}</h2><p className="lead">{t(5)}</p><div className="points"><div><div className="pth"><b>{t(6)}</b><span className="chip chip--ok ">{t(7)}</span></div><span>{t(8)}</span></div><div><div className="pth"><b>{t(9)}</b><span className="chip chip--ok ">{t(10)}</span></div><span>{t(11)}</span></div><div><div className="pth"><b>{t(12)}</b><span className="chip chip--ok ">{t(13)}</span></div><span>{t(14)}</span></div><div><div className="pth"><b>{t(15)}</b><span className="chip chip--ok ">{t(16)}</span></div><span>{t(17)}</span></div></div></div>
<div className="stack2">
<div className="plate"><div className="plate-h"><span className="lbl">{t(18)}</span><span className="chip  ">{t(19)}</span></div>
<div className="rec-body"><div className="parties" style={{marginTop: '0'}}><div className="party"><b>{t(20)}</b><span>{t(21)}</span></div><div className="party"><b>{t(22)}</b><span>{t(23)}</span></div><div className="party"><b>{t(24)}</b><span>{t(25)}</span></div><div className="party"><b>{t(26)}</b><span>{t(27)}</span></div></div></div>
<div className="rec-foot">{t(28)}</div></div>
<div className="plate"><div className="plate-h"><span className="lbl">{t(29)}</span><span className="chip  ">{t(30)}</span></div>
<div className="rows"><table className="qtable"><thead><tr><th>{t(31)}</th><th>{t(32)}</th></tr></thead><tbody><tr><td>{t(33)}</td><td>{t(34)}</td></tr><tr><td>{t(35)}</td><td>{t(36)}</td></tr><tr><td>{t(37)}</td><td>{t(38)}</td></tr><tr><td>{t(39)}</td><td>{t(40)}</td></tr><tr><td>{t(41)}</td><td>{t(42)}</td></tr></tbody></table></div>
<div className="rec-foot">{t(43)}</div></div>
</div>
</div></section>
<section className="sec sec--dark"><div className="wrap">
<div className="shead"><div className="smark">{t(44)}</div><h2 className="hv">{t(45)}</h2><p className="lead">{t(46)}</p></div>
<div className="prog">
<div className="prog-h"><span className="lbl">{t(47)}</span><span className="chip chip--dark ">{t(48)}</span></div>
<div className="states"><div className="st done"><span className="dot"></span><span className="t">{t(49)}</span><span className="line"></span></div><div className="st done"><span className="dot"></span><span className="t">{t(50)}</span><span className="line"></span></div><div className="st done"><span className="dot"></span><span className="t">{t(51)}</span><span className="line"></span></div><div className="st done"><span className="dot"></span><span className="t">{t(52)}</span><span className="line"></span></div><div className="st now"><span className="dot"></span><span className="t">{t(53)}</span><span className="line"></span></div><div className="st"><span className="dot"></span><span className="t">{t(54)}</span></div></div>
</div>
<div className="prog-foot">
<p className="sources">{t(55)}</p>
<ul className="legend">
<li><i className="lg lg--done"></i>{t(56)}</li>
<li><i className="lg"></i>{t(57)}</li>
<li><i className="lg lg--now"></i>{t(58)}</li>
</ul>
</div>
</div></section>
<section className="sec sec--surface rule"><div className="wrap split split--top">
<div><div className="smark">{t(59)}</div><h2 className="hv">{t(60)}</h2><p className="lead">{t(61)}</p>
<div className="notice">{t(62)}</div></div>
<div className="points"><div><b>{t(63)}</b><span>{t(64)}</span></div><div><b>{t(65)}</b><span>{t(66)}</span></div><div><b>{t(67)}</b><span>{t(68)}</span></div></div>
</div></section>
<section className="sec sec--dark"><div className="wrap split split--top split--close">
<div><div className="smark">{t(69)}</div><h2 className="hv">{t(70)}</h2><p className="lead">{t(71)}</p></div>
<div className="actions actions--stack"><Link className="btn btn--primary" href="/contact">{t(72)}</Link><Link className="btn btn--secondary" href="/investors">{t(73)}</Link><Link className="btn btn--secondary" href="/solutions">{t(74)}</Link></div>
</div></section>

    
    </main>
  );
}
