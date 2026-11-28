import { EGYPT_PROVIDERS } from '@/lib/logistics/providers';
import { publicPageMetadata } from '@/lib/seo';
import { RolePage, type RoleLoc } from '@/components/marketing/role-page';

export const metadata = publicPageMetadata(
  'Carrier Logistics Workspace for Hotel Deliveries',
  'Verified transport partners use HotelsVendors to accept assigned movements, record shipment status, and refer HOVIN delivery codes. Live third-party booking APIs are not connected yet.',
  '/solutions/carriers',
);

const providerRows = (tag: string) => EGYPT_PROVIDERS.map((p) => ({ title: p.name, body: `${p.type.replace('_', ' ')} · ${p.coverage.join(', ')} · ${p.deliveryTypes.join(' / ')}`, tag }));

const en: RoleLoc = {
  eyebrow: 'Logistics', title: 'Delivery that stays on the same purchase record.',
  lead: 'HotelsVendors gives verified carriers a focused workspace for hotel-authorized movements: accept the assignment, record the handoff, and share a delivery code with the receiving team. Live courier booking networks are prepared in the product registry, not yet switched on.',
  primary: { label: 'Open carrier portal', href: '/carriers/portal' }, secondary: { label: 'Partner enquiry', href: '/contact' },
  sections: [
    { kicker: 'Built today', heading: 'Inside HotelsVendors.',
      intro: "These capabilities are live in the carrier portal and HOVIN referral path. They are HotelsVendors-controlled workflows, not a substitute for a courier's own operations console.",
      rows: [
        { title: 'Assigned work only', body: 'Hotels allocate verified carrier profiles to orders. Partners accept or decline on the carrier portal. There is no open marketplace of unsolicited jobs.', tag: 'Available now' },
        { title: 'Shipment plans and handoffs', body: 'After acceptance, carriers create a controlled route draft and advance HotelsVendors shipment states: planned, picked up, in transit, delivered, with evidence URLs on delivery.', tag: 'Available now' },
        { title: 'HOVIN delivery codes', body: 'Once a movement is accepted, HOVIN can surface the delivery confirmation code for the dock. Accept and decline stay on the web portal; the phone path does not place orders. Delivery codes are intended product scope, not established live carrier functionality; live courier booking networks are not switched on.', tag: 'Available now' },
        { title: 'Receiving stays with the hotel', body: "Goods receipt and payment authority remain hotel responsibilities. Carrier status updates feed the same commercial record without exposing another organization's private terms.", tag: 'Available now' },
      ] },
    { kicker: 'Tracking truth', heading: 'What the system records.', alt: true,
      intro: 'Status lives on the HotelsVendors shipment record for the assigned movement. It is not a live GPS feed from an external carrier network until an adapter is provisioned and verified.',
      rows: [
        { title: 'Internal lifecycle', body: 'Planned, picked up, in transit, delivered, with optional evidence links on delivery.' },
        { title: 'HOVIN code handoff', body: 'Delivery confirmation codes appear for movements already accepted on the carrier portal.' },
        { title: 'Hotel goods receipt', body: 'Receiving operators record acceptance against the order; carriers do not close commercial payment.' },
      ] },
    { kicker: 'Registry', heading: 'Ready for integration, not live yet.',
      intro: 'The product keeps a local-first provider registry so verified partners can connect API keys when HotelsVendors turns those adapters on. Naming a courier here does not mean a live booking session exists today.',
      rows: providerRows('Adapter planned'),
      list: { title: 'Not connected yet', items: ['Live booking against Bosta, Aramex, Mylerz, or other courier APIs', 'Independent telematics or courier-native proof-of-delivery feeds', 'Self-serve public carrier signup without HotelsVendors partner review'], link: { label: 'Understand access boundaries', href: '/security-overview' } } },
  ],
  close: { heading: 'Become a verified logistics partner.', body: 'Carrier organizations are onboarded through HotelsVendors partner review. Once verified, hotels can assign you to movements that belong on their purchase record.', cta: { label: 'Request partner review', href: '/contact' } },
};
const ar: RoleLoc = {
  eyebrow: 'اللوجستيات', title: 'توصيل يبقى على سجل الشراء نفسه.',
  lead: 'تمنح Hotels Vendors الناقلين الموثّقين مساحة عمل مركّزة للحركات التي يأذن بها الفندق: اقبل التكليف، وسجّل التسليم، وشارك رمز التسليم مع فريق الاستلام. شبكات حجز شركات الشحن المباشرة مجهّزة في سجل المنتج لكنها غير مفعّلة بعد.',
  primary: { label: 'فتح بوابة الناقلين', href: '/carriers/portal' }, secondary: { label: 'استفسار الشراكة', href: '/contact' },
  sections: [
    { kicker: 'مبني اليوم', heading: 'داخل Hotels Vendors.',
      intro: 'هذه الإمكانات مفعّلة في بوابة الناقل ومسار الإحالة في HOVIN. وهي مسارات تتحكم بها Hotels Vendors، وليست بديلًا عن لوحة عمليات شركة الشحن نفسها.',
      rows: [
        { title: 'عمل مسند فقط', body: 'تسند الفنادق ملفات ناقلين موثّقة إلى الطلبات. يقبل الشركاء أو يرفضون في بوابة الناقل. لا توجد سوق مفتوحة لمهام غير مطلوبة.', tag: 'متاح الآن' },
        { title: 'خطط الشحن والتسليم', body: 'بعد القبول ينشئ الناقل مسودة مسار مضبوطة ويقدّم حالات الشحنة: مخطط، تم الاستلام، في الطريق، تم التسليم، مع روابط إثبات عند التسليم.', tag: 'متاح الآن' },
        { title: 'رموز التسليم في HOVIN', body: 'بعد قبول الحركة يستطيع HOVIN عرض رمز تأكيد التسليم عند الرصيف. يبقى القبول والرفض في بوابة الويب، ولا ينشئ مسار الهاتف أي طلبات. رموز التسليم ضمن نطاق المنتج المقصود وليست وظيفة ناقل حية مثبتة، وشبكات حجز السائقين المباشرة غير مفعّلة.', tag: 'متاح الآن' },
        { title: 'الاستلام يبقى مع الفندق', body: 'إيصال استلام البضاعة وصلاحية الدفع يظلان من مسؤولية الفندق. وتغذّي تحديثات الناقل السجل التجاري نفسه دون كشف الشروط الخاصة بمؤسسة أخرى.', tag: 'متاح الآن' },
      ] },
    { kicker: 'حقيقة التتبع', heading: 'ما يسجّله النظام.', alt: true,
      intro: 'تُحفظ الحالة في سجل الشحنة ضمن Hotels Vendors للحركة المسندة. وهي ليست بثّ GPS مباشرًا من شبكة ناقل خارجية إلى أن يُفعَّل موائم ويُتحقق منه.',
      rows: [
        { title: 'دورة الحياة الداخلية', body: 'مخطط، تم الاستلام، في الطريق، تم التسليم، مع روابط إثبات اختيارية عند التسليم.' },
        { title: 'تسليم الرمز في HOVIN', body: 'تظهر رموز تأكيد التسليم للحركات المقبولة بالفعل في بوابة الناقل.' },
        { title: 'استلام البضاعة في الفندق', body: 'يسجّل مشغّلو الاستلام القبول على الطلب، ولا يغلق الناقلون الدفع التجاري.' },
      ] },
    { kicker: 'السجل', heading: 'جاهز للتكامل، وغير مفعّل بعد.',
      intro: 'يحتفظ المنتج بسجل مزوّدين محلي أولًا ليتمكن الشركاء الموثّقون من ربط مفاتيح الواجهة عندما تفعّل Hotels Vendors هذه الموائمات. ذكر شركة شحن هنا لا يعني وجود جلسة حجز مباشرة اليوم.',
      rows: providerRows('موائم مخطط'),
      list: { title: 'غير متصل بعد', items: ['حجز مباشر عبر واجهات Bosta أو Aramex أو Mylerz أو غيرها من شركات الشحن', 'بيانات تتبع مستقلة أو إثبات تسليم صادر من شركة الشحن نفسها', 'تسجيل ذاتي عام للناقلين دون مراجعة شراكة من Hotels Vendors'], link: { label: 'فهم حدود الوصول', href: '/security-overview' } } },
  ],
  close: { heading: 'كن شريكًا لوجستيًا موثّقًا.', body: 'يتم إدراج مؤسسات النقل عبر مراجعة شراكة من Hotels Vendors. وبعد التوثيق تستطيع الفنادق إسنادك إلى حركات تنتمي إلى سجل مشترياتها.', cta: { label: 'اطلب مراجعة الشراكة', href: '/contact' } },
};

export default function CarrierSolutionPage() { return <RolePage en={en} ar={ar} />; }
