'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { RegistryEntry } from '@/lib/registry/supplier-registry';
import { registryCategoryMeta, registryHost } from '@/lib/registry/supplier-registry';
import { useLanguage } from '@/lib/i18n/language-context';

/**
 * Arabic category labels as supplied by the design for the ten categories its
 * registry page names. The four categories it does not name fall back to the
 * English label until the design lane sends them.
 */
const CATEGORY_AR: Record<string, string> = {
  HOUSEKEEPING_CLEANING_CHEMICALS: 'مواد تنظيف',
  GUEST_AMENITIES: 'مستلزمات الضيوف',
  HOUSEKEEPING_PAPER_DISPOSABLES: 'ورق ومستهلكات',
  PACKAGING_DISPOSABLES: 'تغليف غذائي',
  LINEN_TEXTILES: 'مفروشات ومنسوجات',
  FOOD_BEVERAGE_DRY_GOODS: 'مواد جافة وأساسية',
  FOOD_BEVERAGE_BEVERAGES: 'مشروبات',
  TABLEWARE_BUFFET: 'أدوات مائدة وبوفيه',
  IN_ROOM_EQUIPMENT: 'تجهيزات الغرف',
  COMMERCIAL_KITCHEN: 'مطابخ تجارية',
};

const VISIT_EN = 'Visit website';
const VISIT_AR = 'زيارة الموقع';
const EGYPT_EN = 'Egypt';
const EGYPT_AR = 'مصر';

function initials(name: string): string {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  return words.slice(0, 2).map((w) => w[0]).join('').toUpperCase().slice(0, 2);
}

const T: ReadonlyArray<readonly [string, string]> = [
  ["Supplier registry", "سجل الموردين"],
  ["The suppliers behind the catalogue.", "الموردون الذين يقفون خلف الكتالوج."],
  ["Every tile is a supplier's own website. We list them; we do not run their shops.", "كل بطاقة هي موقع المورّد نفسه. نحن نُدرجهم ولا نُدير متاجرهم."],
  ["01", "01"],
  ["An entry is a", "الإدراج يعني موقعًا"],
  ["verified", "موثّقًا"],
  ["website and a category.", "وفئة."],
  ["Each supplier is listed with the website it runs, the trade it is listed under and the city it works from. The tile opens the supplier's own site, not a shop we run.", "كل مورّد مُدرج بموقعه الذي يديره، والتجارة التي أُدرج تحتها، والمدينة التي يعمل منها. البطاقة تفتح موقع المورّد، لا متجرًا نديره."],
  ["Verified website", "موقع موثّق"],
  ["The domain is the supplier's own, checked before the entry is listed.", "النطاق ملك المورّد نفسه، ويُفحص قبل الإدراج."],
  ["One category", "فئة واحدة"],
  ["The trade the supplier is listed under.", "التجارة التي أُدرج تحتها المورّد."],
  ["City", "المدينة"],
  ["Where the supplier works from.", "المدينة التي يعمل منها المورّد."],
  ["Entry · one supplier", "إدراج · مورّد واحد"],
  ["Website", "الموقع"],
  ["Verified, the supplier's own", "موثّق، ملك المورّد"],
  ["Category", "الفئة"],
  ["One trade", "تجارة واحدة"],
  ["Status", "الحالة"],
  ["Listed, not endorsed", "مُدرج، لا مُزكّى"],
  ["An entry is not an endorsement, and it is not a live catalogue feed.", "الإدراج ليس تزكية، ولا تغذية حيّة من الكتالوج."],
  ["Search by supplier, category or city", "ابحث بالمورّد أو الفئة أو المدينة"],
  ["/", "/"],
  ["Cleaning chemicals", "مواد تنظيف"],
  ["Guest amenities", "مستلزمات الضيوف"],
  ["Paper & disposables", "ورق ومستهلكات"],
  ["Food packaging", "تغليف غذائي"],
  ["Linen & textiles", "مفروشات ومنسوجات"],
  ["Dry goods & staples", "مواد جافة وأساسية"],
  ["Beverages", "مشروبات"],
  ["Tableware & buffet", "أدوات مائدة وبوفيه"],
  ["In-room equipment", "تجهيزات الغرف"],
  ["Commercial kitchens", "مطابخ تجارية"],
  ["02", "02"],
  ["What an entry does", "ما"],
  ["not", "لا"],
  ["mean.", "يعنيه الإدراج."],
  ["A registry entry means a verified website and a category. It is not an endorsement, and it is not a live catalogue feed.", "الإدراج يعني موقعًا موثّقًا وفئة محددة، وليس تزكية ولا تغذية حيّة من الكتالوج."],
  ["Not an endorsement", "ليس تزكية"],
  ["Listing says the website was checked, not that the supplier was approved.", "الإدراج يقول إن الموقع فُحص، لا إن المورّد اعتُمد."],
  ["Not a live catalogue feed", "ليس تغذية كتالوج حيّة"],
  ["Prices and stock are not published from the registry.", "الأسعار والمخزون لا تُنشر من السجل."],
  ["Not a commercial relationship", "ليس علاقة تجارية"],
  ["A listing creates no agreement between you and the supplier.", "الإدراج لا ينشئ اتفاقًا بينك وبين المورّد."],
  ["24", "24"],
  ["suppliers listed, each with its own website", "مورّدًا مُدرجًا، لكل منهم موقعه"],
  ["11", "11"],
  ["categories across the registry", "فئة في السجل"],
  ["Counted from the registry as published on hotelsvendors.com.", "مأخوذة من السجل كما نُشر على hotelsvendors.com."],
  ["03", "03"],
  ["Suppliers join by", "الموردون ينضمون"],
  ["application", "بطلب"],
  [".", "."],
  ["A registry entry means a verified website and a category. It is not an endorsement, and it is not a live catalogue feed.", "الإدراج يعني موقعًا موثّقًا وفئة محددة، وليس تزكية ولا تغذية حيّة من الكتالوج."],
  ["Apply as a supplier", "تقدّم كمورّد"],
  ["See the catalogue", "تصفّح الكتالوج"],
];

const A: ReadonlyArray<readonly [string, string]> = [
  ["Clear plastic cups and food containers from a supplier's packaging range", "أكواب بلاستيكية شفافة وعلب حفظ طعام من مجموعة تغليف لمورّد"],
];

export function RegistryPage({ entries }: { entries: RegistryEntry[] }) {
  const { locale } = useLanguage();
  const ar = locale === 'ar';
  const i = ar ? 1 : 0;
  const t = (n: number) => T[n][i];
  const a = (n: number) => A[n][i];

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of entries) counts.set(entry.category, (counts.get(entry.category) ?? 0) + 1);
    return [...counts.entries()].sort((x, y) => y[1] - x[1]);
  }, [entries]);

  const label = (code: string) => {
    const meta = registryCategoryMeta(code as Parameters<typeof registryCategoryMeta>[0]);
    const en = meta?.label ?? code.replace(/_/g, ' ').toLowerCase();
    return ar ? (CATEGORY_AR[code] ?? en) : en;
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (category && entry.category !== category) return false;
      if (!q) return true;
      const meta = registryCategoryMeta(entry.category);
      const host = registryHost(entry.website) ?? '';
      return [entry.name, host, entry.city ?? '', meta?.label ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [entries, query, category]);

  const chips = (
    <div className="cats">
      {categories.map(([code]) => (
        <span
          key={code}
          className={category === code ? 'on' : ''}
          onClick={() => setCategory(category === code ? null : code)}
          role="button"
          tabIndex={0}
          onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') setCategory(category === code ? null : code); }}
        >
          {label(code)}
        </span>
      ))}
    </div>
  );

  const tiles = (
    <div className="tiles">
      {filtered.map((entry) => {
        const host = registryHost(entry.website) ?? entry.website;
        return (
          <div className="tile" key={entry.id}>
            {entry.logo ? (
              <div className="badge"><img alt="" src={entry.logo} /></div>
            ) : (
              <div className="badge">{initials(entry.name)}</div>
            )}
            <b>{entry.name}</b>
            <span className="dom">{host}</span>
            <span className="meta">{label(entry.category)} · {entry.city ?? (ar ? EGYPT_AR : EGYPT_EN)}</span>
            <a className="go" href={entry.website} rel="noopener">{ar ? VISIT_AR : VISIT_EN}</a>
          </div>
        );
      })}
    </div>
  );

  return (
    <main className="hv-page">
      {ar && (
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&family=Noto+Naskh+Arabic:wght@400;500;600;700&display=swap"
          precedence="default"
        />
      )}
      {ar && (
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&family=Noto+Naskh+Arabic:wght@400;500;600;700&display=swap"
          precedence="default"
        />
      )}


<section className="hero hero--img">
<div className="hero-media"><img src="/sup-reg-mostafa-mahmoud-tableware-packaging-di_hero-f287d4e76858.webp" srcSet="/sup-reg-mostafa-mahmoud-tableware-packaging-di_hero-f287d4e76858-960.webp 960w, /sup-reg-mostafa-mahmoud-tableware-packaging-di_hero-f287d4e76858.webp 1920w" sizes="100vw" width="1600" height="900" alt={a(0)} decoding="async" /></div>
<div className="hero-band"><div className="wrap">
<p className="eyebrow">{t(0)}</p><h1 className="hv">{t(1)}</h1><p className="lead">{t(2)}</p>
</div></div>
</section>
<section className="sec rule"><div className="wrap">
<div className="split split--top split--text">
<div><div className="smark">{t(3)}</div><h2 className="hv">{t(4)}<span className="g">{t(5)}</span>{t(6)}</h2><p className="lead">{t(7)}</p><div className="points"><div><b>{t(8)}</b><span>{t(9)}</span></div><div><b>{t(10)}</b><span>{t(11)}</span></div><div><b>{t(12)}</b><span>{t(13)}</span></div></div></div>
<div className="stack2">
<div className="plate"><div className="plate-h"><span className="lbl">{t(14)}</span></div>
<div className="rec-body"><div className="parties" style={{marginTop: '0'}}><div className="party"><b>{t(15)}</b><span>{t(16)}</span></div><div className="party"><b>{t(17)}</b><span>{t(18)}</span></div><div className="party"><b>{t(19)}</b><span>{t(20)}</span></div></div></div>
<div className="rec-foot">{t(21)}</div></div>
</div>
</div>
<div className="regtools"><div className="searchbar"><input type="search" value={query} onChange={(ev) => setQuery(ev.target.value)} placeholder={t(22)} aria-label={t(22)} /><span className="k">{t(23)}</span></div>
{chips}</div>{tiles}</div></section>
<section className="sec sec--dark"><div className="wrap split split--top">
<div><div className="smark">{t(34)}</div><h2 className="hv">{t(35)}<span className="g">{t(36)}</span>{t(37)}</h2><p className="lead">{t(38)}</p></div>
<div className="points"><div><b>{t(39)}</b><span>{t(40)}</span></div><div><b>{t(41)}</b><span>{t(42)}</span></div><div><b>{t(43)}</b><span>{t(44)}</span></div></div>
</div>
<div className="wrap"><div className="stats" style={{gridTemplateColumns: 'repeat(2,minmax(0,1fr))'}}><div className="stat"><div className="n"><bdi>{entries.length}</bdi></div><div className="t">{t(46)}</div></div><div className="stat"><div className="n"><bdi>{categories.length}</bdi></div><div className="t">{t(48)}</div></div></div>
<p className="sources" style={{marginTop: '22px'}}>{t(49)}</p></div></section>
<section className="sec sec--surface rule"><div className="wrap split split--top split--close">
<div><div className="smark">{t(50)}</div><h2 className="hv">{t(51)}<span className="g">{t(52)}</span>{t(53)}</h2><p className="lead">{t(54)}</p></div>
<div className="actions actions--stack"><Link className="btn btn--primary" href="/suppliers/join">{t(55)}</Link><Link className="btn btn--secondary" href="/catalog">{t(56)}</Link></div>
</div></section>

    
    </main>
  );
}
