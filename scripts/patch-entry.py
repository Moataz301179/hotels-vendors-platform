import io,sys,os
root='/Users/Moatazi/hv-work/wt-cat3k'
def rd(p):
    return open(os.path.join(root,p),encoding='utf8').read()
def wr(p,s):
    open(os.path.join(root,p),'w',encoding='utf8').write(s)
def rep(p,pairs):
    s=rd(p); n=0
    for a,b in pairs:
        if a not in s:
            print('MISS',p,'|',a[:70]); continue
        s=s.replace(a,b); n+=1
    wr(p,s); print('patched',p,n)

# 1 shared footer catalogue link -> approved photo catalogue
rep('components/marketing/site-footer.tsx',[('["/marketplace",t("nav.catalogue")]','["/catalog",t("nav.catalogue")]')])
# 2 about page secondary CTA
rep('components/marketing/about-content.tsx',[('<Link href="/marketplace" className={styles.secondary}>{tx("Explore Catalogue")}</Link>','<Link href="/catalog" className={styles.secondary}>{tx("Explore Catalogue")}</Link>')])
# 3 solutions hub secondary CTA (en + ar)
rep('app/(marketing)/solutions/page.tsx',[("secondary: { label: 'Explore reviewed references', href: '/marketplace' }","secondary: { label: 'Explore reviewed references', href: '/catalog' }"),("secondary: { label: 'استكشف المراجع المراجَعة', href: '/marketplace' }","secondary: { label: 'استكشف المراجع المراجَعة', href: '/catalog' }")])
# 4 support page: honest label + destination
rep('app/(marketing)/support/page.tsx',[('["Use the catalogue", "The public catalogue is a specification list. Add quantities to the hotel list, then continue inside the hotel workspace. Prices, stock and vendor names are not shown there.", "Open the catalogue", "/marketplace"]','["Use the catalogue", "The public catalogue shows supplier product photos. Add a product to the requirement, then continue inside the hotel workspace. Prices, stock and vendor names are not shown there.", "Open the catalogue", "/catalog"]')])
# 5 investors: funder/investor actions = supplier registry + terms
rep('app/(marketing)/investors/page.tsx',[('<Link href="/marketplace" className="btn btn-blue">Open supplier catalogue <ArrowRight size={16}/></Link>','<Link href="/suppliers/registry" className="btn btn-blue">Review supplier registry <ArrowRight size={16}/></Link><Link href="/terms" className="hv-public-text-link">Terms and conditions</Link>')])
# 6 funder portal: funder-relevant actions
rep('app/(marketing)/funders/portal/page.tsx',[('<Link className="hv-public-text-link" href="/security-overview">Security overview →</Link></div></section></main>}','<Link className="hv-public-text-link" href="/security-overview">Security overview →</Link></div></section><section className="hv-public-section"><div className="shell"><h2>What a funder can review</h2><p>Funding obligations and the operating terms are set out in the platform terms. Supplier identity references are public in the supplier registry.</p><div className="hv-public-actions"><Link className="btn btn-blue" href="/suppliers/registry">Review supplier registry</Link><Link className="hv-public-text-link" href="/terms">Terms and conditions</Link></div></div></section></main>}')])
# 7 homepage tiles -> approved catalogue
rep('components/marketing/hero-carousel.tsx',[('href: "/marketplace?category=Restaurants%20%26%20bars"','href: "/catalog?group=Food%20and%20beverage"'),('href: "/marketplace?category=Housekeeping%20%26%20laundry"','href: "/catalog?group=Housekeeping"'),('href: "/marketplace?category=Engineering%20%26%20maintenance"','href: "/catalog?group=Furniture"')])
rep('components/marketing/category-albums.tsx',[('href={`/marketplace?category=${cat.code}`}','href="/catalog"')])
rep('components/marketing/home-scroll-story.tsx',[('href={`/marketplace?category=${encodeURIComponent(a.group)}`}','href="/catalog"')])
# 8 taxonomy type: stable catalogue id
rep('app/(marketing)/catalog/catalog-taxonomy.ts',[('  /** Sub-category carried by the catalogue data. When present it wins over the interim keyword mapping. */','  /** Stable public catalogue id, used for the product detail route and the request hand-off. */\n  catalogId?: string;\n  /** Sub-category carried by the catalogue data. When present it wins over the interim keyword mapping. */')])
# 9 procurement console: prefill a requirement from a catalogue product
rep('components/v2/procurement-console.tsx',[("    const initialCategory = params.get('category') ?? '';","    const initialCategory = params.get('category') ?? '';\n    const initialItemName = params.get('itemName')?.trim() ?? '';\n    const catalogRef = params.get('catalogRef')?.trim() ?? '';"),
 ("      setQ(initialProduct);","      setQ(initialProduct);\n      if (initialItemName) { setRequirement((current) => ({ ...current, itemName: initialItemName.slice(0, 240), notes: current.notes || (catalogRef ? `Catalogue reference ${catalogRef}.` : '') })); setNeedOpen(true); }")])
