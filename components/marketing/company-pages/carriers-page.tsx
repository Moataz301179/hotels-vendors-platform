'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/language-context';

const T: ReadonlyArray<readonly [string, string]> = [
  ["Logistics & carriers", "اللوجستيات والنقل"],
  ["Deliveries that stay on the order.", "تسليمات تبقى على أمر الشراء."],
  ["Verified carriers take assigned movements, record the handoff, and give the dock a delivery code.", "ناقلون موثّقون يتسلمون الشحنات المكلَّفين بها، ويسجلون التسليم، ويمنحون الرصيف رمز تسليم."],
  ["Shipment · PO-2411", "شحنة · PO-2411"],
  ["Demo data", "بيانات تجريبية"],
  ["Planned", "مخطَّطة"],
  ["Picked up", "تم التحميل"],
  ["In transit", "في الطريق"],
  ["Delivered", "تم التسليم"],
  ["4417", "4417"],
  ["Delivery code shown to the dock", "رمز التسليم الظاهر للرصيف"],
  ["Received 48 of 60", "المستلَم 48 من 60"],
  ["Photo attached at the dock", "صورة مرفقة عند الرصيف"],
  ["Assigned work only.", "عمل مكلَّف فقط."],
  ["Allocated, not advertised", "تخصيص لا إعلان"],
  ["Live", "متاح"],
  ["Hurghada Resort", "Hurghada Resort"],
  ["allocated", "allocated"],
  ["Orient Transport", "Orient Transport"],
  ["accepted", "accepted"],
  ["Unclaimed jobs", "Unclaimed jobs"],
  ["none", "none"],
  ["Hotels allocate a verified carrier to an order. There is no open board of unclaimed jobs.", "الفندق يخصّص ناقلًا موثّقًا لأمر الشراء. لا يوجد سوق مفتوح للشحنات غير المسندة."],
  ["Accept on the portal", "القبول من البوابة"],
  ["Live", "متاح"],
  ["Accept", "Accept"],
  ["portal", "portal"],
  ["Decline", "Decline"],
  ["portal", "portal"],
  ["Delivery code", "Delivery code"],
  ["phone", "phone"],
  ["Carriers accept or decline in the carrier portal. The phone shows the code; it does not place orders.", "القبول أو الاعتذار من بوابة الناقل. الهاتف يعرض الرمز ولا يُنشئ أوامر شراء."],
  ["One status, one record", "حالة واحدة وسجل واحد"],
  ["Live", "متاح"],
  ["Planned", "Planned"],
  ["07:10", "07:10"],
  ["Picked up", "Picked up"],
  ["09:40", "09:40"],
  ["In transit", "In transit"],
  ["now", "now"],
  ["Delivered", "Delivered"],
  ["evidence", "evidence"],
  ["Planned, picked up, in transit, delivered, with an evidence link on delivery.", "مخطَّطة، محمَّلة، في الطريق، مسلَّمة، مع رابط دليل عند التسليم."],
  ["Receiving stays with the hotel.", "الاستلام يبقى للفندق."],
  ["Goods receipt and payment authority stay with the hotel. A carrier sees its own movement, never another organization's private terms.", "استلام البضاعة وصلاحية الدفع يبقيان للفندق. الناقل يرى شحنته فقط، ولا يرى شروط مؤسسة أخرى."],
  ["Goods receipt", "إذن الاستلام"],
  ["Hotel only", "للفندق فقط"],
  ["Ordered", "المطلوب"],
  ["60 pcs", "60 قطعة"],
  ["Received", "المستلَم"],
  ["48 pcs", "48 قطعة"],
  ["Variance", "الفرق"],
  ["12 pcs short", "نقص 12 قطعة"],
  ["Decision", "القرار"],
  ["Hotel records it", "يسجّله الفندق"],
  ["Provider registry.", "سجل مزوّدي النقل."],
  ["Adapter planned", "رابط قيد التجهيز"],
  ["Named partners connect when their adapter is switched on. Naming one here does not mean live booking today.", "الشركاء المسمّون يتصلون عند تشغيل رابط التكامل. ذكرهم هنا لا يعني حجزًا حيًّا اليوم."],
  ["Naqla", "Naqla"],
  ["Dry freight", "نقل جاف"],
  ["Cairo, Giza, Alexandria, Delta, Upper Egypt, Sinai, Red Sea", "القاهرة، الجيزة، الإسكندرية، الدلتا، الصعيد، سيناء، البحر الأحمر"],
  ["Full truckload, part load, port and container", "شحنة كاملة، شحنة جزئية، موانئ وحاويات"],
  ["Trukkin", "Trukkin"],
  ["Dry freight", "نقل جاف"],
  ["Cairo, Giza, Alexandria, Red Sea, nationwide", "القاهرة، الجيزة، الإسكندرية، البحر الأحمر، على مستوى الجمهورية"],
  ["Full truckload, part load", "شحنة كاملة، شحنة جزئية"],
  ["Orient Transport Services", "Orient Transport Services"],
  ["Refrigerated", "نقل مبرَّد"],
  ["Cairo, Alexandria, Port Said, Sokhna, Red Sea", "القاهرة، الإسكندرية، بورسعيد، السخنة، البحر الأحمر"],
  ["Scheduled reefer run, dedicated reefer", "خط مبرَّد مجدول، مبرَّد مخصَّص"],
  ["El-Haramien Refrigerated Transport", "El-Haramien Refrigerated Transport"],
  ["Refrigerated", "نقل مبرَّد"],
  ["Cairo, Giza, nationwide", "القاهرة، الجيزة، على مستوى الجمهورية"],
  ["Scheduled reefer run", "خط مبرَّد مجدول"],
  ["Logistics Egypt (Abu Rawash)", "Logistics Egypt (Abu Rawash)"],
  ["Refrigerated", "نقل مبرَّد"],
  ["Cairo, Giza, Alexandria, Red Sea", "القاهرة، الجيزة، الإسكندرية، البحر الأحمر"],
  ["Scheduled reefer run, dedicated reefer", "خط مبرَّد مجدول، مبرَّد مخصَّص"],
  ["Bosta", "Bosta"],
  ["Last mile", "التوصيل الأخير"],
  ["Nationwide", "على مستوى الجمهورية"],
  ["Same-day and next-day parcel", "طرود في نفس اليوم واليوم التالي"],
  ["Live courier booking is not switched on. Status lives on the HotelsVendors shipment record.", "حجز النقل الحي غير مفعَّل. الحالة تُسجَّل على شحنة HotelsVendors."],
  ["Carrier accounts are provisioned.", "حسابات الناقلين تُهيَّأ داخليًا."],
  ["Write to the partner mailbox with your fleet, lanes and cold-chain capability.", "راسل بريد الشركاء بأسطولك وخطوطك وقدرتك على النقل المبرَّد."],
  ["Email partner enquiries", "راسل استفسارات الشركاء"],
  ["It is not a live GPS feed from an external carrier network until an adapter is provisioned and verified. Each provider connects through its own API key, switched on only when HotelsVendors turns that adapter on.", "وهي ليست بثًّا مباشرًا للموقع (GPS) من شبكة ناقل خارجية إلى أن يُفعَّل الموائم ويُتحقق منه. وكل مزوّد يتصل بمفتاح واجهة خاص به، ولا يُشغَّل إلا عندما تُفعّل HotelsVendors ذلك الموائم."],
  ["Not connected yet: live booking against Bosta, Aramex, Mylerz or other courier APIs, independent telematics, and self-serve carrier signup without partner review.", "غير متصل بعد: الحجز المباشر عبر واجهات Bosta أو Aramex أو Mylerz أو غيرها، وبيانات التتبع المستقلة، والتسجيل الذاتي للناقلين دون مراجعة شراكة."],
];

const A: ReadonlyArray<readonly [string, string]> = [];  // EMPTY_A

export function CarriersPage() {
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
<div><p className="eyebrow">{t(0)}</p><h1 className="hv">{t(1)}</h1>
<p className="lead">{t(2)}</p></div>
<div>
<div className="plate plate--dark">
<div className="plate-h"><span className="lbl">{t(3)}</span><span className="chip chip--dark ">{t(4)}</span></div>
<div className="rec-body ship">
<div className="states"><div className="st done"><span className="dot"></span><span className="t">{t(5)}</span></div><span className="line"></span><div className="st done"><span className="dot"></span><span className="t">{t(6)}</span></div><span className="line"></span><div className="st now"><span className="dot"></span><span className="t">{t(7)}</span></div><span className="line"></span><div className="st "><span className="dot"></span><span className="t">{t(8)}</span></div></div>
<div className="phone"><div className="code">{t(9)}</div><div className="note">{t(10)}</div></div>
<div className="dockline"><b>{t(11)}</b><span>{t(12)}</span></div>
</div>
</div></div>
</div></section>
<section className="sec rule"><div className="wrap">
<h2 className="hv" style={{marginBottom: '26px'}}>{t(13)}</h2>
<div className="grid3"><div><div className="plate">
<div className="plate-h"><h3 className="hv">{t(14)}</h3><span className="chip chip--ok ">{t(15)}</span></div>
<div className="rows"><div className="row"><span>{t(16)}</span><span className="v">{t(17)}</span></div><div className="row"><span>{t(18)}</span><span className="v">{t(19)}</span></div><div className="row"><span>{t(20)}</span><span className="v">{t(21)}</span></div></div>
<div className="p-foot">{t(22)}</div></div></div><div><div className="plate">
<div className="plate-h"><h3 className="hv">{t(23)}</h3><span className="chip chip--ok ">{t(24)}</span></div>
<div className="rows"><div className="row"><span>{t(25)}</span><span className="v">{t(26)}</span></div><div className="row"><span>{t(27)}</span><span className="v">{t(28)}</span></div><div className="row"><span>{t(29)}</span><span className="v">{t(30)}</span></div></div>
<div className="p-foot">{t(31)}</div></div></div><div><div className="plate">
<div className="plate-h"><h3 className="hv">{t(32)}</h3><span className="chip chip--ok ">{t(33)}</span></div>
<div className="rows"><div className="row"><span>{t(34)}</span><span className="v">{t(35)}</span></div><div className="row"><span>{t(36)}</span><span className="v">{t(37)}</span></div><div className="row"><span>{t(38)}</span><span className="v">{t(39)}</span></div><div className="row"><span>{t(40)}</span><span className="v">{t(41)}</span></div></div>
<div className="p-foot">{t(42)}</div></div></div></div>
</div></section>
<section className="sec sec--surface rule"><div className="wrap split">
<div><h2 className="hv">{t(43)}</h2><p className="lead">{t(44)}</p></div>
<div className="plate"><div className="plate-h"><h3 className="hv">{t(45)}</h3><span className="chip chip--gold ">{t(46)}</span></div>
<div className="rows"><div className="row"><span>{t(47)}</span><span className="v"><b>{t(48)}</b></span></div><div className="row"><span>{t(49)}</span><span className="v"><b>{t(50)}</b></span></div><div className="row"><span>{t(51)}</span><span className="v"><b>{t(52)}</b></span></div><div className="row"><span>{t(53)}</span><span className="v"><b>{t(54)}</b></span></div></div></div>
</div></section>
<section className="sec rule"><div className="wrap">
<div className="sec-head"><div><h2 className="hv">{t(55)}</h2><div style={{marginTop: '14px'}}><span className="chip  ">{t(56)}</span></div></div><p className="lead" style={{margin: '0'}}>{t(57)}</p></div>
<div className="carrier"><b>{t(58)}</b><span className="lane">{t(59)}</span><span className="lane">{t(60)}</span><span className="kinds">{t(61)}</span></div><div className="carrier"><b>{t(62)}</b><span className="lane">{t(63)}</span><span className="lane">{t(64)}</span><span className="kinds">{t(65)}</span></div><div className="carrier"><b>{t(66)}</b><span className="lane">{t(67)}</span><span className="lane">{t(68)}</span><span className="kinds">{t(69)}</span></div><div className="carrier"><b>{t(70)}</b><span className="lane">{t(71)}</span><span className="lane">{t(72)}</span><span className="kinds">{t(73)}</span></div><div className="carrier"><b>{t(74)}</b><span className="lane">{t(75)}</span><span className="lane">{t(76)}</span><span className="kinds">{t(77)}</span></div><div className="carrier"><b>{t(78)}</b><span className="lane">{t(79)}</span><span className="lane">{t(80)}</span><span className="kinds">{t(81)}</span></div>
<div className="notice">{t(82)}</div>
<div className="notice">{t(86)}</div>
<div className="notice">{t(87)}</div>
</div></section>
<section className="sec sec--dark"><div className="wrap">
<h2 className="hv">{t(83)}</h2><p className="lead">{t(84)}</p>
<div className="actions"><a className="btn btn--primary" href="mailto:support@hotelsvendors.com">{t(85)}</a></div>
</div></section>

    
    </main>
  );
}
