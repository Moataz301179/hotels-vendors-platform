import { publicPageMetadata } from '@/lib/seo';
import { RolePage, type RoleLoc } from '@/components/marketing/role-page';

export const metadata = publicPageMetadata('Hotel Procurement and Group Purchasing', 'Bring purchasing demand together across your hotel organization, compare supplier quotes and follow approvals in HOTELSVENDORS.', '/solutions/hotels');

const en: RoleLoc = {
  eyebrow: 'Hotels', title: 'Bring your purchasing volume together.',
  lead: 'Review recorded demand across properties in your organization, request supplier quotes and follow purchase orders and approvals.',
  primary: { label: 'Create hotel workspace', href: '/hotels/signup' }, secondary: { label: 'All solutions', href: '/solutions' },
  sections: [{ kicker: 'Available today', heading: 'What a hotel can do now.',
    intro: 'Combined demand currently reflects historical purchases within your organization. Cross-organization committed buying rounds are not yet available.',
    rows: [
      { title: 'See recorded demand', body: 'Review what your properties have already bought, in one place, before you ask the market.' },
      { title: 'Request supplier quotes', body: 'Send an exact specification as a requirement and compare the responses that come back.' },
      { title: 'Follow orders and approvals', body: 'Track purchase orders, approvals and receiving against the same record.' },
    ] }],
  note: { heading: 'Access follows your organization.', body: 'Each property sees what its role allows. Nothing is shared across organizations without a grant.', links: [{ label: 'Understand access boundaries', href: '/security-overview' }] },
};
const ar: RoleLoc = {
  eyebrow: 'الفنادق', title: 'اجمع حجم مشترياتك في مكان واحد.',
  lead: 'راجع الطلب المسجّل عبر عقارات مؤسستك، واطلب عروض الأسعار من الموردين، وتابع أوامر الشراء والموافقات.',
  primary: { label: 'إنشاء مساحة عمل للفندق', href: '/hotels/signup' }, secondary: { label: 'كل الحلول', href: '/solutions' },
  sections: [{ kicker: 'المتاح اليوم', heading: 'ما يمكن للفندق فعله الآن.',
    intro: 'يعكس الطلب المجمّع حاليًا مشتريات سابقة داخل مؤسستك. جولات الشراء الملزمة بين المؤسسات غير متاحة بعد.',
    rows: [
      { title: 'اطّلع على الطلب المسجّل', body: 'راجع ما اشترته عقاراتك بالفعل في مكان واحد، قبل أن تسأل السوق.' },
      { title: 'اطلب عروض الأسعار من الموردين', body: 'أرسل مواصفة دقيقة كطلب، وقارن الردود الواردة.' },
      { title: 'تابع الأوامر والموافقات', body: 'تتبّع أوامر الشراء والموافقات والاستلام على السجل نفسه.' },
    ] }],
  note: { heading: 'الوصول يتبع مؤسستك.', body: 'يرى كل عقار ما يسمح به دوره. لا يُشارك شيء بين المؤسسات دون إذن.', links: [{ label: 'فهم حدود الوصول', href: '/security-overview' }] },
};

export default function Solution() { return <RolePage en={en} ar={ar} />; }
