'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/language-context';

const T: ReadonlyArray<readonly [string, string]> = [
  ["Organisation-authorised e-invoicing", "الفاتورة الإلكترونية بتخويل المؤسسة"],
  ["Bring the right authorisation into a controlled workflow.", "أدخل التخويل الصحيح في مسار خاضع للضبط."],
  ["A hotel buyer needs authorised invoice ingest. The issuer's e-seal belongs to the vendor that signs the invoice. A recorded intake request is not an active Egyptian Tax Authority connection.", "مشتري الفندق يحتاج إلى استلام فواتير مصرّح به، والختم الإلكتروني للمُصدر يخص المورّد الذي يوقّع الفاتورة. وسجل استلام الطلب ليس اتصالًا فعّالًا بهيئة الضرائب المصرية."],
  ["Egyptian Tax Authority", "هيئة الضرائب المصرية"],
  ["Tax e-invoice", "فاتورة ضريبية إلكترونية"],
  ["Invoice record", "سجل الفاتورة"],
  ["ETA UUID", "معرّف الفاتورة (UUID)"],
  ["3F7A2C18-9B4D-4E62-A1C5-7D08E93B6F42", "3F7A2C18-9B4D-4E62-A1C5-7D08E93B6F42"],
  ["Issuer", "المُصدر"],
  ["Nile Linen Trading", "نايل لينِن للتجارة"],
  ["Buyer", "المشتري"],
  ["Cairo Corniche Hotel", "فندق كورنيش القاهرة"],
  ["Invoice no.", "رقم الفاتورة"],
  ["INV-2026-0041", "INV-2026-0041"],
  ["Issued", "تاريخ الإصدار"],
  ["3 December 2026", "3 ديسمبر 2026"],
  ["Line", "البند"],
  ["Qty", "الكمية"],
  ["Amount", "المبلغ"],
  ["Bed linen, 300-thread", "بياضات أسرّة، 300 خيط"],
  ["120 sets", "120 طقمًا"],
  ["61,200.00", "61,200.00"],
  ["Bath towels, 500 gsm", "مناشف حمام، 500 غرام"],
  ["400 pcs", "400 قطعة"],
  ["18,400.00", "18,400.00"],
  ["Pillow protectors", "أغطية وسائد"],
  ["300 pcs", "300 قطعة"],
  ["4,720.00", "4,720.00"],
  ["Subtotal", "الإجمالي قبل الضريبة"],
  ["84,320.00", "84,320.00"],
  ["VAT 14%", "ضريبة القيمة المضافة 14%"],
  ["11,804.80", "11,804.80"],
  ["Total", "الإجمالي"],
  ["96,124.80 EGP", "96,124.80 ج.م"],
  ["e-seal", "ختم"],
  ["Issuer e-seal", "ختم المُصدر"],
  ["Held by the vendor that signs the invoice.", "يخص المورّد الذي يوقّع الفاتورة."],
  ["", ""],
  ["01", "01"],
  ["Activation is ", "التفعيل خاص "],
  ["organisation-specific", "بكل مؤسسة"],
  [".", "."],
  ["HotelsVendors supports an organisation-authorised connection to the Egyptian Tax Authority e-invoicing ecosystem. Activation needs the taxpayer credentials and the authorisation verified for that organisation.", "تدعم HotelsVendors اتصالًا مخوَّلًا من المؤسسة بمنظومة الفاتورة الإلكترونية لدى هيئة الضرائب المصرية، ويتطلب التفعيل التحقق من بيانات دافعي الضرائب والتخويل لتلك المؤسسة."],
  ["Controls · who holds them", "الضوابط · من يحملها"],
  ["Per organisation", "لكل مؤسسة"],
  ["Control", "الضابط"],
  ["Held by", "من يحمله"],
  ["What activation needs", "ما يلزم للتفعيل"],
  ["Taxpayer credentials", "بيانات دافعي الضرائب"],
  ["The organisation", "المؤسسة"],
  ["Verified for that organisation", "التحقق منها لتلك المؤسسة"],
  ["Issuer e-seal", "ختم المُصدر"],
  ["The vendor signing the invoice", "المورّد الذي يوقّع الفاتورة"],
  ["Not required on the buyer side", "لا يلزم في جانب المشتري"],
  ["Invoice ingest", "استلام الفواتير"],
  ["The hotel buyer", "الفندق المشتري"],
  ["Authorisation", "تخويل"],
  ["ETA activation", "تفعيل المنظومة"],
  ["The organisation", "المؤسسة"],
  ["Verified before it is described as live", "التحقق قبل وصفه كاتصال فعّال"],
  ["Factoring facility", "تسهيل التخصيم"],
  ["The licensed provider", "مزوّد التخصيم المرخّص"],
  ["Approved terms, active conditions", "شروط معتمدة وسارية"],
  ["The reference below is not an endorsement, a licence or a guarantee.", "المرجع أدناه ليس تأييدًا ولا ترخيصًا ولا ضمانًا."],
  ["Egyptian Tax Authority e-invoicing", "الفاتورة الإلكترونية لدى هيئة الضرائب المصرية"],
  ["Organisation-specific", "خاص بكل مؤسسة"],
  ["The connection runs on the organisation's authorisation. Activation requires the taxpayer credentials and the authorisation to be verified for that organisation, and the issuer's e-seal stays with the party that signs the vendor invoice.", "الاتصال يعمل بتخويل المؤسسة، ويتطلب التفعيل التحقق من بيانات دافعي الضرائب والتخويل لكل مؤسسة على حدة، ويبقى الختم الإلكتروني للمُصدر مع من يوقّع فاتورة المورّد."],
  ["Provider-controlled factoring facilities", "تسهيلات التخصيم التي يديرها المزوّد"],
  ["Provider-controlled", "يديرها المزوّد"],
  ["When a licensed factoring provider has approved a facility and its agreed conditions are active, HotelsVendors can display the provider-recorded facility availability, transaction eligibility and payment-protection status. Underwriting, credit decisions, disbursement and payment obligations remain with that provider.", "عندما يعتمد مزوّد تخصيم مرخّص تسهيلًا وتصبح شروطه المتفق عليها سارية، يمكن لـ HotelsVendors عرض التسهيل المتاح وأهلية المعاملة وحالة حماية الدفع كما سجلها المزوّد. أما الاكتتاب وقرارات الائتمان والصرف والالتزامات بالدفع فتبقى على ذلك المزوّد."],
  ["This reference does not constitute ETA endorsement, confirmation of registration for every organisation, FRA licensing, a credit offer, or a HotelsVendors payment guarantee.", "هذا المرجع ليس تأييدًا من هيئة الضرائب المصرية، ولا تأكيدًا لتسجيل كل مؤسسة، ولا ترخيصًا من الهيئة العامة للرقابة المالية، ولا عرض ائتمان، ولا ضمان دفع من HotelsVendors."],
  ["02", "02"],
  ["Four", "أربع"],
  [" steps, from intake to authorised sourcing.", " خطوات، من الاستلام إلى التوريد المخوَّل."],
  ["Each step has a state, and the record shows which one it is in.", "لكل خطوة حالة، والسجل يبين في أيها هي."],
  ["01", "01"],
  ["Authorise the organisation", "تخويل المؤسسة"],
  ["Credentials and authorisation verified for that organisation", "التحقق من بيانات دافعي الضرائب والتخويل لتلك المؤسسة"],
  ["02", "02"],
  ["Verify the source", "التحقق من المصدر"],
  ["Only an authorised, verified source is accepted for analysis", "لا يُقبل للتحليل إلا مصدر مخوَّل ومتحقق منه"],
  ["03", "03"],
  ["Review the commercial evidence", "مراجعة الدليل التجاري"],
  ["Invoice evidence, terms and delivery, reviewed by authorised teams", "الفواتير والشروط والتسليم يراجعها فريق مخوَّل"],
  ["04", "04"],
  ["Use controlled workflows", "استخدام مسارات خاضعة للضبط"],
  ["Sourcing, approvals and receiving, with no automatic award or payment", "التوريد والاعتمادات والاستلام، دون ترسية أو دفع تلقائي"],
  ["Organisation-scoped, and never described as a live connection until it is verified.", "داخل نطاق المؤسسة، ولا يُوصف كاتصال فعّال قبل التحقق منه."],
  ["03", "03"],
  ["What you get, once it is ", "ما تحصل عليه بعد "],
  ["verified", "التحقق"],
  [".", "."],
  ["Three states, in order, and the record shows which one applies.", "ثلاث حالات بالترتيب، والسجل يبين أيها ينطبق."],
  ["Organisation evidence record", "سجل أدلة المؤسسة"],
  ["Recorded", "مسجل"],
  ["The organisation, the authorisation and the source stay visible before any analysis begins.", "المؤسسة والتخويل والمصدر يبقون مرئيين قبل أن يبدأ أي تحليل."],
  ["Reviewable analysis", "تحليل قابل للمراجعة"],
  ["Reviewable", "قابل للمراجعة"],
  ["Verified commercial evidence is used in a workflow someone can review, not an opaque automatic decision.", "الدليل التجاري المتحقق منه يُستخدم في مسار يمكن مراجعته، لا في قرار تلقائي غير شفاف."],
  ["Controlled sourcing", "توريد خاضع للضبط"],
  ["Authorised", "مخوَّل"],
  ["Validated evidence feeds authorised RFQs, approvals and receiving records, with an audit trail.", "الدليل المتحقق منه يغذي طلبات عروض واعتمادات وسجلات استلام مخوَّلة، بأثر مراجعة."],
  ["Privacy: your data never leaves your organisation. Your organisation controls whether an authorised source is submitted for review.", "الخصوصية: بياناتك لا تخرج من مؤسستك، ومؤسستك تقرر ما إذا كان مصدر مخوَّل يُقدَّم للمراجعة."],
  ["04", "04"],
  ["Connect with your organisation's ", "اتصل ب"],
  ["authorisation", "تخويل"],
  [".", " مؤسستك."],
  ["Your organisation decides whether an authorised source is submitted for review. Until activation is verified, we do not describe it as a live connection.", "مؤسستك تقرر تقديم المصدر المخوَّل للمراجعة، وإلى أن يُتحقق من التفعيل لا نصفه كاتصال فعّال."],
  ["Open organisation controls", "فتح ضوابط المؤسسة"],
  ["Talk to us", "تحدث إلينا"],
  ["All solutions", "كل الحلول"],
];

const A: ReadonlyArray<readonly [string, string]> = [];  // EMPTY_A

export function EtaConnectPage() {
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
<div>
<div className="ivs">
<div className="ivs-top"><div><span className="ivs-k">{t(3)}</span><b>{t(4)}</b></div></div>
<div className="ivs-uuid"><span className="ivs-k">{t(6)}</span><span className="uuidv" dir="ltr">{t(7)}</span></div>
<div className="ivs-grid"><div><span className="ivs-k">{t(8)}</span><b>{t(9)}</b></div><div><span className="ivs-k">{t(10)}</span><b>{t(11)}</b></div><div><span className="ivs-k">{t(12)}</span><b>{t(13)}</b></div><div><span className="ivs-k">{t(14)}</span><b>{t(15)}</b></div></div>
<table className="ivs-items"><thead><tr><th>{t(16)}</th><th>{t(17)}</th><th>{t(18)}</th></tr></thead><tbody><tr><td>{t(19)}</td><td className="q">{t(20)}</td><td className="a">{t(21)}</td></tr><tr><td>{t(22)}</td><td className="q">{t(23)}</td><td className="a">{t(24)}</td></tr><tr><td>{t(25)}</td><td className="q">{t(26)}</td><td className="a">{t(27)}</td></tr></tbody></table>
<div className="ivs-tots"><div className="ivs-t"><span>{t(28)}</span><b>{t(29)}</b></div><div className="ivs-t"><span>{t(30)}</span><b>{t(31)}</b></div><div className="ivs-t ivs-t--sum"><span>{t(32)}</span><b>{t(33)}</b></div></div>
<div className="ivs-seal"><span className="seal">{t(34)}</span><div><span className="ivs-k">{t(35)}</span><p>{t(36)}</p></div></div>

</div></div>
</div></section>
<section className="sec rule"><div className="wrap">
<div className="split split--top split--text">
<div><div className="smark">{t(38)}</div><h2 className="hv">{t(39)}<span className="g">{t(40)}</span>{t(41)}</h2><p className="lead">{t(42)}</p></div>
<div className="plate">
<div className="plate-h"><span className="lbl">{t(43)}</span><span className="chip  ">{t(44)}</span></div>
<div className="rec-body"><table className="ctable"><thead><tr><th>{t(45)}</th><th>{t(46)}</th><th>{t(47)}</th></tr></thead><tbody><tr><td>{t(48)}</td><td>{t(49)}</td><td>{t(50)}</td></tr><tr><td>{t(51)}</td><td>{t(52)}</td><td>{t(53)}</td></tr><tr><td>{t(54)}</td><td>{t(55)}</td><td>{t(56)}</td></tr><tr><td>{t(57)}</td><td>{t(58)}</td><td>{t(59)}</td></tr><tr><td>{t(60)}</td><td>{t(61)}</td><td>{t(62)}</td></tr></tbody></table></div>
<div className="rec-foot">{t(63)}</div>
</div>
</div>
<div className="grid2" style={{marginTop: '18px'}}><div className="regcard"><div className="rh"><b>{t(64)}</b><span className="chip">{t(65)}</span></div><p>{t(66)}</p></div><div className="regcard"><div className="rh"><b>{t(67)}</b><span className="chip">{t(68)}</span></div><p>{t(69)}</p></div></div>
<p className="legal">{t(70)}</p>
</div></section>
<section className="sec sec--dark"><div className="wrap split split--top">
<div><div className="smark">{t(71)}</div><h2 className="hv"><span className="g">{t(72)}</span>{t(73)}</h2><p className="lead">{t(74)}</p></div>
<div className="plate plate--dark">
<div className="chain chain--tight"><div className="cn"><span className="dot">{t(75)}</span><div><b>{t(76)}</b><em>{t(77)}</em></div></div><div className="cn"><span className="dot">{t(78)}</span><div><b>{t(79)}</b><em>{t(80)}</em></div></div><div className="cn"><span className="dot">{t(81)}</span><div><b>{t(82)}</b><em>{t(83)}</em></div></div><div className="cn"><span className="dot">{t(84)}</span><div><b>{t(85)}</b><em>{t(86)}</em></div></div></div>
<div className="rec-foot">{t(87)}</div>
</div>
</div></section>
<section className="sec sec--tint rule"><div className="wrap">
<div className="shead"><div className="smark">{t(88)}</div><h2 className="hv">{t(89)}<span className="g">{t(90)}</span>{t(91)}</h2><p className="lead">{t(92)}</p></div>
<div className="rolegrid rolegrid--3"><div className="rc"><div className="rh"><b>{t(93)}</b><span className="chip chip">{t(94)}</span></div><p className="sub">{t(95)}</p></div><div className="rc"><div className="rh"><b>{t(96)}</b><span className="chip chip--gold">{t(97)}</span></div><p className="sub">{t(98)}</p></div><div className="rc"><div className="rh"><b>{t(99)}</b><span className="chip chip--ok">{t(100)}</span></div><p className="sub">{t(101)}</p></div></div>
<p className="notice">{t(102)}</p>
</div></section>
<section className="sec sec--dark"><div className="wrap split split--top split--close">
<div><div className="smark">{t(103)}</div><h2 className="hv">{t(104)}<span className="g">{t(105)}</span>{t(106)}</h2><p className="lead">{t(107)}</p></div>
<div className="actions actions--stack"><Link className="btn btn--primary" href="/register">{t(108)}</Link><Link className="btn btn--secondary" href="/contact">{t(109)}</Link><Link className="btn btn--secondary" href="/solutions">{t(110)}</Link></div>
</div></section>

    
    </main>
  );
}
