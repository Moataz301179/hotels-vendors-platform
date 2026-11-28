import { publicPageMetadata } from '@/lib/seo';
import { RolePage, type RoleLoc } from '@/components/marketing/role-page';

export const metadata = publicPageMetadata(
  'Hospitality Procurement Network Solutions',
  'See how Hotels, Vendors, Carriers and independent funding partners use HOTELSVENDORS to connect controlled sourcing, authority and receiving evidence.',
  '/solutions',
);

const en: RoleLoc = {
  eyebrow: 'Solutions', title: 'From a hotel requirement to an accountable handoff.',
  lead: 'Technology reimagined for the work that keeps a property operating: controlled sourcing, explicit authority and receiving evidence connected in one protected network record.',
  primary: { label: 'Join the network', href: '/register' }, secondary: { label: 'Explore reviewed references', href: '/marketplace' },
  sections: [{ kicker: 'By role', heading: 'Resolve the handoff. Keep the authority.',
    intro: 'Every product surface is anchored to a real workflow, a permission boundary and an outcome that can be evidenced, not a generic marketplace promise.',
    rows: [
      { title: 'Hotels: bring demand together', body: 'Review recorded demand, request supplier quotes and follow approvals and receiving.' },
      { title: 'Vendors: respond to assigned demand', body: 'Complete a profile, publish catalog items for verification and answer hotel requests.' },
      { title: 'Carriers: an accountable handoff', body: 'Link assigned delivery handoffs, exceptions and proof of receipt to the same commercial record.' },
      { title: 'Funders: provider-controlled outcomes', body: 'Record a consented referral and reconciliation status while the independent provider controls every financial decision.' },
    ] }],
  note: { heading: 'HV connects the record. The responsible party decides.', body: 'HOTELSVENDORS does not approve financing, execute a payout, guarantee a saving or turn a directory reference into a binding offer. It makes the evidence and next accountable action easier to see.' },
};
const ar: RoleLoc = {
  eyebrow: 'الحلول', title: 'من احتياج الفندق إلى تسليم موثّق المسؤولية.',
  lead: 'تقنية أُعيد تصوّرها للعمل الذي يُبقي العقار قيد التشغيل: مصادر مضبوطة، وصلاحيات صريحة، وأدلة استلام مترابطة في سجل شبكة واحد محمي.',
  primary: { label: 'انضم إلى الشبكة', href: '/register' }, secondary: { label: 'استكشف المراجع المراجَعة', href: '/marketplace' },
  sections: [{ kicker: 'حسب الدور', heading: 'أنهِ التسليم. وأبقِ الصلاحية.',
    intro: 'ترتبط كل واجهة منتج بمسار عمل حقيقي وحدّ صلاحيات ونتيجة يمكن إثباتها، لا بوعد سوق عام.',
    rows: [
      { title: 'الفنادق: اجمع الطلب', body: 'راجع الطلب المسجّل، واطلب عروض الموردين، وتابع الموافقات والاستلام.' },
      { title: 'الموردون: ردّ على الطلب المسند', body: 'أكمل الملف، وانشر أصناف الكتالوج للتحقق، وأجب عن طلبات الفنادق.' },
      { title: 'الناقلون: تسليم موثّق المسؤولية', body: 'اربط تسليمات الشحن المسندة والاستثناءات وإثبات الاستلام بالسجل التجاري نفسه.' },
      { title: 'الممولون: نتائج يتحكم بها المزوّد', body: 'سجّل إحالة بموافقة وحالة التسوية بينما يتحكم المزوّد المستقل في كل قرار مالي.' },
    ] }],
  note: { heading: 'Hotels Vendors تربط السجل. والطرف المسؤول هو من يقرر.', body: 'لا توافق Hotels Vendors على التمويل، ولا تنفّذ صرفًا، ولا تضمن وفرًا، ولا تحوّل مرجعًا في الدليل إلى عرض ملزم. إنها تجعل الدليل والإجراء التالي المسؤول أوضح.' },
};

export default function Solutions() { return <RolePage en={en} ar={ar} />; }
