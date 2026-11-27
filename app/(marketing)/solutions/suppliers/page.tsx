import { publicPageMetadata } from '@/lib/seo';
import { RolePage, type RoleLoc } from '@/components/marketing/role-page';

export const metadata = publicPageMetadata('Vendor Sourcing and Hotel RFQs', 'Complete a vendor profile, publish eligible catalog items for verification and respond to hotel requests assigned to your HOTELSVENDORS account.', '/solutions/suppliers');

const en: RoleLoc = {
  eyebrow: 'Vendors', title: 'Turn qualified demand into vendor responses.',
  lead: 'Complete your operating profile, publish catalog items subject to verification and respond to hotel requests assigned to your vendor account.',
  primary: { label: 'Create vendor workspace', href: '/suppliers/signup' }, secondary: { label: 'All solutions', href: '/solutions' },
  sections: [{ kicker: 'Available today', heading: 'What a vendor can do now.',
    intro: 'Vendor access follows assigned commercial relationships. Registration does not automatically publish or verify your catalog.',
    rows: [
      { title: 'Complete your operating profile', body: 'Describe what you supply, where you deliver and how you operate.' },
      { title: 'Publish catalog items for verification', body: 'Eligible items are reviewed before they appear anywhere. Registration alone publishes nothing.' },
      { title: 'Respond to assigned requests', body: 'Answer the hotel requests assigned to your account and keep the response on the same record.' },
    ] }],
  note: { heading: 'Private terms stay private.', body: 'Hotels see your response for their own request. Your terms are not shown to other organizations.', links: [{ label: 'Understand access boundaries', href: '/security-overview' }] },
};
const ar: RoleLoc = {
  eyebrow: 'الموردون', title: 'حوّل الطلب المؤهَّل إلى ردود من الموردين.',
  lead: 'أكمل ملفك التشغيلي، وانشر أصناف الكتالوج بعد التحقق منها، وردّ على طلبات الفنادق المسندة إلى حساب المورد الخاص بك.',
  primary: { label: 'إنشاء مساحة عمل للمورد', href: '/suppliers/signup' }, secondary: { label: 'كل الحلول', href: '/solutions' },
  sections: [{ kicker: 'المتاح اليوم', heading: 'ما يمكن للمورد فعله الآن.',
    intro: 'يتبع وصول المورد العلاقات التجارية المسندة. التسجيل لا ينشر الكتالوج ولا يوثّقه تلقائيًا.',
    rows: [
      { title: 'أكمل ملفك التشغيلي', body: 'صف ما توفّره وأين توصّل وكيف تعمل.' },
      { title: 'انشر أصناف الكتالوج للتحقق', body: 'تُراجع الأصناف المؤهَّلة قبل ظهورها في أي مكان. التسجيل وحده لا ينشر شيئًا.' },
      { title: 'ردّ على الطلبات المسندة', body: 'أجب عن طلبات الفنادق المسندة إلى حسابك وأبقِ الرد على السجل نفسه.' },
    ] }],
  note: { heading: 'الشروط الخاصة تبقى خاصة.', body: 'يرى الفندق ردك على طلبه فقط. لا تُعرض شروطك على مؤسسات أخرى.', links: [{ label: 'فهم حدود الوصول', href: '/security-overview' }] },
};

export default function Solution() { return <RolePage en={en} ar={ar} />; }
