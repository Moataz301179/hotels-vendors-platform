import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n/translations";
import { publicPageMetadata } from "@/lib/seo";

/**
 * Content for the public SEO landing pages. Every page is authored in both
 * languages; there is no machine translation and no locale that points back to
 * English content. Text crossing into these pages stays at the same disclosure
 * boundary as /catalog and /marketplace: no supplier identity, price, stock,
 * source URL or binding offer.
 */
export type SeoPageKey =
  | "catalogue"
  | "company"
  | "products"
  | "suppliersEgypt"
  | "suppliersCairo"
  | "suppliersHurghada"
  | "suppliersSharm"
  | "catalogueLinen"
  | "catalogueFnb";

export type SeoSection = {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
};

export type SeoFaq = { question: string; answer: string };

export type SeoEntry = {
  title: string;
  description: string;
  h1: string;
  lead: string;
  breadcrumb: Array<{ label: string; href?: string }>;
  sections: SeoSection[];
  referencesTitle: string;
  references: string[];
  faqs: SeoFaq[];
  image: string;
  imageAlt: string;
};

export type SeoPage = { path: string; en: SeoEntry; ar: SeoEntry };

const HOME = { label: "Home", href: "/" };
const HOME_AR = { label: "الرئيسية", href: "/" };

export const SEO_PAGES: Record<SeoPageKey, SeoPage> = {
  catalogue: {
    path: "/catalogue",
    en: {
      title: "Hotel Supplies Catalogue Egypt | HotelsVendors",
      description:
        "Browse hotel supplies in Egypt by category: linen, food and beverage, housekeeping, kitchen equipment, tableware and guest amenities. Reviewed references, no published prices.",
      h1: "Hotel supplies catalogue for Egyptian hotels",
      lead:
        "A working catalogue of the products Egyptian hotels buy repeatedly. Browse by category, read the specification that is safe to publish, and send a request into your own purchasing workspace. Prices, stock and vendor identity are never published here.",
      breadcrumb: [HOME, { label: "Catalogue" }],
      sections: [
        {
          heading: "What the catalogue covers",
          paragraphs: [
            "The catalogue organises reviewed product references into the groups purchasing teams actually use: linen, food and beverage, housekeeping, kitchen equipment, tableware, guest amenities, furniture, packaging and disposables, maintenance and engineering, and pool and outdoor. Each reference keeps a stable public identifier so a request can point to the exact item without exposing a commercial record.",
            "Every entry is a reference, not an offer. A photograph shows the product as supplied; it does not confirm current availability, a price, or a binding term. That boundary is deliberate. Hotels get a reliable starting point, while suppliers keep their commercial data inside a controlled exchange.",
          ],
        },
        {
          heading: "How a request works",
          paragraphs: [
            "Select a category, then open a reference to see the specification that is safe to publish. From there a hotel adds the item to a structured requirement inside its workspace. The requirement carries quantity, delivery location and required documentation, so a supplier can answer with terms that match the real need.",
            "Nothing is priced in public. Responses arrive against the hotel's own approval path and are retained with receiving evidence. That keeps the record defensible for finance teams and avoids the stale price lists that make offline sourcing hard to audit.",
          ],
        },
        {
          heading: "Using the catalogue for planning",
          paragraphs: [
            "Procurement teams use the catalogue to build seasonal lists, check that a specification exists before a tender, and shorten the gap between a guest-facing need and a purchase request. These are the main routes into the catalogue.",
          ],
          bullets: [
            "Bed linen, towels, robes and bath mats",
            "Food, beverages and pantry staples",
            "Cleaning chemicals, tissue and housekeeping tools",
            "Kitchen equipment and tableware",
            "Guest amenities and packaging",
            "Furniture, engineering spares and outdoor equipment",
          ],
        },
      ],
      referencesTitle: "Browse by category",
      references: [
        "Hotel linen and bed products",
        "Food and beverage supplies",
        "Housekeeping and cleaning",
        "Kitchen equipment",
        "Tableware",
        "Guest amenities",
        "Packaging and disposables",
        "Furniture and engineering",
      ],
      faqs: [
        {
          question: "Are prices published in the hotel supplies catalogue?",
          answer:
            "No. The catalogue publishes product references and safe specifications only. Prices, discounts and commercial terms are exchanged inside a hotel workspace after a structured requirement has been raised.",
        },
        {
          question: "Can I see current stock levels?",
          answer:
            "No. Availability changes constantly and is not published here. A hotel states the quantity it needs in its requirement, and the supplier confirms what can be supplied against that request.",
        },
        {
          question: "Does the catalogue name the supplier behind a product?",
          answer:
            "No. Supplier identity is private commercial data. It is revealed only in the controlled part of the workflow, after the buyer has an authorised requirement.",
        },
        {
          question: "How does a supplier join the network?",
          answer:
            "Suppliers register through the supplier onboarding flow, where their business details are reviewed before any product reference can be considered for publication.",
        },
      ],
      image: "/category-guest-supplies.webp",
      imageAlt: "Hotel guest supplies arranged for a hospitality catalogue",
    },
    ar: {
      title: "كتالوج مستلزمات الفنادق في مصر | HotelsVendors",
      description:
        "تصفح مستلزمات الفنادق في مصر حسب الفئة: المفروشات والكتان، الأغذية والمشروبات، التنظيف، معدات المطابخ، أدوات المائدة ومستلزمات الضيوف. مراجع منتجات دون أسعار معلنة.",
      h1: "كتالوج مستلزمات الفنادق في مصر",
      lead:
        "كتالوج عملي للمنتجات التي تشتريها الفنادق المصرية بصورة متكررة. تصفح حسب الفئة، واقرأ المواصفات المسموح بنشرها، ثم أرسل طلبك داخل مساحة المشتريات الخاصة بك. الأسعار والمخزون وهوية المورد لا تُنشر هنا أبداً.",
      breadcrumb: [HOME_AR, { label: "الكتالوج" }],
      sections: [
        {
          heading: "ما الذي يشمله الكتالوج",
          paragraphs: [
            "ينظّم الكتالوج مراجع المنتجات التي تمت مراجعتها في المجموعات التي يستخدمها الفريق الشرائي فعلياً: المفروشات والكتان، الأغذية والمشروبات، التنظيف، معدات المطابخ، أدوات المائدة، مستلزمات الضيوف، الأثاث، التغليف، الصيانة والهندسة، ومعدات المسابح والمناطق الخارجية. لكل مرجع معرّف عام ثابت، بحيث يشير الطلب إلى الصنع الدقيق دون كشف سجل تجاري خاص.",
            "كل مدخل هو مرجع وليس عرضاً. تُظهر الصورة المنتج كما ورد، لكنها لا تؤكد توفراً حالياً أو سعراً أو شرطاً ملزماً. هذا الحد مقصود: فالفنادق تحصل على نقطة بداية موثوقة، والموردون يحتفظون ببياناتهم التجارية داخل تبادل خاضع للرقابة.",
          ],
        },
        {
          heading: "كيف يعمل الطلب",
          paragraphs: [
            "اختر فئة، ثم افتح مرجعاً لترى المواصفات المسموح بنشرها. بعدها يضيف الفندق الصنع إلى طلب منظّم داخل مساحة العمل الخاصة به. يحمل الطلب الكمية وموقع التسليم والمستندات المطلوبة، ليتمكن المورد من الرد بشروط تناسب الاحتياج الحقيقي.",
            "لا تُنشر أي أسعار في العلن. تصل الردود وفق مسار الموافقة الخاص بالفندق، وتُحفظ مع أدلة الاستلام. هذا يجعل السجل قابلاً للدفاع أمام الفرق المالية، ويتجنب قوائم الأسعار القديمة التي يصعب تدقيقها عند الشراء خارج المنصة.",
          ],
        },
        {
          heading: "استخدام الكتالوج للتخطيط",
          paragraphs: [
            "تستخدم فرق المشتريات الكتالوج لبناء قوائم موسمية، والتحقق من وجود مواصفة قبل المناقصة، وتقليل الفجوة بين حاجة الضيف وطلب الشراء. هذه أبرز المداخل إلى الكتالوج.",
          ],
          bullets: [
            "الملاءات والمناشف وأرواب الحمام",
            "الأغذية والمشروبات ومؤون المخازن",
            "مواد التنظيف والمناديل وأدوات التنظيف",
            "معدات المطابخ وأدوات المائدة",
            "مستلزمات الضيوف والتغليف",
            "الأثاث وقطع الغيار ومعدات المناطق الخارجية",
          ],
        },
      ],
      referencesTitle: "تصفح حسب الفئة",
      references: [
        "مفروشات وكتان الفنادق",
        "مستلزمات الأغذية والمشروبات",
        "التنظيف ومواد النظافة",
        "معدات المطابخ",
        "أدوات المائدة",
        "مستلزمات الضيوف",
        "التغليف والمواد المستهلكة",
        "الأثاث والصيانة",
      ],
      faqs: [
        {
          question: "هل تُنشر الأسعار في كتالوج مستلزمات الفنادق؟",
          answer:
            "لا. ينشر الكتالوج مراجع المنتجات والمواصفات المسموح بها فقط. تتبادل الأسعار والخصومات والشروط التجارية داخل مساحة الفندق بعد تقديم طلب منظّم.",
        },
        {
          question: "هل يمكنني الاطلاع على المخزون الحالي؟",
          answer:
            "لا. يتغير التوفر باستمرار ولا يُنشر هنا. يحدد الفندق الكمية المطلوبة في طلبه، ويؤكد المورد ما يمكن توريده مقابل ذلك الطلب.",
        },
        {
          question: "هل يذكر الكتالوج اسم المورد؟",
          answer:
            "لا. هوية المورد بيانات تجارية خاصة، ولا تُكشف إلا في الجزء الخاضع للرقابة من سير العمل بعد أن يكون لدى المشتري طلب معتمد.",
        },
        {
          question: "كيف ينضم المورد إلى الشبكة؟",
          answer:
            "يسجّل الموردون عبر مسار انضمام الموردين، حيث تُراجع بيانات المنشأة قبل أن يُنظر في نشر أي مرجع منتج.",
        },
      ],
      image: "/category-guest-supplies.webp",
      imageAlt: "مستلزمات ضيوف الفندق مرتبة ضمن كتالوج الضيافة",
    },
  },

  company: {
    path: "/company",
    en: {
      title: "Our Company | HotelsVendors Egyptian Hospitality Network",
      description:
        "Learn about HotelsVendors, the Egyptian hospitality network connecting hotels, suppliers, carriers and independent funders around one accountable procurement record.",
      h1: "The company behind the hospitality procurement network",
      lead:
        "HotelsVendors is an Egyptian business network for hospitality procurement. It brings hotel demand, supplier capability, carrier capacity and independent funding into one controlled commercial record rather than a collection of messages and spreadsheets.",
      breadcrumb: [HOME, { label: "Company" }],
      sections: [
        {
          heading: "What we build",
          paragraphs: [
            "The platform is built around a simple problem: a hotel knows what it needs, a supplier knows what it can provide, and the two sides usually meet through fragmented messages, unverified lists and price sheets that age quickly. We replace that with a structured requirement, a reviewed product reference and an approval path that finance can follow.",
            "Hotels use the network to gather demand across properties, compare responses and keep receiving evidence against the same record. Suppliers use it to present capability without publishing private commercial data to the whole market. Carriers and independent funders join at the point where a delivery or a credit decision is actually needed.",
          ],
        },
        {
          heading: "Why Egypt",
          paragraphs: [
            "Hospitality supply in Egypt has a particular shape. Demand concentrates in Cairo and in coastal resort clusters such as Hurghada and Sharm El-Sheikh, while much of the manufacturing base sits in industrial zones outside the cities. Seasonal occupancy makes the timing of orders as important as the unit price.",
            "We build for that reality. The network is organised around Egyptian cities and operating seasons, and it is designed to work with the documentation and invoicing obligations that apply to businesses here. The goal is a defensible local procurement record, not a generic catalogue with local names added.",
          ],
        },
        {
          heading: "How the network is governed",
          paragraphs: [
            "Access is role-based and tenant-scoped. A user belongs to one organisation workspace, and permissions are attached to roles rather than to individuals. Order changes pass through an approval chain based on value and authority, and each decision is written to an audit trail with the state before and after it.",
            "We do not publish supplier identity, stock, prices or binding offers on public pages. Those remain inside the authorised workflow where they belong. Public pages explain the network; they do not replace the commercial conversation.",
          ],
        },
      ],
      referencesTitle: "At a glance",
      references: [
        "Founded by Moataz Mohamed Abdel Ghani",
        "Based in Cairo, Egypt",
        "Built for hotels, suppliers, carriers and funders",
        "Role-based access with audited approvals",
        "Egyptian Tax Authority alignment in the order flow",
      ],
      faqs: [
        {
          question: "Who founded HotelsVendors?",
          answer:
            "The company was founded by Moataz Mohamed Abdel Ghani. The public company page describes the network and how it is governed; it does not publish private commercial records.",
        },
        {
          question: "Is this a conventional marketplace with published prices?",
          answer:
            "No. Product references are public, but prices, stock and supplier identity stay inside the controlled workflow. The network is built around structured requirements and reviewed responses rather than an open price list.",
        },
        {
          question: "Who can join the network?",
          answer:
            "Hotels and hospitality groups, suppliers, transport partners and independent funding partners. Each joins through its own onboarding path with role-specific access.",
        },
        {
          question: "Where is the business based?",
          answer:
            "HotelsVendors is based in Cairo, Egypt, and the network is organised around Egyptian hospitality markets and their operating seasons.",
        },
      ],
      image: "/hero-clean-960.webp",
      imageAlt: "Hotel interior representing the HotelsVendors hospitality network",
    },
    ar: {
      title: "شركتنا | HotelsVendors لشبكة الضيافة المصرية",
      description:
        "تعرّف على HotelsVendors، شبكة الضيافة المصرية التي تربط الفنادق والموردين والناقلين وممولي المستقلين حول سجل مشتريات واحد خاضع للمساءلة.",
      h1: "الشركة وراء شبكة مشتريات الضيافة",
      lead:
        "HotelsVendors شبكة أعمال مصرية مخصصة لمشتريات الضيافة. تجمع طلب الفنادق وقدرات الموردين وسعة النقل والتمويل المستقل في سجل تجاري واحد خاضع للرقابة، بدلاً من رسائل وجداول بيانات متفرقة.",
      breadcrumb: [HOME_AR, { label: "عن الشركة" }],
      sections: [
        {
          heading: "ما الذي نبنيه",
          paragraphs: [
            "بُنيت المنصة حول مشكلة بسيطة: الفندق يعرف ما يحتاجه، والمورد يعرف ما يستطيع توريده، لكن الطرفين يلتقيان عادة عبر رسائل متفرقة وقوائم غير موثقة وصور أسعار تتقادم بسرعة. نستبدل ذلك بطلب منظّم ومرجع منتج تمت مراجعته ومسار موافقة تستطيع الإدارة المالية متابعته.",
            "تستخدم الفنادق الشبكة لتجميع الطلب عبر العقارات، ومقارنة الردود، والاحتفاظ بأدلة الاستلام مقابل السجل نفسه. ويستخدم الموردون الشبكة لعرض قدراتهم دون نشر بيانات تجارية خاصة للسوق بأكمله. وينضم الناقلون والممولون المستقلون عند نقطة الحاجة الفعلية إلى التسليم أو قرار الائتمان.",
          ],
        },
        {
          heading: "لماذا مصر",
          paragraphs: [
            "لإمدادات الضيافة في مصر شكل خاص؛ فالطلب يتركز في القاهرة وفي تجمعات المنتجعات الساحلية مثل الغردقة وشرم الشيخ، في حين تقع قاعدة التصنيع في المناطق الصناعية خارج المدن. ويجعل الموسمية توقيت الطلبات لا أقل أهمية من سعر الوحدة.",
            "نبني لهذا الواقع. تُنظّم الشبكة حول المدن المصرية ومواسم التشغيل، وهي مصممة للعمل مع متطلبات التوثيق والفوترة المفروضة على المنشآت هنا. الهدف سجل مشتريات محلي قابل للدفاع، وليس كتالوجاً عاماً أضيفت إليه أسماء محلية.",
          ],
        },
        {
          heading: "حوكمة الشبكة",
          paragraphs: [
            "الوصول قائم على الأدوار ونطاق المنشأة. ينتمي المستخدم إلى مساحة عمل واحدة، وتُمنح الصلاحيات للأدوار لا للأفراد. تمر تغييرات الطلبات عبر سلسلة موافقة بحسب القيمة والصلاحية، ويُسجّل كل قرار في أثر تدقيق يتضمن الحالة قبل وبعده.",
            "لا ننشر هوية الموردين أو المخزون أو الأسعار أو العروض الملزمة على الصفحات العامة. فتلك تبقى داخل سير العمل المعتمد. الصفحات العامة تشرح الشبكة، ولا تحل محل الحوار التجاري.",
          ],
        },
      ],
      referencesTitle: "نبذة سريعة",
      references: [
        "أسّسها ممتاز محمد عبد الغني",
        "مقرها القاهرة، مصر",
        "مبنية للفنادق والموردين والناقلين والممولين",
        "وصول قائم على الأدوار مع موافقات موثقة",
        "توافق مع الفوترة الإلكترونية لهيئة الضرائب المصرية",
      ],
      faqs: [
        {
          question: "من أسّس HotelsVendors؟",
          answer:
            "أسّس الشركة ممتاز محمد عبد الغني. تشرح الصفحة العامة الشبكة وطريقة حوكمتها، ولا تنشر سجلات تجارية خاصة.",
        },
        {
          question: "هل هذه سوق تقليدية بأسعار معلنة؟",
          answer:
            "لا. مراجع المنتجات عامة، لكن الأسعار والمخزون وهوية المورد تبقى داخل سير العمل الخاضع للرقابة. بُنيت الشبكة حول طلبات منظّمة وردود تمت مراجعتها بدلاً من قائمة أسعار مفتوحة.",
        },
        {
          question: "من يمكنه الانضمام إلى الشبكة؟",
          answer:
            "الفنادق والمجموعات الفندقية والموردون وشركاء النقل والممولون المستقلون. لكل فئة مسار انضمام خاص ووصول بحسب الدور.",
        },
        {
          question: "أين مقر الشركة؟",
          answer:
            "مقر HotelsVendors في القاهرة، مصر، والشبكة منظّمة حول أسواق الضيافة المصرية ومواسم تشغيلها.",
        },
      ],
      image: "/hero-clean-960.webp",
      imageAlt: "داخل فندق يمثل شبكة HotelsVendors للضيافة",
    },
  },

  products: {
    path: "/products",
    en: {
      title: "Hotel Products & Categories Egypt | HotelsVendors",
      description:
        "Explore hotel products by purchasing category: linen, F&B, housekeeping, kitchen, tableware, amenities, furniture, packaging and engineering. Reviewed references, no prices.",
      h1: "Hotel products, organised the way hotels buy",
      lead:
        "Hotels do not buy by catalogue taxonomy; they buy by department and by reorder cycle. This page groups the product areas most often requested across Egyptian properties, with links into the reviewed catalogue for each one.",
      breadcrumb: [HOME, { label: "Products" }],
      sections: [
        {
          heading: "Core product areas",
          paragraphs: [
            "Linen and bed products cover towels, bath mats, robes, flat and fitted sheets, pillowcases and duvet covers. Food and beverage covers coffee, tea, ambient staples, frozen produce, bakery inputs and pantry goods. Housekeeping covers cleaning chemicals, tissue, waste bins and air care. These are the categories that generate the most frequent replenishment requests.",
            "Kitchen equipment, tableware, guest amenities, furniture, packaging and disposables, maintenance and engineering, and pool and outdoor equipment make up the rest of the reviewed range. Each area has its own specification checks, because a wrong size or an incompatible fitting costs more than a delayed delivery.",
          ],
        },
        {
          heading: "From reference to requirement",
          paragraphs: [
            "A product reference is the safe, publishable part of a record. It tells a buyer what the item is and how it is described, without carrying a price, a stock figure or a supplier name. The buyer turns it into a requirement by adding quantity, delivery location and any documentation the property needs.",
            "That split protects both sides. Suppliers do not have to expose commercial terms to competitors, and hotels get a comparable set of responses against a defined request instead of a set of quotes built on different assumptions.",
          ],
        },
        {
          heading: "Choosing the right category",
          paragraphs: [
            "Start with the department that owns the spend. Housekeeping and linen usually sit with executive housekeeping, food and beverage with the chef or F&B controller, and engineering with the chief engineer. Mapping a category to an owner shortens approval because the right person reviews it first.",
          ],
          bullets: [
            "Check the specification before adding a product to a seasonal list",
            "Keep one reference per item so responses stay comparable",
            "State the delivery location, not just the city",
            "Attach required certificates to the requirement, not to a public page",
          ],
        },
      ],
      referencesTitle: "Product areas",
      references: [
        "Linen and bed products",
        "Food and beverage",
        "Housekeeping and cleaning",
        "Kitchen equipment",
        "Tableware and glassware",
        "Guest amenities",
        "Furniture and fixtures",
        "Packaging and disposables",
        "Maintenance and engineering",
        "Pool and outdoor",
      ],
      faqs: [
        {
          question: "Do product pages show a unit price?",
          answer:
            "No. Only specifications that are safe to publish appear on public pages. Unit prices and commercial terms are part of the response inside the hotel workspace.",
        },
        {
          question: "Are these products in stock?",
          answer:
            "Stock is not published. Availability is confirmed for a specific requirement, because a quantity in one city or season says nothing about another.",
        },
        {
          question: "Can I request a product that is not listed?",
          answer:
            "Yes. A hotel can describe the item in its requirement. The catalogue covers common references, but the request workflow is not limited to them.",
        },
        {
          question: "How do suppliers add products?",
          answer:
            "Suppliers join through onboarding and submit items for review. Only references that pass the public disclosure boundary appear on these pages.",
        },
      ],
      image: "/category-engineering-ffe-960.webp",
      imageAlt: "Engineering and FF&E product category for hotel procurement",
    },
    ar: {
      title: "منتجات الفنادق وفئاتها في مصر | HotelsVendors",
      description:
        "استكشف منتجات الفنادق حسب فئة الشراء: المفروشات، الأغذية والمشروبات، التنظيف، المطابخ، أدوات المائدة، مستلزمات الضيوف، الأثاث والتغليف والصيانة. مراجع دون أسعار.",
      h1: "منتجات الفنادق، منظّمة كما تشتريها الفنادق",
      lead:
        "الفنادق لا تشتري حسب تصنيف كتالوج، بل حسب القسم ودورة إعادة الطلب. تجمع هذه الصفحة مجالات المنتجات الأكثر طلباً في العقارات المصرية، مع رابط إلى الكتالوج المراجع لكل مجال.",
      breadcrumb: [HOME_AR, { label: "المنتجات" }],
      sections: [
        {
          heading: "مجالات المنتجات الرئيسية",
          paragraphs: [
            "تشمل المفروشات ومنتجات السرير المناشف وسجاد الحمام وأرواب الحمام والملاءات المسطحة والملاءات المحيطة وأغطية الوسائد وأغطية اللحاف. وتشمل الأغذية والمشروبات القهوة والشاي والمؤون الجافة والفواكه المجمدة ومستلزمات المخبوزات. ويشمل التنظيف مواد التنظيف والمناديل وسلات المهملات والعطور. هذه الفئات أكثر ما يولّد طلبات تكميل متكررة.",
            "وتُكمل معدات المطابخ وأدوات المائدة ومستلزمات الضيوف والأثاث والتغليف والمواد المستهلكة والصيانة والهندسة ومعدات المسابح والمناطق الخارجية بقية المجموعة المراجعة. لكل مجال فحوص مواصفات خاصة، لأن المقاس الخاطئ أو التركيب غير المتوافق يكلف أكثر من تأخر التسليم.",
          ],
        },
        {
          heading: "من المرجع إلى الطلب",
          paragraphs: [
            "مرجع المنتج هو الجزء الآمن القابل للنشر من السجل. يخبر المشتري بماهية الصنع وكيفية وصفه، دون أن يحمل سعراً أو رقماً للمخزون أو اسم مورد. ويحوّل المشتري المرجع إلى طلب بإضافة الكمية وموقع التسليم وأي مستندات يحتاجها العقار.",
            "هذا الفصل يحمي الطرفين. فالموردون لا يضطرون لكشف الشروط التجارية للمنافسين، ويحصل الفندق على ردود قابلة للمقارنة مقابل طلب محدد بدلاً من عروض بُنيت على افتراضات مختلفة.",
          ],
        },
        {
          heading: "اختيار الفئة الصحيحة",
          paragraphs: [
            "ابدأ بالقسم الذي يتحمل المصروف. عادةً ما تتبع المفروشات والتنظيف إدارة الغرف، وتتبع الأغذية والمشروبات الشيف أو مراقب الفندق، وتتبع الصيانة مهندس المنشأة. وربط الفئة بمسؤولها يسرّع الاعتماد لأن الشخص المختص يراجعها أولاً.",
          ],
          bullets: [
            "تحقق من المواصفة قبل إضافة منتج إلى قائمة موسمية",
            "استخدم مرجعاً واحداً لكل صنع كي تبقى الردود قابلة للمقارنة",
            "حدد موقع التسليم ليس المدينة فقط",
            "أرفق الشهادات المطلوبة بالطلب لا بالصفحة العامة",
          ],
        },
      ],
      referencesTitle: "مجالات المنتجات",
      references: [
        "المفروشات ومنتجات السرير",
        "الأغذية والمشروبات",
        "التنظيف ومواد النظافة",
        "معدات المطابخ",
        "أدوات المائدة والأواني الزجاجية",
        "مستلزمات الضيوف",
        "الأثاث والتجهيزات",
        "التغليف والمواد المستهلكة",
        "الصيانة والهندسة",
        "المسابح والمناطق الخارجية",
      ],
      faqs: [
        {
          question: "هل تعرض صفحات المنتجات سعر الوحدة؟",
          answer:
            "لا. تظهر على الصفحات العامة المواصفات الآمنة للنشر فقط. أسعار الوحدة والشروط التجارية ضمن الرد داخل مساحة الفندق.",
        },
        {
          question: "هل هذه المنتجات متوفرة؟",
          answer:
            "المخزون غير منشور. يُأكد التوفر لطلب محدد، لأن الكمية في مدينة أو موسم لا تعني شيئاً لمدينة أو موسم آخر.",
        },
        {
          question: "هل يمكنني طلب منتج غير مدرج؟",
          answer:
            "نعم. يمكن للفندق وصف الصنع في طلبه. الكتالوج يغطي المراجع الشائعة، لكن سير الطلب لا يقتصر عليها.",
        },
        {
          question: "كيف يضيف الموردون المنتجات؟",
          answer:
            "ينضم الموردون عبر مسار الانضمام ويقدمون الأصناف للمراجعة. ولا يظهر في الصفحات العامة إلا المراجع التي تجتاز حد الإفصاح العام.",
        },
      ],
      image: "/category-engineering-ffe-960.webp",
      imageAlt: "فئة منتجات الهندسة والتجهيزات لمشتريات الفنادق",
    },
  },

  suppliersEgypt: {
    path: "/suppliers/egypt",
    en: {
      title: "Hospitality Suppliers in Egypt | HotelsVendors",
      description:
        "Find how hospitality sourcing works in Egypt: Cairo, 6th of October, 10th of Ramadan, Hurghada and Sharm El-Sheikh, with reviewed references and no published prices.",
      h1: "Hospitality suppliers in Egypt",
      lead:
        "Egyptian hospitality sourcing spans industrial zones, city markets and resort clusters that behave very differently. This page explains how HotelsVendors organises that network and what a hotel can expect before it raises a requirement.",
      breadcrumb: [HOME, { label: "Suppliers", href: "/suppliers/registry" }, { label: "Egypt" }],
      sections: [
        {
          heading: "Where the network operates",
          paragraphs: [
            "Cairo is the commercial centre for hotel procurement, with corporate buyers, group purchasing teams and a dense supplier base. The industrial zones around 6th of October City and 10th of Ramadan supply much of the furniture, packaging, chemicals and engineering items that properties reorder. Coastal clusters around Hurghada and Sharm El-Sheikh add a seasonal pattern that changes delivery planning for the whole year.",
            "A buyer does not need to know which factory made an item to use the network. The catalogue groups products by what the hotel buys, not by how the supplier describes itself, which keeps comparisons practical across regions.",
          ],
        },
        {
          heading: "What hotels source",
          paragraphs: [
            "The most frequent requirements cover linen, cleaning consumables, tissue and disposables, coffee and pantry goods, kitchen equipment, tableware, guest amenities and engineering spares. Capital items such as furniture and outdoor equipment appear less often but carry longer approval chains because of their value.",
            "Public pages describe these categories only. Prices, stock and supplier identity stay inside the controlled workflow, where they are attached to a specific requirement rather than to a market-wide listing.",
          ],
        },
        {
          heading: "How supplier review works",
          paragraphs: [
            "Registration collects business details that are checked before a supplier can participate. Product references are reviewed for the public disclosure boundary: no source URL, no contact detail, no price and no commercial attribution. Verification is a legitimacy signal, not a price check or an endorsement of terms.",
            "For buyers, that means the public network is a reliable map of what can be sourced in Egypt, while the actual commercial decision happens against a defined request with a full audit trail.",
          ],
        },
      ],
      referencesTitle: "Coverage across Egypt",
      references: [
        "Cairo hotel suppliers",
        "Hurghada resort suppliers",
        "Sharm El-Sheikh hotel suppliers",
        "6th of October City manufacturing",
        "10th of Ramadan industrial zone",
        "Alexandria hospitality supply",
      ],
      faqs: [
        {
          question: "Which cities does the network cover?",
          answer:
            "The network is organised around Egyptian hospitality markets, with dedicated pages for Cairo, Hurghada and Sharm El-Sheikh, and supply links to the industrial zones that serve them.",
        },
        {
          question: "Are supplier prices and contacts listed here?",
          answer:
            "No. Those are private commercial data. Supplier identity is disclosed only inside the authorised workflow after a hotel raises a requirement.",
        },
        {
          question: "Does verification mean a supplier is approved for credit?",
          answer:
            "No. Verification confirms a real, operating business. Credit and factoring decisions are separate and take place in the controlled funding workflow.",
        },
        {
          question: "How does a supplier register?",
          answer:
            "Through the supplier onboarding path. Business details are reviewed before any product reference can be considered for publication.",
        },
      ],
      image: "/src-albatros-marina-960.webp",
      imageAlt: "Egyptian resort property representing hospitality supply coverage",
    },
    ar: {
      title: "موردو الضيافة في مصر | HotelsVendors",
      description:
        "تعرّف على طريقة توريد الضيافة في مصر: القاهرة، السادس من أكتوبر، العاشر من رمضان، الغردقة وشرم الشيخ، مع مراجع منتجات دون أسعار معلنة.",
      h1: "موردو الضيافة في مصر",
      lead:
        "يمتد توريد الضيافة في مصر بين المناطق الصناعية وأسواق المدن وتجمعات المنتجعات، ولكل منها سلوك مختلف. تشرح هذه الصفحة كيف تنظّم HotelsVendors هذه الشبكة، وما الذي يمكن للفندق توقعه قبل تقديم طلبه.",
      breadcrumb: [HOME_AR, { label: "الموردون", href: "/suppliers/registry" }, { label: "مصر" }],
      sections: [
        {
          heading: "نطاق عمل الشبكة",
          paragraphs: [
            "القاهرة هي المركز التجاري لمشتريات الفنادق، حيث المشترون من الشركات وفرق المشتريات للمجموعات وقاعدة موردين كثيفة. وتورد المناطق الصناعية حول مدينة السادس من أكتوبر والعاشر من رمضان جزءاً كبيراً من الأثاث والتغليف والمواد الكيميائية وقطع الصيانة التي تعيد العقارات طلبها. وتضيف التجمعات الساحلية حول الغردقة وشرم الشيخ نمطاً موسمياً يغيّر تخطيط التسليم على مدى العام.",
            "لا يحتاج المشتري إلى معرفة المصنع الذي أنتج الصنع لاستخدام الشبكة. فالكتالوج يجمع المنتجات حسب ما يشتريه الفندق لا حسب وصف المورد لنفسه، مما يجعل المقارنة عملية بين المناطق.",
          ],
        },
        {
          heading: "ما تشتريه الفنادق",
          paragraphs: [
            "تغطي الطلبات الأكثر تكراراً المفروشات ومواد التنظيف والمناديل والمواد المستهلكة والقهوة ومؤون المخازن ومعدات المطابخ وأدوات المائدة ومستلزمات الضيوف وقطع الصيانة. وتظهر المشتريات الرأسمالية مثل الأثاث ومعدات المناطق الخارجية بوتيرة أقل، لكنها تمر عبر سلاسل موافقة أطول لارتفاع قيمتها.",
            "الصفحات العامة تصف هذه الفئات فقط. أما الأسعار والمخزون وهوية المورد فتبقى داخل سير العمل الخاضع للرقابة، حيث تُرتبط بطلب محدد لا بقائمة سوقية عامة.",
          ],
        },
        {
          heading: "كيف تتم مراجعة الموردين",
          paragraphs: [
            "يجمع التسجيل بيانات المنشأة التي تُتحقق قبل مشاركة المورد. وتُراجع مراجع المنتجات مقابل حد الإفصاح العام: لا رابط مصدر ولا بيانات اتصال ولا سعر ولا نسب تجاري. التحقق إشارة إلى شرعية المنشأة، وليس فحصاً للأسعار أو اعتماداً للشروط.",
            "وهذا يعني للمشتري أن الشبكة العامة خريطة موثوقة لما يمكن توريده في مصر، بينما يحدث القرار التجاري الفعلي مقابل طلب محدد وسجل تدقيق كامل.",
          ],
        },
      ],
      referencesTitle: "التغطية في مصر",
      references: [
        "موردو فنادق القاهرة",
        "موردو منتجعات الغردقة",
        "موردو فنادق شرم الشيخ",
        "صناعة مدينة السادس من أكتوبر",
        "المنطقة الصناعية العاشر من رمضان",
        "إمدادات الضيافة في الإسكندرية",
      ],
      faqs: [
        {
          question: "ما المدن التي تغطيها الشبكة؟",
          answer:
            "تُنظّم الشبكة حول أسواق الضيافة المصرية، مع صفحات مخصصة للقاهرة والغردقة وشرم الشيخ، وروابط توريد إلى المناطق الصناعية التي تخدمها.",
        },
        {
          question: "هل تُعرض أسعار الموردين وبيانات اتصالهم هنا؟",
          answer:
            "لا. هذه بيانات تجارية خاصة، ولا تُكشف هوية المورد إلا داخل سير العمل المعتمد بعد تقديم الفندق لطلبه.",
        },
        {
          question: "هل التحقق يعني موافقة ائتمانية على المورد؟",
          answer:
            "لا. التحقق يؤكد أن المنشأة حقيقية وتعمل فعلاً. أما قرارات الائتمان والتمويل فتتم منفصلة داخل مسار التمويل الخاضع للرقابة.",
        },
        {
          question: "كيف يسجّل المورد؟",
          answer:
            "عبر مسار انضمام الموردين. تُراجع بيانات المنشأة قبل النظر في نشر أي مرجع منتج.",
        },
      ],
      image: "/src-albatros-marina-960.webp",
      imageAlt: "منتجع مصري يمثل تغطية إمدادات الضيافة",
    },
  },

  suppliersCairo: {
    path: "/suppliers/cairo",
    en: {
      title: "Hotel Suppliers in Cairo | HotelsVendors",
      description:
        "Hotel suppliers in Cairo: how procurement teams source linen, F&B, housekeeping and engineering items in the capital, and how requests move through approval.",
      h1: "Hotel suppliers in Cairo",
      lead:
        "Cairo is where most Egyptian hotel groups hold their purchasing and finance teams. Sourcing here is dense and fast-moving, which makes the structure of a request more important than the number of contacts a buyer has.",
      breadcrumb: [HOME, { label: "Suppliers", href: "/suppliers/registry" }, { label: "Cairo" }],
      sections: [
        {
          heading: "Why Cairo matters in hotel sourcing",
          paragraphs: [
            "Cairo combines corporate purchasing, large property portfolios and nearby manufacturing in 6th of October City and 10th of Ramadan. That concentration means a hotel can source most everyday categories within one operating region, but it also means many suppliers compete for the same requirement.",
            "The network keeps that competition comparable. A buyer defines the item, quantity, delivery location and documentation once, and responses are reviewed against the same brief. Nothing is published market-wide, so a supplier's commercial position stays private.",
          ],
        },
        {
          heading: "What buyers source locally",
          paragraphs: [
            "Linen, tissue and disposables, cleaning chemicals, coffee and tea, pantry staples, kitchen equipment, tableware, guest amenities and engineering consumables are the categories most often raised from Cairo properties. Furniture and capital equipment are usually handled with a longer approval chain because of value and lead time.",
            "Public pages show product references and safe specifications only. Stock, unit prices and supplier identity are reserved for the controlled exchange attached to a specific requirement.",
          ],
        },
        {
          heading: "From request to delivery",
          paragraphs: [
            "A purchase request moves through the hotel's authority chain based on its value and the buyer's role. Once authorised, the supplier response and the receiving record are kept together, so finance can reconcile the order without chasing messages. Delivery planning accounts for the property's location in the capital and for any coastal property the group also serves.",
          ],
          bullets: [
            "Define the delivery location at property level",
            "Attach required certificates to the requirement",
            "Keep one reference per item for comparable responses",
            "Review receiving evidence before closing the order",
          ],
        },
      ],
      referencesTitle: "Cairo sourcing routes",
      references: [
        "Cairo hotel linen suppliers",
        "Cairo housekeeping consumables",
        "Cairo food and beverage supply",
        "Kitchen equipment from 6th of October City",
        "Packaging from 10th of Ramadan",
        "Guest amenities and disposables",
      ],
      faqs: [
        {
          question: "Are Cairo supplier prices published?",
          answer:
            "No. Prices and commercial terms are exchanged inside the hotel workspace after a requirement is raised. Public pages list categories and safe specifications only.",
        },
        {
          question: "Can a group source for several Cairo properties at once?",
          answer:
            "Yes. Requirements can be structured for the properties a group operates, with the delivery location recorded at property level so responses remain specific.",
        },
        {
          question: "Does a Cairo supplier also serve coastal resorts?",
          answer:
            "Some do, but coverage is confirmed per requirement. The network does not assume that a supplier serving Cairo can deliver to Hurghada or Sharm El-Sheikh on the same terms.",
        },
        {
          question: "How does a Cairo supplier join?",
          answer:
            "Through the supplier onboarding path, where business details are reviewed before any reference is published.",
        },
      ],
      image: "/hero-clean-960.webp",
      imageAlt: "Cairo hotel interior used to illustrate capital-city sourcing",
    },
    ar: {
      title: "موردو الفنادق في القاهرة | HotelsVendors",
      description:
        "موردو الفنادق في القاهرة: كيف تجري فرق المشتريات توريد المفروشات والأغذية والتنظيف والصيانة في العاصمة، وكيف تمر الطلبات عبر الموافقات.",
      h1: "موردو الفنادق في القاهرة",
      lead:
        "القاهرة هي حيث تحتفظ معظم مجموعات الفنادق المصرية بفرق المشتريات والمالية. التوريد هنا كثيف وسريع، مما يجعل بنية الطلب أهم من عدد جهات الاتصال التي يمتلكها المشتري.",
      breadcrumb: [HOME_AR, { label: "الموردون", href: "/suppliers/registry" }, { label: "القاهرة" }],
      sections: [
        {
          heading: "لماذا تهم القاهرة في توريد الفنادق",
          paragraphs: [
            "تجمع القاهرة المشتريات المؤسسية ومحافظ العقارات الكبيرة والتصنيع القريب في مدينة السادس من أكتوبر والعاشر من رمضان. يسمح هذا التركز للفندق بتوريد معظم الفئات اليومية داخل منطقة تشغيل واحدة، لكنه يعني أيضاً تنافس موردين كثيرين على الطلب نفسه.",
            "تحافظ الشبكة على قابلية هذا التنافس للمقارنة. يحدد المشتري الصنع والكمية وموقع التسليم والمستندات مرة واحدة، وتُراجع الردود مقابل المواصفة ذاتها. ولا يُنشر شيء على مستوى السوق، فتبقى مركزية المورد التجارية خاصة.",
          ],
        },
        {
          heading: "ما الذي يورّده المشترون محلياً",
          paragraphs: [
            "الفئات الأكثر طلباً من عقارات القاهرة هي المفروشات والمناديل والمواد المستهلكة ومواد التنظيف والقهوة والشاي والمؤون ومعدات المطابخ وأدوات المائدة ومستلزمات الضيوف ومواد الصيانة. وتُعامل الأثاث والمشتريات الرأسمالية عادةً بسلسلة موافقة أطول لارتفاع القيمة والمدة.",
            "تعرض الصفحات العامة مراجع المنتجات والمواصفات الآمنة فقط. أما المخزون وأسعار الوحدة وهوية المورد فتُحفظ للتبادل الخاضع للرقابة المرتبط بطلب محدد.",
          ],
        },
        {
          heading: "من الطلب إلى التسليم",
          paragraphs: [
            "يمر طلب الشراء عبر سلسلة الصلاحيات في الفندق وفق قيمته ودور المشتري. وبعد الاعتماد يُحفظ رد المورد وسجل الاستلام معاً، حتى تتمكن المالية من مطابقة الطلب دون البحث في الرسائل. ويراعي تخطيط التسليم موقع العقار في العاصمة وأي عقار ساحلي تخدمه المجموعة.",
          ],
          bullets: [
            "حدد موقع التسليم على مستوى العقار",
            "أرفق الشهادات المطلوبة بالطلب",
            "استخدم مرجعاً واحداً لكل صنع كي تُقارن الردود",
            "راجع أدلة الاستلام قبل إغلاق الطلب",
          ],
        },
      ],
      referencesTitle: "مسارات التوريد في القاهرة",
      references: [
        "موردو مفروشات الفنادق بالقاهرة",
        "مستلزمات التنظيف في القاهرة",
        "توريد الأغذية والمشروبات بالقاهرة",
        "معدات المطابخ من مدينة السادس من أكتوبر",
        "التغليف من العاشر من رمضان",
        "مستلزمات الضيوف والمواد المستهلكة",
      ],
      faqs: [
        {
          question: "هل تُنشر أسعار موردين في القاهرة؟",
          answer:
            "لا. تتبادل الأسعار والشروط التجارية داخل مساحة الفندق بعد تقديم الطلب. وتعرض الصفحات العامة الفئات والمواصفات الآمنة فقط.",
        },
        {
          question: "هل يمكن للمجموعة التوريد لعدة عقارات في القاهرة دفعة واحدة؟",
          answer:
            "نعم. يمكن تنظيم الطلبات للعقارات التي تشغّلها المجموعة، مع تسجيل موقع التسليم على مستوى العقار كي تبقى الردود محددة.",
        },
        {
          question: "هل يخدم مورد القاهرة المنتجعات الساحلية أيضاً؟",
          answer:
            "بعضهم يفعل، لكن التغطية تُؤكد لكل طلب على حدة. لا تفترض الشبكة أن مورداً يخدم القاهرة يستطيع التسليم إلى الغردقة أو شرم الشيخ بالشروط نفسها.",
        },
        {
          question: "كيف ينضم مورد من القاهرة؟",
          answer:
            "عبر مسار انضمام الموردين، حيث تُراجع بيانات المنشأة قبل نشر أي مرجع.",
        },
      ],
      image: "/hero-clean-960.webp",
      imageAlt: "داخل فندق بالقاهرة لتوضيح التوريد في العاصمة",
    },
  },

  suppliersHurghada: {
    path: "/suppliers/hurghada",
    en: {
      title: "Hotel Suppliers in Hurghada | HotelsVendors",
      description:
        "Hurghada hotel and resort sourcing: seasonal demand, coastal delivery planning, linen, F&B, housekeeping and amenities. Reviewed references, no published prices.",
      h1: "Hotel suppliers in Hurghada",
      lead:
        "Hurghada's resort cycle changes the way hotels buy. Occupancy swings, short lead times and a long coastal supply chain make a clear requirement more valuable than a long supplier list.",
      breadcrumb: [HOME, { label: "Suppliers", href: "/suppliers/registry" }, { label: "Hurghada" }],
      sections: [
        {
          heading: "Sourcing for a seasonal resort market",
          paragraphs: [
            "Resorts on the Red Sea coast plan against occupancy curves rather than a flat monthly pace. Linen, towels, amenities, tissue and cleaning consumables peak with guest numbers, while maintenance and engineering items are easier to schedule in quieter periods. A requirement that states the delivery window lets a supplier answer realistically.",
            "The network records the property and the timing, not just the product. That keeps a coastal order distinct from a Cairo order for the same item, because the logistics and the receiving conditions are different.",
          ],
        },
        {
          heading: "Categories most often requested",
          paragraphs: [
            "Housekeeping consumables, bath and bed linen, guest amenities, beverages, pantry staples, pool and outdoor supplies, and engineering spares dominate Hurghada requirements. Capital purchases are less frequent but need longer approval and a clearer delivery plan.",
            "Public pages show only reviewed product references and safe specifications. Prices, stock and supplier identity remain inside the hotel workspace where they can be tied to a dated requirement.",
          ],
        },
        {
          heading: "Planning outside peak season",
          paragraphs: [
            "The quieter months are the right time to review specifications, consolidate recurring items and check which references need a revised description before the next peak. Doing that work early reduces emergency requests when occupancy rises.",
          ],
          bullets: [
            "Group recurring consumables into a single seasonal list",
            "State the delivery window and the property location",
            "Recheck linen and amenity specifications before peak season",
            "Keep receiving evidence against the authorised order",
          ],
        },
      ],
      referencesTitle: "Hurghada supply areas",
      references: [
        "Resort linen and towels",
        "Guest amenities",
        "Housekeeping consumables",
        "Beverages and pantry staples",
        "Pool and outdoor equipment",
        "Maintenance and engineering spares",
      ],
      faqs: [
        {
          question: "Can suppliers outside Hurghada respond to a resort requirement?",
          answer:
            "Yes, if they can meet the stated delivery window. The requirement records location and timing so a supplier only responds when the logistics are realistic.",
        },
        {
          question: "Are seasonal prices published?",
          answer:
            "No. Pricing is part of the controlled response to a specific requirement. Public pages never list a price or a stock figure.",
        },
        {
          question: "How should a resort prepare for peak season?",
          answer:
            "Review specifications and consolidate recurring items in the quieter months, then raise requirements with a clear delivery window before occupancy rises.",
        },
        {
          question: "How does a supplier join the network?",
          answer:
            "Through supplier onboarding, with business details reviewed before any product reference is published.",
        },
      ],
      image: "/src-joudyan-restaurant.webp",
      imageAlt: "Red Sea resort hospitality setting for Hurghada supply guidance",
    },
    ar: {
      title: "موردو الفنادق في الغردقة | HotelsVendors",
      description:
        "توريد فنادق ومنتجعات الغردقة: الطلب الموسمي، تخطيط التسليم الساحلي، المفروشات والأغذية والتنظيف ومستلزمات الضيوف. مراجع دون أسعار معلنة.",
      h1: "موردو الفنادق في الغردقة",
      lead:
        "تغيّر دورة المنتجعات في الغردقة طريقة الشراء. فتذبذب الإشغال وقصر المهل وسلسلة الإمداد الساحلية تجعل الطلب الواضح أهم من قائمة طويلة من الموردين.",
      breadcrumb: [HOME_AR, { label: "الموردون", href: "/suppliers/registry" }, { label: "الغردقة" }],
      sections: [
        {
          heading: "التوريد في سوق منتجعات موسمي",
          paragraphs: [
            "تخطط منتجعات البحر الأحمر وفق منحنيات الإشغال لا وفق وتيرة شهرية ثابتة. تبلغ مستلزمات المفروشات والمناشف ومستلزمات الضيوف والمناديل ومواد التنظيف ذروتها مع عدد النزلاء، بينما يمكن جدولة مواد الصيانة والهندسة في الفترات الهادئة. ويسمح الطلب الذي يحدد نافذة التسليم للمورد بالرد بصورة واقعية.",
            "تسجّل الشبكة العقار والتوقيت وليس المنتج فقط. وهذا يُبقي الطلب الساحلي منفصلاً عن طلب في القاهرة للصنع نفسه، لأن اللوجستيات وظروف الاستلام مختلفة.",
          ],
        },
        {
          heading: "الفئات الأكثر طلباً",
          paragraphs: [
            "تسيطر على طلبات الغردقة مواد التنظيف ومفروشات السرير والحمام ومستلزمات الضيوف والمشروبات ومؤون المخازن ومستلزمات المسابح والمناطق الخارجية وقطع الصيانة. والمشتريات الرأسمالية أقل تكراراً لكنها تحتاج موافقة أطول وخطة تسليم أوضح.",
            "لا تعرض الصفحات العامة إلا مراجع المنتجات والمواصفات الآمنة. وتبقى الأسعار والمخزون وهوية المورد داخل مساحة الفندق حيث يمكن ربطها بطلب مؤرخ.",
          ],
        },
        {
          heading: "التخطيط خارج موسم الذروة",
          paragraphs: [
            "الأشهر الهادئة هي الوقت المناسب لمراجعة المواصفات، وتجميع الأصناف المتكررة، والتحقق من المراجع التي تحتاج وصفاً معدلاً قبل الموسم التالي. إنجاز هذا العمل مبكراً يقلل الطلبات الطارئة عند ارتفاع الإشغال.",
          ],
          bullets: [
            "اجمع المستهلكات المتكررة في قائمة موسمية واحدة",
            "حدد نافذة التسليم وموقع العقار",
            "أعد فحص مواصفات المفروشات ومستلزمات الضيوف قبل الذروة",
            "احتفظ بأدلة الاستلام مقابل الطلب المعتمد",
          ],
        },
      ],
      referencesTitle: "مجالات التوريد في الغردقة",
      references: [
        "مفروشات ومناشف المنتجعات",
        "مستلزمات الضيوف",
        "مواد التنظيف والمستهلكات",
        "المشروبات ومؤون المخازن",
        "معدات المسابح والمناطق الخارجية",
        "قطع الصيانة والهندسة",
      ],
      faqs: [
        {
          question: "هل يمكن لموردين خارج الغردقة الرد على طلب منتجع؟",
          answer:
            "نعم، إذا كانوا قادرين على الالتزام بنافذة التسليم المحددة. يسجّل الطلب الموقع والتوقيت كي يرد المورد فقط عندما تكون اللوجستيات واقعية.",
        },
        {
          question: "هل تُنشر الأسعار الموسمية؟",
          answer:
            "لا. التسعير جزء من الرد الخاضع للرقابة على طلب محدد. ولا تعرض الصفحات العامة سعراً أو رقم مخزون.",
        },
        {
          question: "كيف يستعد المنتجع لموسم الذروة؟",
          answer:
            "براجعة المواصفات وتجميع الأصناف المتكررة في الأشهر الهادئة، ثم تقديم الطلبات بنافذة تسليم واضحة قبل ارتفاع الإشغال.",
        },
        {
          question: "كيف ينضم المورد إلى الشبكة؟",
          answer:
            "عبر مسار انضمام الموردين، مع مراجعة بيانات المنشأة قبل نشر أي مرجع منتج.",
        },
      ],
      image: "/src-joudyan-restaurant.webp",
      imageAlt: "منتجع على البحر الأحمر لتوضيح إرشادات التوريد في الغردقة",
    },
  },

  suppliersSharm: {
    path: "/suppliers/sharm-el-sheikh",
    en: {
      title: "Hotel Suppliers in Sharm El-Sheikh | HotelsVendors",
      description:
        "Sharm El-Sheikh hotel sourcing: resort procurement, coastal clusters, linen, F&B, housekeeping and receiving evidence. Reviewed references, no published prices.",
      h1: "Hotel suppliers in Sharm El-Sheikh",
      lead:
        "Sharm El-Sheikh combines a large resort base with a supply chain that runs through Cairo and the industrial zones. Procurement here depends on timing, documentation and a receiving record that matches the approved order.",
      breadcrumb: [HOME, { label: "Suppliers", href: "/suppliers/registry" }, { label: "Sharm El-Sheikh" }],
      sections: [
        {
          heading: "How resort procurement works",
          paragraphs: [
            "Properties in Sharm El-Sheikh plan around guest seasons and the practical limits of coastal delivery. Recurring consumables are ordered in defined windows, while capital items are approved earlier because lead times are longer. A requirement that states the delivery location and the required documents removes most of the ambiguity from a supplier response.",
            "Group purchasing teams often serve several properties at once. Keeping each property's receiving evidence against the same approved record lets finance reconcile spend without rebuilding the story from messages.",
          ],
        },
        {
          heading: "Category coverage",
          paragraphs: [
            "Bed and bath linen, towels and robes, guest amenities, housekeeping chemicals and tissue, coffee, tea and pantry goods, tableware, pool supplies and engineering consumables are the references most often requested. Supplier responses are attached to the requirement, so no market-wide price list is created.",
            "Public pages describe categories and safe specifications only. They do not name a supplier, publish a stock figure or quote a price.",
          ],
        },
        {
          heading: "Approval and receiving",
          paragraphs: [
            "Order changes follow the hotel's authority chain, with higher-value purchases needing more senior approval. Once delivery is complete, the receiving record is kept with the authorised order and the supplier response. That single trail is what makes a coastal procurement process auditable.",
          ],
          bullets: [
            "Record the property, not only the city, as the delivery location",
            "Attach certificates to the requirement before seeking responses",
            "Follow the authority chain for higher-value items",
            "Close the order only after receiving evidence is recorded",
          ],
        },
      ],
      referencesTitle: "Sharm El-Sheikh supply areas",
      references: [
        "Bed and bath linen",
        "Guest amenities",
        "Housekeeping chemicals and tissue",
        "Coffee, tea and pantry goods",
        "Tableware and glassware",
        "Pool and outdoor supplies",
        "Engineering consumables",
      ],
      faqs: [
        {
          question: "Do coastal suppliers publish delivery prices here?",
          answer:
            "No. Delivery terms are part of the controlled response to a defined requirement. Public pages never carry prices or stock figures.",
        },
        {
          question: "Can a hotel group request for several Sharm properties together?",
          answer:
            "Yes. Requirements can be structured per property within one group, with approvals and receiving evidence kept against the same record.",
        },
        {
          question: "What documents should be attached to a requirement?",
          answer:
            "Whatever the property needs to accept the goods, such as certificates or specifications. These belong in the requirement, not on a public page.",
        },
        {
          question: "How does a supplier join the network?",
          answer:
            "Through supplier onboarding. Business details are reviewed before a product reference can be published.",
        },
      ],
      image: "/src-albatros-marina-960.webp",
      imageAlt: "Sharm El-Sheikh resort setting for hotel supplier guidance",
    },
    ar: {
      title: "موردو الفنادق في شرم الشيخ | HotelsVendors",
      description:
        "توريد فنادق شرم الشيخ: مشتريات المنتجعات، التجمعات الساحلية، المفروشات والأغذية والتنظيف وأدلة الاستلام. مراجع دون أسعار معلنة.",
      h1: "موردو الفنادق في شرم الشيخ",
      lead:
        "تجمع شرم الشيخ قاعدة كبيرة من المنتجعات وسلسلة إمداد تمر عبر القاهرة والمناطق الصناعية. ويعتمد التوريد هنا على التوقيت والتوثيق وسجل استلام يطابق الطلب المعتمد.",
      breadcrumb: [HOME_AR, { label: "الموردون", href: "/suppliers/registry" }, { label: "شرم الشيخ" }],
      sections: [
        {
          heading: "كيف تعمل مشتريات المنتجعات",
          paragraphs: [
            "تخطط العقارات في شرم الشيخ وفق مواسم النزلاء والقيود العملية للتسليم الساحلي. تُطلب المستهلكات المتكررة في نوافذ محددة، بينما تُعتمد المشتريات الرأسمالية مبكراً لطول المدة. والطلب الذي يحدد موقع التسليم والمستندات المطلوبة يزيل معظم الغموض من رد المورد.",
            "وكثيراً ما تخدم فرق المشتريات للمجموعات عدة عقارات في آن واحد. ويُبقي الاحتفاظ بأدلة استلام كل عقار مقابل السجل المعتمد نفسه الإدارة المالية قادرة على مطابقة المصروفات دون إعادة بناء القصة من الرسائل.",
          ],
        },
        {
          heading: "تغطية الفئات",
          paragraphs: [
            "مراجع مفروشات السرير والحمام والمناشف وأرواب الحمام ومستلزمات الضيوف ومواد التنظيف والمناديل والقهوة والشاي ومؤون المخازن وأدوات المائدة ومستلزمات المسابح ومواد الصيانة هي الأكثر طلباً. تُرتبط ردود الموردين بالطلب، فلا تُنشأ قائمة أسعار عامة.",
            "الصفحات العامة تصف الفئات والمواصفات الآمنة فقط. ولا تذكر اسم مورد أو رقم مخزون أو سعراً.",
          ],
        },
        {
          heading: "الاعتماد والاستلام",
          paragraphs: [
            "تتبع تغييرات الطلبات سلسلة الصلاحيات في الفندق، وتحتاج المشتريات الأعلى قيمة إلى موافقة أعلى مستوى. وبعد اكتمال التسليم يُحفظ سجل الاستلام مع الطلب المعتمد ورد المورد. وهذا السجل الموحد هو ما يجعل مشتريات المنطقة الساحلية قابلة للتدقيق.",
          ],
          bullets: [
            "سجّل العقار لا المدينة فقط كموقع للتسليم",
            "أرفق الشهادات بالطلب قبل طلب الردود",
            "اتبع سلسلة الصلاحيات للأصناف الأعلى قيمة",
            "لا تغلق الطلب إلا بعد تسجيل أدلة الاستلام",
          ],
        },
      ],
      referencesTitle: "مجالات التوريد في شرم الشيخ",
      references: [
        "مفروشات السرير والحمام",
        "مستلزمات الضيوف",
        "مواد التنظيف والمناديل",
        "القهوة والشاي ومؤون المخازن",
        "أدوات المائدة والأواني الزجاجية",
        "مستلزمات المسابح والمناطق الخارجية",
        "مواد الصيانة والهندسة",
      ],
      faqs: [
        {
          question: "هل تنشر الموردون الساحليون أسعار التسليم هنا؟",
          answer:
            "لا. شروط التسليم جزء من الرد الخاضع للرقابة على طلب محدد. ولا تحمل الصفحات العامة أسعاراً أو أرقام مخزون.",
        },
        {
          question: "هل يمكن للمجموعة تقديم طلب لعدة عقارات في شرم الشيخ معاً؟",
          answer:
            "نعم. يمكن تنظيم الطلبات لكل عقار داخل المجموعة، مع حفظ الموافقات وأدلة الاستلام مقابل السجل نفسه.",
        },
        {
          question: "ما المستندات التي ترفق بالطلب؟",
          answer:
            "ما يحتاجه العقار لقبول البضائع، مثل الشهادات أو المواصفات. وتُرفق بالطلب لا بالصفحة العامة.",
        },
        {
          question: "كيف ينضم المورد إلى الشبكة؟",
          answer:
            "عبر مسار انضمام الموردين. تُراجع بيانات المنشأة قبل نشر أي مرجع منتج.",
        },
      ],
      image: "/src-albatros-marina-960.webp",
      imageAlt: "منتجع في شرم الشيخ لتوضيح إرشادات موردين الفنادق",
    },
  },

  catalogueLinen: {
    path: "/catalogue/hotel-linen",
    en: {
      title: "Hotel Linen Suppliers Egypt | HotelsVendors",
      description:
        "Hotel linen in Egypt: towels, bath mats, bed sheets, pillowcases, duvet covers and robes. Compare safe specifications and raise a structured requirement.",
      h1: "Hotel linen and bed products for Egyptian hotels",
      lead:
        "Linen is a high-frequency purchase with a long service life, so a small specification error repeats across every room. This page explains the ranges Egyptian hotels source and how to request them without publishing price or supplier data.",
      breadcrumb: [HOME, { label: "Catalogue", href: "/catalogue" }, { label: "Hotel linen" }],
      sections: [
        {
          heading: "The linen range",
          paragraphs: [
            "Bath linen includes bath towels, guest towels, bath mats, beach towels and bathrobes. Bed linen includes flat and fitted sheets, pillowcases, duvet covers and mattress protection. Hotels usually buy these as sets, so the reference needs to state the components and the size clearly rather than rely on a product photograph.",
            "Public references carry only the safe part of the specification: item type, dimensions where published, material where published and a stable catalogue identifier. They never carry a price, a stock count or the name of the business supplying the item.",
          ],
        },
        {
          heading: "Specification checks before a request",
          paragraphs: [
            "Confirm the size against the actual bed and bath configuration, the fabric composition and the expected laundering cycle. A towel that shrinks after the first industrial wash or a fitted sheet that does not match the mattress depth creates cost that no unit price comparison would reveal.",
            "Where a property requires a particular certification or a sample, that requirement belongs in the structured request. Keeping it there means every supplier answers the same brief and the evidence stays with the order.",
          ],
        },
        {
          heading: "How the request is handled",
          paragraphs: [
            "Select a reference, add quantities per property and state the delivery window. The hotel's authority chain approves the requirement, and the supplier response is reviewed against the same specification. Receiving evidence is attached to the order so housekeeping and finance see one record.",
          ],
          bullets: [
            "Bath towels and guest towels",
            "Bath mats and beach towels",
            "Bathrobes",
            "Flat and fitted bed sheets",
            "Pillowcases and duvet covers",
            "Mattress protection",
          ],
        },
      ],
      referencesTitle: "Linen product references",
      references: [
        "Bath towel sets",
        "Bath mats",
        "Beach towels",
        "Bathrobes",
        "Flat bed sheets",
        "Fitted bed sheets",
        "Pillowcases",
        "Duvet covers and mattress protection",
      ],
      faqs: [
        {
          question: "Are linen prices published on this page?",
          answer:
            "No. Prices and discounts are exchanged inside the hotel workspace after a structured requirement is raised.",
        },
        {
          question: "Can I check available stock for a towel size?",
          answer:
            "Availability is confirmed against a specific requirement, not published here. State the size and quantity in the request so the response is accurate.",
        },
        {
          question: "Does the page name the linen supplier?",
          answer:
            "No. Supplier identity is private commercial data and is disclosed only inside the authorised workflow.",
        },
        {
          question: "What should a hotel include in a linen request?",
          answer:
            "Item type, size, material expectations, quantity per property, delivery window and any required certificates or samples.",
        },
      ],
      image: "/category-guest-supplies.webp",
      imageAlt: "Folded hotel linen and towels for Egyptian hotel procurement",
    },
    ar: {
      title: "موردو مفروشات الفنادق في مصر | HotelsVendors",
      description:
        "مفروشات الفنادق في مصر: المناشف وسجاد الحمام والملاءات وأغطية الوسائد وأغطية اللحاف والأرواب. قارن المواصفات الآمنة وقدّم طلباً منظّماً.",
      h1: "مفروشات ومنتجات السرير للفنادق المصرية",
      lead:
        "المفروشات مشترٍ متكرر وعمره طويل، لذا يتكرر أي خطأ بسيط في المواصفة في كل غرفة. تشرح هذه الصفحة المجموعات التي تورّدها الفنادق المصرية وكيفية طلبها دون نشر بيانات أسعار أو موردين.",
      breadcrumb: [HOME_AR, { label: "الكتالوج", href: "/catalogue" }, { label: "مفروشات الفنادق" }],
      sections: [
        {
          heading: "نطاق المفروشات",
          paragraphs: [
            "تشمل مفروشات الحمام المناشف ومناشف الضيوف وسجاد الحمام ومناشف الشاطئ وأرواب الحمام. وتشمل مفروشات السرير الملاءات المسطحة والملاءات المحيطة وأغطية الوسائد وأغطية اللحاف وحماية المراتب. وتشتري الفنادق هذه عادةً كمجموعات، لذلك يجب أن يوضح المرجع المكونات والمقاس بوضوح بدلاً من الاعتماد على صورة المنتج.",
            "تحمل المراجع العامة الجزء الآمن من المواصفة فقط: نوع الصنع والأبعاد عند نشرها والمادة عند نشرها ومعرّف كتالوج ثابت. ولا تحمل سعراً أو عدد مخزون أو اسم المنشأة المورّدة.",
          ],
        },
        {
          heading: "فحوص المواصفات قبل الطلب",
          paragraphs: [
            "تأكد من المقاس مقابل تهيئة السرير والحمام الفعلية، وتركيبة القماش، ودورة الغسيل المتوقعة. فالمنشفة التي تنكمش بعد أول غسيل صناعي أو الملاءة المحيطة التي لا تناسب عمق المرتبة تخلق تكلفة لا تكشفها مقارنة أسعار الوحدة.",
            "وإذا احتاج العقار شهادة معينة أو عينة، فضع ذلك في الطلب المنظّم. بهذا يجيب كل مورد على المواصفة ذاتها، وتبقى الأدلة مرتبطة بالطلب.",
          ],
        },
        {
          heading: "كيف يُعالج الطلب",
          paragraphs: [
            "اختر مرجعاً، وأضف الكميات لكل عقار، وحدد نافذة التسليم. تعتمد سلسلة الصلاحيات في الفندق الطلب، وتُراجع إجابة المورد مقابل المواصفة نفسها. ويُرفق دليل الاستلام بالطلب ليرى التنظيف والإدارة المالية سجلاً واحداً.",
          ],
          bullets: [
            "مناشف الحمام ومناشف الضيوف",
            "سجاد الحمام ومناشف الشاطئ",
            "أرواب الحمام",
            "الملاءات المسطحة والمحيطة",
            "أغطية الوسائد وأغطية اللحاف",
            "حماية المراتب",
          ],
        },
      ],
      referencesTitle: "مراجع منتجات المفروشات",
      references: [
        "مجموعات مناشف الحمام",
        "سجاد الحمام",
        "مناشف الشاطئ",
        "أرواب الحمام",
        "الملاءات المسطحة",
        "الملاءات المحيطة",
        "أغطية الوسائد",
        "أغطية اللحاف وحماية المراتب",
      ],
      faqs: [
        {
          question: "هل تُنشر أسعار المفروشات على هذه الصفحة؟",
          answer:
            "لا. تتبادل الأسعار والخصومات داخل مساحة الفندق بعد تقديم طلب منظّم.",
        },
        {
          question: "هل يمكنني التحقق من مخزون مقاس منشفة؟",
          answer:
            "يُأكد التوفر مقابل طلب محدد لا يُنشر هنا. حدد المقاس والكمية في الطلب كي تكون الإجابة دقيقة.",
        },
        {
          question: "هل تذكر الصفحة اسم مورد المفروشات؟",
          answer:
            "لا. هوية المورد بيانات تجارية خاصة، ولا تكشف إلا داخل سير العمل المعتمد.",
        },
        {
          question: "ماذا يتضمن طلب المفروشات؟",
          answer:
            "نوع الصنع والمقاس والمادة المتوقعة والكمية لكل عقار ونافذة التسليم وأي شهادات أو عينات مطلوبة.",
        },
      ],
      image: "/category-guest-supplies.webp",
      imageAlt: "مفروشات ومناشف فندقية مرتبة لمشتريات الفنادق المصرية",
    },
  },

  catalogueFnb: {
    path: "/catalogue/food-beverage",
    en: {
      title: "Hotel Food & Beverage Suppliers Egypt | HotelsVendors",
      description:
        "Food and beverage supplies for Egyptian hotels: coffee, tea, ambient staples, frozen produce, bakery inputs and pantry goods. Safe specifications, no published prices.",
      h1: "Food and beverage supplies for Egyptian hotels",
      lead:
        "Food and beverage purchasing combines daily replenishment with strict documentation. This page explains the range Egyptian hotels source and how a requirement keeps specifications, responses and receiving evidence together.",
      breadcrumb: [HOME, { label: "Catalogue", href: "/catalogue" }, { label: "Food and beverage" }],
      sections: [
        {
          heading: "The food and beverage range",
          paragraphs: [
            "The range covers coffee and tea, ambient staples and dry goods, frozen fruit and vegetables, dairy and chilled items, bakery inputs, juices and mixes, and pantry consumables. Kitchens buy some of these every day and others on a seasonal cycle, so the reference needs to describe the pack format clearly.",
            "Public pages publish only safe specifications: the item type, the pack description where approved and a stable catalogue identifier. A photograph is a reference, not proof of current availability, price or a binding term.",
          ],
        },
        {
          heading: "Documentation and consistency",
          paragraphs: [
            "A buyer should state the required pack size, storage condition and any certificate the property needs before accepting delivery. Frozen and chilled items in particular need a clear delivery window, because the receiving condition matters as much as the product description.",
            "Keeping those details in the requirement means every supplier answers the same brief. It also keeps the documentation with the order rather than in a separate message thread, which makes later review straightforward.",
          ],
        },
        {
          heading: "How the request works",
          paragraphs: [
            "Select a reference, add quantities per property and set the delivery window. The hotel's approval chain authorises the requirement, and responses are compared against the same specification. Receiving evidence closes the record so finance and the kitchen see the same information.",
          ],
          bullets: [
            "Coffee and tea",
            "Ambient staples and dry goods",
            "Frozen fruit and vegetables",
            "Dairy and chilled items",
            "Bakery inputs",
            "Juices, mixes and pantry consumables",
          ],
        },
      ],
      referencesTitle: "Food and beverage references",
      references: [
        "Coffee and tea",
        "Ambient pantry staples",
        "Frozen fruit and vegetables",
        "Dairy and chilled products",
        "Bakery and pastry inputs",
        "Juices and mixes",
        "Dry goods",
      ],
      faqs: [
        {
          question: "Are food and beverage prices published?",
          answer:
            "No. Prices and commercial terms are exchanged inside the hotel workspace after a requirement is raised.",
        },
        {
          question: "How is cold-chain delivery handled?",
          answer:
            "The requirement states the storage condition and delivery window. The supplier response is reviewed against those conditions, and receiving evidence is recorded with the order.",
        },
        {
          question: "Does the catalogue name the supplier of a food item?",
          answer:
            "No. Supplier identity is private commercial data and is only disclosed in the authorised workflow.",
        },
        {
          question: "Can a hotel request an item that is not listed?",
          answer:
            "Yes. The catalogue covers common references, but a hotel can describe a specific item in its structured requirement.",
        },
      ],
      image: "/src-joudyan-restaurant.webp",
      imageAlt: "Hotel restaurant setting for Egyptian food and beverage procurement",
    },
    ar: {
      title: "موردو الأغذية والمشروبات للفنادق في مصر | HotelsVendors",
      description:
        "مستلزمات الأغذية والمشروبات للفنادق المصرية: القهوة والشاي والمؤون الجافة والفواكه المجمدة ومستلزمات المخبوزات. مواصفات آمنة دون أسعار معلنة.",
      h1: "مستلزمات الأغذية والمشروبات للفنادق المصرية",
      lead:
        "يجمع شراء الأغذية والمشروبات بين التكميل اليومي والتوثيق الصارم. تشرح هذه الصفحة النطاق الذي تورّده الفنادق المصرية وكيف يبقى الطلب جامعاً للمواصفات والردود وأدلة الاستلام.",
      breadcrumb: [HOME_AR, { label: "الكتالوج", href: "/catalogue" }, { label: "الأغذية والمشروبات" }],
      sections: [
        {
          heading: "نطاق الأغذية والمشروبات",
          paragraphs: [
            "يشمل النطاق القهوة والشاي والمؤون الجافة والبضائع الجافة والفواكه والخضروات المجمدة ومنتجات الألبان والمواد المبردة ومستلزمات المخبوزات والعصائر والخلطات والمستهلكات الخاصة بالمخازن. تشتري المطابخ بعضها يومياً وبعضها وفق دورة موسمية، لذا يجب أن يصف المرجع صورة العبوة بوضوح.",
            "تنشر الصفحات العامة المواصفات الآمنة فقط: نوع الصنع ووصف العبوة عند الموافقة ومعرّف كتالوج ثابت. والصورة مرجع وليست دليلاً على توفر حالي أو سعر أو شرط ملزم.",
          ],
        },
        {
          heading: "التوثيق والاتساق",
          paragraphs: [
            "على المشتري تحديد حجم العبوة وظروف التخزين وأي شهادة يحتاجها العقار قبل قبول التسليم. وتحتاج المواد المجمدة والمبردة خاصةً نافذة تسليم واضحة، لأن ظروف الاستلام لا تقل أهمية عن وصف المنتج.",
            "وإبقاء هذه التفاصيل في الطلب يجعل كل مورد يجيب على المواصفة ذاتها. كما يبقي المستندات مع الطلب بدلاً من سلسلة رسائل منفصلة، مما يسهل المراجعة لاحقاً.",
          ],
        },
        {
          heading: "كيف يعمل الطلب",
          paragraphs: [
            "اختر مرجعاً، وأضف الكميات لكل عقار، وحدد نافذة التسليم. تعتمد سلسلة الموافقات في الفندق الطلب، وتُقارن الردود بالمواصفة نفسها. ويُغلق السجل بأدلة الاستلام ليرى المالية والمطبخ المعلومات ذاتها.",
          ],
          bullets: [
            "القهوة والشاي",
            "المؤون الجافة والبضائع الجافة",
            "الفواكه والخضروات المجمدة",
            "منتجات الألبان والمواد المبردة",
            "مستلزمات المخبوزات",
            "العصائر والخلطات والمستهلكات",
          ],
        },
      ],
      referencesTitle: "مراجع الأغذية والمشروبات",
      references: [
        "القهوة والشاي",
        "مؤون المخازن الجافة",
        "الفواكه والخضروات المجمدة",
        "منتجات الألبان والمواد المبردة",
        "مستلزمات المخبوزات والحلويات",
        "العصائر والخلطات",
        "البضائع الجافة",
      ],
      faqs: [
        {
          question: "هل تُنشر أسعار الأغذية والمشروبات؟",
          answer:
            "لا. تتبادل الأسعار والشروط التجارية داخل مساحة الفندق بعد تقديم الطلب.",
        },
        {
          question: "كيف تُعالج زمن التبريد والتسليم؟",
          answer:
            "يحدد الطلب ظروف التخزين ونافذة التسليم. وتُراجع إجابة المورد مقابل تلك الظروف، ويُسجّل دليل الاستلام مع الطلب.",
        },
        {
          question: "هل يذكر الكتالوج اسم مورد المادة الغذائية؟",
          answer:
            "لا. هوية المورد بيانات تجارية خاصة، ولا تكشف إلا داخل سير العمل المعتمد.",
        },
        {
          question: "هل يمكن للفندق طلب صنع غير مدرج؟",
          answer:
            "نعم. الكتالوج يغطي المراجع الشائعة، لكن للفندق أن يصف صنعاً محدداً في طلبه المنظّم.",
        },
      ],
      image: "/src-joudyan-restaurant.webp",
      imageAlt: "مطعم فندقي لتوضيح مشتريات الأغذية والمشروبات في مصر",
    },
  },
};

export const SEO_PAGE_KEYS = Object.keys(SEO_PAGES) as SeoPageKey[];

export function seoPath(key: SeoPageKey, locale: Locale): string {
  const path = SEO_PAGES[key].path;
  if (locale === "en") return path;
  return `/ar${path}`;
}

export function seoEntry(key: SeoPageKey, locale: Locale): SeoEntry {
  return SEO_PAGES[key][locale];
}

/**
 * Page-level metadata for the authored landing pages. The title is absolute so
 * the root template cannot append a second brand name to an already branded
 * title. Alternate locales are declared only because both /ar routes exist.
 */
export function seoPageMetadata(key: SeoPageKey, locale: Locale): Metadata {
  const page = SEO_PAGES[key];
  const entry = page[locale];
  return {
    ...publicPageMetadata(entry.title, entry.description, page.path, {
      locale,
      localized: true,
      image: entry.image,
      imageAlt: entry.imageAlt,
    }),
    title: { absolute: entry.title },
  };
}
