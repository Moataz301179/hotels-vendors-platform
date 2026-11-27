import { publicPageMetadata } from '@/lib/seo';
import { RolePage, type RoleLoc } from '@/components/marketing/role-page';

export const metadata = publicPageMetadata(
  'Independent Funding Partners for Hospitality Procurement',
  'HotelsVendors refers consented operational evidence to independent funders. Underwriting, terms, and disbursement stay with the funder. HotelsVendors is not a lender.',
  '/solutions/funders',
);

const en: RoleLoc = {
  eyebrow: 'Finance', title: 'Independent institutions. Consented evidence.',
  lead: 'HotelsVendors surfaces the procurement record a hotel has already authorized, so an external funder can underwrite with context, not with a platform that pretends to be a bank. Financing decisions, terms, and disbursement stay with the funder.',
  primary: { label: 'Open funder portal', href: '/funders/portal' }, secondary: { label: 'Partner enquiry', href: '/contact' },
  sections: [
    { kicker: 'Built today', heading: 'Referral, not lending.',
      intro: 'These workflows are implemented in the funding workspace and APIs. They record evidence and partner status. They do not move money inside HotelsVendors.',
      rows: [
        { title: 'Hard-gated funding referrals', body: 'A supplier can open a referral only after delivery, a recorded payment guarantee, an accepted goods receipt, and an ETA-accepted signed invoice. HotelsVendors still records that no money moved. HotelsVendors still records moneyMoved as false.', tag: 'Available now' },
        { title: 'Funder workspace for status', body: 'Assigned funder organizations review the referral packet and record independent outcomes (under review, approved, rejected, disbursed, settled, or defaulted) with an external provider reference when money moves outside the platform.', tag: 'Available now' },
        { title: 'Consented evidence only', body: 'Institutional data-sharing feeds require a verified connection and an explicit organization grant. Choosing the funder portal does not enable a live bank or factoring API by itself.', tag: 'Available now' },
        { title: 'Clear decision boundary', body: 'HotelsVendors is not a lender. It does not underwrite, price credit, hold hotel funds, or disburse supplier payouts. External funders own those decisions and contracts.', tag: 'Available now' },
      ] },
    { kicker: 'Not live yet', heading: 'Who finances, and what is not live.', alt: true,
      intro: 'Partner names describe intended integration paths. A name on this page is not a claim that a production API session is active.',
      rows: [
        { title: 'Licensed Factoring Partner', body: 'Marketing referral CTAs and adapter scaffolding exist for a licensed FRA-regulated factoring partner. Live API keys, webhooks, and production routes are not provisioned in this release. The partner remains an independent FRA-facing finance partner when credentials and contracts are complete.', tag: 'Referral partner path' },
        { title: 'Institutional funders and banks', body: 'The funder gateway architecture supports registered adapters and consented snapshots. No institutional connections are registered in production today. The availability probe returns an empty connected set.', tag: 'Gateway designed' },
      ] },
  ],
  note: { heading: 'Regulatory honesty', body: 'HotelsVendors operates as a hospitality procurement and digital-marketing network. Factoring, lending, and payment processing remain with licensed external parties. FRA licence verification and signed factoring-provider contracts are owner-controlled release gates, not assumed by this page.', links: [{ label: 'Understand access boundaries', href: '/security-overview' }, { label: 'Investors overview', href: '/investors' }] },
  close: { heading: 'Engage as an independent finance partner.', body: 'Funder organizations are onboarded through controlled partner review. Once connected, they work from consented packets, never from fabricated eligibility or invented credit balances.', cta: { label: 'Request partner review', href: '/contact' } },
};
const ar: RoleLoc = {
  eyebrow: 'التمويل', title: 'جهات مستقلة. أدلة بموافقة.',
  lead: 'تعرض هوتيلز فيندورز السجل الشرائي الذي أذن به الفندق بالفعل، ليتمكن ممول خارجي من التقييم وهو على اطلاع بالسياق، لا عبر منصة تدّعي أنها بنك. قرارات التمويل وشروطه وصرفه تبقى لدى الممول.',
  primary: { label: 'فتح بوابة الممولين', href: '/funders/portal' }, secondary: { label: 'استفسار الشراكة', href: '/contact' },
  sections: [
    { kicker: 'مبني اليوم', heading: 'إحالة، لا إقراض.',
      intro: 'هذه المسارات منفّذة في مساحة التمويل وواجهاتها البرمجية. تسجّل الأدلة وحالة الشريك. ولا تنقل أموالًا داخل هوتيلز فيندورز.',
      rows: [
        { title: 'إحالات تمويل بضوابط صارمة', body: 'لا يستطيع المورد فتح إحالة إلا بعد التسليم، وتسجيل ضمان السداد، وقبول إيصال استلام البضاعة، وفاتورة موقّعة مقبولة في منظومة الفاتورة الإلكترونية (ETA). وتسجّل هوتيلز فيندورز دائمًا أنه لم تُنقل أي أموال. وتسجّل هوتيلز فيندورز دائمًا أن الأموال لم تُنقل (moneyMoved = false).', tag: 'متاح الآن' },
        { title: 'مساحة عمل الممول لمتابعة الحالة', body: 'تراجع جهات التمويل المعيّنة حزمة الإحالة وتسجّل نتائجها المستقلة (قيد المراجعة، موافق عليها، مرفوضة، مصروفة، مسوّاة، متعثرة) مع مرجع من مقدم الخدمة الخارجي عند انتقال الأموال خارج المنصة.', tag: 'متاح الآن' },
        { title: 'أدلة بموافقة فقط', body: 'تتطلب قنوات مشاركة البيانات المؤسسية اتصالًا موثّقًا وإذنًا صريحًا من المؤسسة. اختيار بوابة الممولين لا يفعّل بذاته واجهة بنك أو تخصيم مباشرة.', tag: 'متاح الآن' },
        { title: 'حدّ واضح للقرار', body: 'هوتيلز فيندورز ليست جهة إقراض. لا تقيّم الائتمان ولا تسعّره ولا تحتفظ بأموال الفنادق ولا تصرف مستحقات الموردين. القرارات والعقود للممولين الخارجيين.', tag: 'متاح الآن' },
      ] },
    { kicker: 'غير متاح بعد', heading: 'من يموّل، وما غير المتاح بعد.', alt: true,
      intro: 'أسماء الشركاء تصف مسارات التكامل المقصودة. ورود اسم في هذه الصفحة لا يعني أن جلسة واجهة إنتاجية مفعّلة.',
      rows: [
        { title: 'شريك تخصيم مرخّص', body: 'توجد أزرار إحالة تسويقية وهيكل ربط لشريك تخصيم مرخّص من الهيئة العامة للرقابة المالية. مفاتيح الواجهة والخطافات البرمجية ومسارات الإنتاج غير مفعّلة في هذا الإصدار. ويبقى الشريك جهة تمويل مستقلة أمام الهيئة عند اكتمال بيانات الاعتماد والعقود.', tag: 'مسار إحالة الشريك' },
        { title: 'مؤسسات تمويل وبنوك', body: 'تدعم بنية بوابة الممولين موائمات مسجّلة ولقطات بيانات بموافقة. لا توجد اليوم أي اتصالات مؤسسية مسجّلة في الإنتاج. ويعيد فحص التوفر مجموعة اتصالات فارغة.', tag: 'البوابة مصمّمة' },
      ] },
  ],
  note: { heading: 'الصراحة التنظيمية', body: 'تعمل هوتيلز فيندورز كشبكة مشتريات ضيافة وتسويق رقمي. التخصيم والإقراض ومعالجة المدفوعات تبقى لدى جهات خارجية مرخّصة. والتحقق من ترخيص الهيئة والعقود الموقّعة مع مقدمي التخصيم بوابتا إصدار يتحكم بهما المالك، ولا تفترضهما هذه الصفحة.', links: [{ label: 'فهم حدود الوصول', href: '/security-overview' }, { label: 'نظرة عامة للمستثمرين', href: '/investors' }] },
  close: { heading: 'تعاون كجهة تمويل مستقلة.', body: 'يتم إدراج المؤسسات الممولة عبر مراجعة شراكة مضبوطة. وبعد الربط تعمل من حزم بموافقة، لا من أهلية مختلقة أو أرصدة ائتمان مفترضة.', cta: { label: 'اطلب مراجعة الشراكة', href: '/contact' } },
};

export default function FunderSolutionPage() { return <RolePage en={en} ar={ar} />; }
