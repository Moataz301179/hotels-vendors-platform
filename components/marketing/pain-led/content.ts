import type { PainLedContent } from "./types";

const closeAllSolutions = {
  label: ["All solutions", "كل الحلول"] as const,
  href: "/solutions",
  variant: "link" as const,
};

export const platformContent: PainLedContent = {
  image: { src: "/hv-workspace-team.webp", alt: ["Procurement team reviewing one commercial record on a laptop in a hotel lobby", "فريق مشتريات يراجع سجلًا تجاريًا واحدًا على حاسوب في بهو فندق"] },
  eyebrow: ["Platform", "المنصة"],
  title: [
    "A purchase breaks where the handoffs stop.",
    "الشراء ينكسر حيث تتوقف التسليمات.",
  ],
  lead: [
    "A requirement lives in a chat, the quote in an inbox, the approval in a phone call, and the delivery evidence on someone's camera roll. HotelsVendors keeps those handoffs on one permissioned record, from the first requirement to the matched invoice.",
    "المتطلب في محادثة، والعرض في بريد، والاعتماد في مكالمة، ودليل التسليم في هاتف أحدهم. تحفظ HotelsVendors هذه التسليمات على سجل واحد مصرح به، من أول متطلب إلى الفاتورة المطابقة.",
  ],
  actions: [
    { label: ["Open a workspace", "افتح مساحة عمل"], href: "/register" },
    { label: ["See the workflow", "شاهد سير العمل"], href: "/walkthrough", variant: "link" },
  ],
  problems: {
    eyebrow: ["Where it breaks", "أين ينكسر"],
    title: ["Four handoffs. Four places to lose the truth.", "أربع تسليمات. وأربع فرص لضياع الحقيقة."],
    items: [
      {
        title: ["The requirement is not the same after the call.", "المتطلب لا يبقى نفسه بعد المكالمة."],
        body: [
          "Quantities change by phone, specifications are clarified in a side conversation, and what the supplier actually answered is no longer what the hotel asked for.",
          "تتغير الكميات هاتفيًا، وتُوضح المواصفات في محادثة جانبية، فلا يصبح ما أجاب عنه المورّد هو ما طلبه الفندق.",
        ],
      },
      {
        title: ["The approval is real, but the evidence is not.", "الاعتماد حقيقي، لكن الدليل ليس كذلك."],
        body: [
          "Someone with authority said yes. Nobody can show which version they approved, what it cost, or whether it changed afterwards.",
          "أحدهم يملك الصلاحية فقال نعم. لكن لا أحد يستطيع أن يثبت أي نسخة اعتمدها، وبكم، وهل تغيرت بعدها.",
        ],
      },
      {
        title: ["The short delivery is discovered at the invoice.", "النقص يُكتشف عند الفاتورة."],
        body: [
          "The dock received less than the order, the note stayed on paper, and the invoice arrives for the full amount with no recorded dispute.",
          "استلم الرصيف أقل من الأمر، وبقيت الملاحظة على ورقة، وتصل الفاتورة بكامل المبلغ دون نزاع مسجل.",
        ],
      },
      {
        title: ["Every party keeps a different copy.", "كل طرف يحتفظ بنسخة مختلفة."],
        body: [
          "The hotel, supplier, carrier and funder each hold part of the story. Reconciling them costs days that the purchase did not have.",
          "الفندق والمورّد والناقل والممول كل منهم يحمل جزءًا من القصة. ومطابقتها تستهلك أيامًا لم تكن في عمر الشراء.",
        ],
      },
    ],
  },
  resolution: {
    eyebrow: ["What changes", "ما الذي يتغير"],
    title: ["One record that moves with the work.", "سجل واحد يتحرك مع العمل."],
    lead: [
      "The record does not replace your process. It makes each handoff attributable to the person and organisation that owns it.",
      "السجل لا يستبدل عمليتك. إنه يجعل كل تسليم منسوبًا إلى الشخص والمؤسسة التي تملكه.",
    ],
    steps: [
      {
        title: ["The hotel writes the requirement once.", "الفندق يكتب المتطلب مرة واحدة."],
        body: [
          "Quantity, specification and delivery need are stated on the record. Every supplier receives the same line, so the comparison is like for like.",
          "تُذكر الكمية والمواصفات وحاجة التسليم على السجل، ويستلم كل مورّد السطر نفسه، فتكون المقارنة على أساس واحد.",
        ],
        owner: ["Hotel", "الفندق"],
      },
      {
        title: ["Suppliers answer the exact line.", "الموردون يجيبون على السطر نفسه."],
        body: [
          "Each response carries price, terms and lead time against the same specification. Private terms stay with the hotel that asked.",
          "كل عرض يحمل السعر والشروط ومدة التوريد على المواصفات نفسها. وتبقى الشروط الخاصة مع الفندق الذي طلب.",
        ],
        owner: ["Supplier", "المورّد"],
      },
      {
        title: ["A named person approves the commitment.", "شخص محدد يعتمد الالتزام."],
        body: [
          "The approver sees the terms that will stand, and the record shows who approved, when, and against which version.",
          "يرى المعتمد الشروط التي ستسري، ويبين السجل من اعتمد ومتى وعلى أي نسخة.",
        ],
        owner: ["Hotel authority", "صلاحية الفندق"],
      },
      {
        title: ["The dock records what actually arrived.", "الرصيف يسجل ما وصل فعلاً."],
        body: [
          "Count, condition and evidence are captured against the order, and a difference is held before the invoice is treated as complete.",
          "يُسجل العدد والحالة والدليل على الأمر، ويُحتجز أي فرق قبل اعتبار الفاتورة مكتملة.",
        ],
        owner: ["Receiving team", "فريق الاستلام"],
      },
      {
        title: ["The invoice closes the record, not a new one.", "الفاتورة تغلق السجل، لا تفتح سجلًا آخر."],
        body: [
          "The cleared e-invoice is matched to the accepted order and the receipt, so the finance conversation starts from evidence.",
          "تُطابق الفاتورة الإلكترونية المعتمدة مع الأمر المقبول والاستلام، فيبدأ حديث المالية من دليل.",
        ],
        owner: ["Finance", "المالية"],
      },
    ],
  },
  boundaries: {
    eyebrow: ["What stays yours", "ما يبقى لك"],
    title: ["The record organises evidence. It does not take decisions.", "السجل ينظم الأدلة، ولا يتخذ القرارات."],
    items: [
      {
        title: ["Approval is human and named.", "الاعتماد بشري وباسم واضح."],
        body: ["Software does not approve a purchase. A person with recorded authority does.", "البرنامج لا يعتمد شراءً. شخص بصلاحية مسجلة هو من يعتمد."],
      },
      {
        title: ["Commercial data stays scoped.", "البيانات التجارية تبقى محددة النطاق."],
        body: ["Each party sees the handoff its role is authorised to own, not another organisation's private terms.", "كل طرف يرى التسليم الذي يملكه دوره، لا شروط مؤسسة أخرى."],
      },
      {
        title: ["Funding stays with the licensed provider.", "التمويل يبقى لدى المزوّد المرخّص."],
        body: ["Credit, pricing and disbursement decisions are made and held outside HotelsVendors.", "قرارات الائتمان والتسعير والصرف تُتخذ وتُحفظ خارج HotelsVendors."],
      },
      {
        title: ["Nothing is claimed before it is live.", "لا ادعاء قبل التشغيل."],
        body: ["A partner or integration is described as live only when the production connection is verified.", "لا يوصف شريك أو تكامل بأنه فعّال إلا بعد التحقق من اتصال الإنتاج."],
      },
    ],
  },
  tools: {
    eyebrow: ["Three tools, three pains", "ثلاث أدوات، ثلاث آلام"],
    title: ["The right tool for the moment the work happens.", "الأداة الصحيحة في لحظة حدوث العمل."],
    lead: ["Each tool answers a specific part of the purchase; they share the same record.", "كل أداة تجيب على جزء محدد من الشراء، وتشترك جميعها في السجل نفسه."],
    items: [
      { name: ["The Solver", "المُحلِّل"], solves: ["Pain: comparing supplier answers by hand, line by line.", "الألم: مقارنة ردود الموردين يدويًا، بندًا ببند."], body: ["Reads the requirement and every supplier response on the same line, then shows where the price, lead time or stock minimum changes the decision. It explains the trade-off; the buyer still chooses.", "يقرأ المتطلب وكل رد مورّد على السطر نفسه، ثم يظهر أين يغيّر السعر أو مدة التوريد أو الحد الأدنى للمخزون القرار. يشرح المقايضة، والمشتري يختار."], cta: { label: ["See how the solver works", "شاهد كيف يعمل المحلل"], href: "/walkthrough", variant: "link" } },
      { name: ["HOVIN on the phone", "HOVIN على الهاتف"], solves: ["Pain: receiving and stock counts happen away from a desk.", "الألم: الاستلام وجرد المخزون يحدثان بعيدًا عن المكتب."], body: ["The storekeeper or chef records what arrived, captures evidence and closes the receipt on the phone, so the dock is not chasing a desktop login.", "يسجل أمين المخزن أو الشيف ما وصل، ويلتقط الدليل، ويغلق الاستلام على الهاتف، فلا يتعطل الرصيف بتسجيل دخول على الحاسوب."], cta: { label: ["See HOVIN", "شاهد HOVIN"], href: "/hovin", variant: "link" } },
      { name: ["Ana on WhatsApp", "آنا على واتساب"], solves: ["Pain: the first request starts in a chat, not a portal.", "الألم: أول طلب يبدأ في محادثة، لا في بوابة."], body: ["Ana starts the onboarding conversation where the team already talks. The structured request still lands on the record, so a chat does not become another folder nobody can audit.", "تبدأ آنا محادثة الإعداد حيث يتحدث الفريق بالفعل، ويصل الطلب المنظم إلى السجل، فلا تتحول المحادثة إلى مجلد لا يمكن مراجعته."], cta: { label: ["Chat with Ana", "تحدث مع آنا"], href: "/whatsapp", variant: "link" } },
    ],
  },
  close: {
    title: ["Start with the purchase you already have.", "ابدأ بالشراء الذي لديك بالفعل."],
    body: ["Create a workspace, record the first requirement, and let the record follow the work.", "أنشئ مساحة عمل، وسجّل أول متطلب، ودع السجل يتبع العمل."],
    actions: [
      { label: ["Open a workspace", "افتح مساحة عمل"], href: "/register" },
      closeAllSolutions,
    ],
  },
};

export const solutionsContent: PainLedContent = {
  image: { src: "/hv-procurement-team.webp", alt: ["Hotel procurement, chef and supplier reviewing supplies in a hotel storeroom", "فريق مشتريات وشيف ومورّد يراجعون توريدات في مخزن فندق"] },
  eyebrow: ["Solutions", "الحلول"],
  title: [
    "The purchase should not die between four inboxes.",
    "يجب ألا تموت عملية الشراء بين أربعة صناديق بريد.",
  ],
  lead: [
    "Hotels, suppliers, carriers and funders each hold a piece of the same purchase. Most of the cost sits in the gaps between them, not inside any one organisation.",
    "الفندق والمورّد والناقل والممول يحمل كل منهم جزءًا من الشراء نفسه. ومعظم التكلفة تقع في الفجوات بينهم، لا داخل أي مؤسسة بمفردها.",
  ],
  problems: {
    eyebrow: ["The gaps", "الفجوات"],
    title: ["Each side sees a different purchase.", "كل طرف يرى شراءً مختلفًا."],
    items: [
      {
        title: ["Hotel", "الفندق"],
        body: [
          "You approve a price you can defend, then discover the delivery did not match it and the invoice did not wait.",
          "تعتمد سعرًا يمكنك الدفاع عنه، ثم تكتشف أن التسليم لم يطابقه وأن الفاتورة لم تنتظر.",
        ],
      },
      {
        title: ["Supplier", "المورّد"],
        body: [
          "You answer an incomplete request, then get compared on price alone against answers written to a different specification.",
          "تجيب طلبًا ناقصًا، ثم تُقارن بالسعر وحده مقابل ردود كُتبت لمواصفات مختلفة.",
        ],
      },
      {
        title: ["Carrier", "الناقل"],
        body: [
          "The movement is arranged by phone, the dock does not know what changed, and the shortage has no named owner.",
          "تُرتّب الشحنة هاتفيًا، ولا يعرف الرصيف ما تغير، ويصبح النقص بلا مسؤول محدد.",
        ],
      },
      {
        title: ["Funder", "الممول"],
        body: [
          "The file arrives without a complete evidence trail, so underwriting begins with follow-up instead of a decision.",
          "يصل الملف دون مسار أدلة مكتمل، فيبدأ تقييم المخاطر بالمتابعة بدل القرار.",
        ],
      },
    ],
  },
  resolution: {
    eyebrow: ["One network", "شبكة واحدة"],
    title: ["Shared context. Separate authority.", "سياق مشترك. وصلاحيات منفصلة."],
    lead: [
      "The network connects the handoffs without handing any party someone else's decision rights.",
      "تربط الشبكة التسليمات دون أن تمنح أي طرف صلاحيات قرار طرف آخر.",
    ],
    steps: [
      { title: ["For hotels", "للفنادق"], body: ["Keep requirement, quote, approval, order and receiving evidence on one record.", "احفظ المتطلب والعرض والاعتماد والأمر ودليل الاستلام على سجل واحد."], owner: ["Open", "افتح"] },
      { title: ["For suppliers", "للموردين"], body: ["Answer the allocated line and keep your commercial terms with the hotel that asked.", "أجب على البند المسند واحفظ شروطك التجارية مع الفندق الذي طلب."], owner: ["Open", "افتح"] },
      { title: ["For carriers", "للناقلين"], body: ["Accept an assigned movement and record the handoff the dock can see.", "اقبل شحنة مسندة وسجّل تسليمًا يراه الرصيف."], owner: ["Open", "افتح"] },
      { title: ["For funders", "للممولين"], body: ["Review consented evidence while every credit and disbursement decision stays with you.", "راجع الأدلة المصرح بها بينما يبقى كل قرار ائتمان وصرف لديك."], owner: ["Open", "افتح"] },
    ],
  },
  boundaries: {
    eyebrow: ["Boundaries", "الحدود"],
    title: ["What no role can do.", "ما لا يستطيع أي طرف فعله."],
    items: [
      { title: ["No invented supplier result.", "لا نتيجة مورّد مختلقة."], body: ["A supplier appears because the hotel allocated the requirement to it.", "المورّد يظهر لأن الفندق خصص له المتطلب."] },
      { title: ["No approval by software.", "لا اعتماد من البرنامج."], body: ["The approver is a person named on the record.", "المعتمد شخص مذكور على السجل."] },
      { title: ["No financing decision.", "لا قرار تمويل."], body: ["Credit and disbursement stay with the licensed provider.", "الائتمان والصرف يبقيان لدى المزوّد المرخّص."] },
      { title: ["No silent edits.", "لا تعديل صامت."], body: ["Every change carries who made it and when.", "كل تغيير يحمل من أجراه ووقته."] },
    ],
  },
  tools: {
    eyebrow: ["Built around the work", "مبني حول العمل"],
    title: ["Each side gets the surface it actually uses.", "كل طرف يحصل على السطح الذي يستخدمه فعلاً."],
    lead: ["The record is shared; the way each role reaches it is not.", "السجل مشترك، لكن الطريقة التي يصل بها كل دور إليه ليست كذلك."],
    items: [
      { name: ["For buyers", "للمشترين"], solves: ["Pain: approvals and comparisons live in different tools.", "الألم: الاعتمادات والمقارنات تعيش في أدوات مختلفة."], body: ["The web workspace holds the requirement, the solver's comparison and the approval, so finance sees the version that was approved.", "تحفظ مساحة الويب المتطلب ومقارنة المحلل والاعتماد، فترى المالية النسخة التي اعتُمدت."] },
      { name: ["For the dock and storekeeper", "للرصيف وأمين المخزن"], solves: ["Pain: receiving is a paper note that finance never sees.", "الألم: الاستلام ملاحظة ورقية لا تراها المالية."], body: ["HOVIN captures the count and the evidence at the moment of delivery and closes the receipt against the order.", "يلتقط HOVIN العدد والدليل لحظة التسليم ويغلق الاستلام على الأمر."] },
      { name: ["For suppliers and partners", "للموردين والشركاء"], solves: ["Pain: public price threads and unclear access.", "الألم: سلاسل أسعار علنية ووصول غير واضح."], body: ["Suppliers answer the allocated line; carriers and funders get scoped portals with their own decision authority.", "يجيب الموردون على البند المسند، ويحصل الناقلون والممولون على بوابات محددة النطاق بصلاحية قرارهم."] },
    ],
  },
  close: {
    title: ["Start with the job you own.", "ابدأ بالمهمة التي تملكها."],
    body: ["Choose the side of the record that matches your work.", "اختر جانب السجل الذي يطابق عملك."],
    actions: [
      { label: ["For hotels", "للفنادق"], href: "/solutions/hotels" },
      { label: ["For suppliers", "للموردين"], href: "/solutions/suppliers", variant: "link" },
      { label: ["For funders", "للممولين"], href: "/solutions/funders", variant: "link" },
    ],
  },
};

export const hotelsContent: PainLedContent = {
  image: { src: "/src-albatros-entrance.webp", alt: ["Egyptian resort hotel entrance at dusk", "مدخل منتجع فندقي مصري عند الغروب"] },
  eyebrow: ["Solutions · Hotels", "الحلول · الفنادق"],
  title: [
    "You find the problem after the invoice arrives.",
    "تكتشف المشكلة بعد وصول الفاتورة.",
  ],
  lead: [
    "A quoted price is not the contract rate. A full invoice does not prove a full delivery. HotelsVendors keeps the requirement, quote, approval, order and receiving evidence together, so the difference is visible before money is committed.",
    "سعر العرض ليس سعر العقد، والفاتورة الكاملة لا تثبت التسليم الكامل. تحفظ HotelsVendors المتطلب والعرض والاعتماد والأمر ودليل الاستلام معًا، فيظهر الفرق قبل الالتزام بالمال.",
  ],
  actions: [
    { label: ["Create a hotel workspace", "أنشئ مساحة فندق"], href: "/hotels/signup" },
    { label: ["See the workflow", "شاهد سير العمل"], href: "/walkthrough", variant: "link" },
  ],
  problems: {
    eyebrow: ["The daily reality", "الواقع اليومي"],
    title: ["Three failures that repeat in every property.", "ثلاثة أعطال تتكرر في كل فندق."],
    items: [
      { title: ["The quote and the contract rate drift apart.", "سعر العرض وسعر العقد يفترقان."], body: ["The approved number lives in one thread, the supplier confirms another by phone, and the order is issued on neither.", "الرقم المعتمد في محادثة، ويؤكد المورّد رقمًا آخر هاتفيًا، ويصدر الأمر على غيرهما."] },
      { title: ["Approval happens without a record.", "الاعتماد يحدث دون سجل."], body: ["The right person approved, but nobody can prove which specification or total they saw.", "اعتمد الشخص الصحيح، لكن لا أحد يستطيع إثبات أي مواصفات أو إجمالي رآه."] },
      { title: ["The invoice is complete before receiving is.", "الفاتورة تكتمل قبل الاستلام."], body: ["The dock is still reconciling a shortage when finance is asked to process the full amount.", "الرصيف لا يزال يطابق نقصًا عندما يُطلب من المالية معالجة المبلغ الكامل."] },
    ],
  },
  resolution: {
    eyebrow: ["What you get", "ما تحصل عليه"],
    title: ["The purchase stays one record.", "الشراء يبقى سجلًا واحدًا."],
    steps: [
      { title: ["Specification first", "المواصفات أولًا"], body: ["State quantity, specification and delivery need once, and send the same line to every eligible supplier.", "اذكر الكمية والمواصفات وحاجة التسليم مرة واحدة، وأرسل السطر نفسه لكل مورّد مؤهل."], owner: ["Hotel", "الفندق"] },
      { title: ["Compare like for like", "قارن على أساس واحد"], body: ["Supplier answers sit against the same specification, with price, terms and lead time visible together.", "تقع ردود الموردين على المواصفات نفسها، ويظهر السعر والشروط ومدة التوريد معًا."], owner: ["Hotel", "الفندق"] },
      { title: ["Approve the version that stands", "اعتمد النسخة التي ستسري"], body: ["The named approver acts on the record, and changes after approval stay visible.", "يتصرف المعتمد المحدد على السجل، وتبقى التغييرات بعد الاعتماد ظاهرة."], owner: ["Named approver", "المعتمد المحدد"] },
      { title: ["Receive before you pay", "استلم قبل أن تدفع"], body: ["Count, condition and evidence are recorded against the order, and differences are held from settlement.", "يُسجل العدد والحالة والدليل على الأمر، وتُحتجز الفروق عن التسوية."], owner: ["Receiving team", "فريق الاستلام"] },
    ],
  },
  boundaries: {
    eyebrow: ["Honest scope", "نطاق صادق"],
    title: ["What the product does today.", "ما يفعله المنتج اليوم."],
    items: [
      { title: ["Purchases you already recorded", "المشتريات التي سجلتها بالفعل"], body: ["Combined demand reflects your own organisation's recorded purchases. Cross-organisation committed buying rounds are not available yet.", "الطلب المجمع يعكس مشتريات مؤسستك المسجلة. جولات الشراء الملتزم بها بين المؤسسات ليست متاحة بعد."] },
      { title: ["Access follows your organisation", "الوصول يتبع مؤسستك"], body: ["Each property sees what its role allows, and nothing is shared across organisations without a grant.", "كل فندق يرى ما يسمح به دوره، ولا يُشارك شيء بين المؤسسات دون تفويض."] },
      { title: ["Approval is never automatic", "الاعتماد ليس تلقائيًا أبدًا"], body: ["The approver is a person named on the record, not a threshold.", "المعتمد شخص مذكور على السجل، وليس حدًا رقميًا."] },
      { title: ["No unverified claim", "لا ادعاء غير متحقق"], body: ["Savings are called potential, quoted or realised only when the record can prove which.", "الوفورات توصف بأنها محتملة أو معروضة أو محققة فقط عندما يثبت السجل ذلك."] },
    ],
  },
  tools: {
    eyebrow: ["The tools that help you", "الأدوات التي تساعدك"],
    title: ["From a need in the kitchen to a closed receipt.", "من حاجة في المطبخ إلى استلام مغلق."],
    lead: ["Three surfaces, one purchase — each built for where the work actually happens.", "ثلاثة أسطح، وشراء واحد، كل منها مبني حيث يحدث العمل فعلاً."],
    items: [
      { name: ["The Solver", "المُحلِّل"], solves: ["Pain: supplier answers are hard to compare fairly.", "الألم: يصعب مقارنة ردود الموردين بعدالة."], body: ["Shows the trade-off between price, lead time and stock on the same line, then leaves the choice with your approver.", "يظهر المقايضة بين السعر ومدة التوريد والمخزون على السطر نفسه، ثم يترك الاختيار لمعتمدك."] },
      { name: ["HOVIN for receiving", "HOVIN للاستلام"], solves: ["Pain: the storekeeper records deliveries away from a desk.", "الألم: أمين المخزن يسجل التسليمات بعيدًا عن المكتب."], body: ["Records counts, photos and cold-chain readings on the phone, and flags a shortage before the invoice is paid.", "يسجل الأعداد والصور وقراءات سلسلة التبريد على الهاتف، ويشير إلى النقص قبل دفع الفاتورة."] },
      { name: ["Ana on WhatsApp", "آنا على واتساب"], solves: ["Pain: a quick request starts as a voice note or chat.", "الألم: الطلب السريع يبدأ كرسالة صوتية أو محادثة."], body: ["Turns the first message into a structured requirement that lands on the record, not into another unread thread.", "يحول أول رسالة إلى متطلب منظم يصل إلى السجل، لا إلى محادثة أخرى غير مقروءة."] },
    ],
  },
  close: {
    title: ["Start with what you already bought.", "ابدأ بما اشتريته بالفعل."],
    body: ["Create the workspace, add the properties you run, and record the first requirement.", "أنشئ المساحة، وأضف الفنادق التي تديرها، وسجّل أول متطلب."],
    actions: [
      { label: ["Create hotel workspace", "إنشاء مساحة فندق"], href: "/hotels/signup" },
      closeAllSolutions,
    ],
  },
};

export const suppliersContent: PainLedContent = {
  image: { src: "/hero/source/linen-store.jpeg", alt: ["Linen and housekeeping supplies stocked for hotel orders", "مفروشات ومستلزمات تدبير فندقي مخزنة لطلبات الفنادق"] },
  eyebrow: ["Solutions · Suppliers", "الحلول · الموردون"],
  title: [
    "You quote blind, then compete on price alone.",
    "تعرض دون وضوح، ثم تنافس بالسعر وحده.",
  ],
  lead: [
    "Incomplete specifications waste a quote. A public price thread gives your terms to every competitor. HotelsVendors gives you the allocated line, keeps your answer with the hotel that asked, and records what was ordered.",
    "المواصفات الناقصة تهدر العرض، وسلسلة الأسعار العلنية تكشف شروطك لكل منافس. تمنحك HotelsVendors البند المسند، وتحفظ ردك مع الفندق الذي طلب، وتسجل ما تم شراؤه.",
  ],
  actions: [
    { label: ["Create a supplier workspace", "أنشئ مساحة مورّد"], href: "/suppliers/signup" },
  ],
  problems: {
    eyebrow: ["The daily reality", "الواقع اليومي"],
    title: ["The work arrives broken.", "العمل يصل ناقصًا."],
    items: [
      { title: ["The request is missing the specification.", "الطلب ينقصه المواصفات."], body: ["You price a guess, then discover the buyer compared it against a supplier who priced a different product.", "تسعّر تخمينًا، ثم تكتشف أن المشتري قارنه بمورّد سعّر منتجًا آخر."] },
      { title: ["Your terms become public.", "شروطك تصبح علنية."], body: ["A price thread exposes your commercial position to every competitor on the same request.", "سلسلة أسعار علنية تكشف موقفك التجاري لكل منافس على الطلب نفسه."] },
      { title: ["The order never matches the quote.", "الأمر لا يطابق العرض."], body: ["What was ordered, what was delivered and what is being paid drift apart, and the supplier carries the dispute.", "ما طُلب وما سُلّم وما يُدفع يفترق، ويتحمل المورّد النزاع."] },
    ],
  },
  resolution: {
    eyebrow: ["What you get", "ما تحصل عليه"],
    title: ["Answer the line that was written for you.", "أجب على السطر المكتوب لك."],
    steps: [
      { title: ["Complete your operating profile", "أكمل ملفك التشغيلي"], body: ["State what you supply, where you deliver and how you operate.", "اذكر ما تورده وأين تسلّم وكيف تعمل."], owner: ["Supplier", "المورّد"] },
      { title: ["Publish items for review", "انشر البنود للمراجعة"], body: ["Eligible catalogue items are checked before they appear anywhere.", "تُراجع بنود الكتالوج المؤهلة قبل أن تظهر في أي مكان."], owner: ["Supplier", "المورّد"] },
      { title: ["Respond to assigned requests", "أجب الطلبات المسندة"], body: ["You see the requests allocated to your account, with the exact quantity and specification.", "ترى الطلبات المخصصة لحسابك، بالكمية والمواصفات الدقيقتين."], owner: ["Supplier", "المورّد"] },
      { title: ["Keep your terms private", "احفظ شروطك خاصة"], body: ["Your answer stays with the hotel that asked; other hotels and other customers see nothing.", "يبقى ردك مع الفندق الذي طلب، ولا ترى فنادق أخرى أو عملاء آخرون شيئًا."], owner: ["Hotel", "الفندق"] },
    ],
  },
  boundaries: {
    eyebrow: ["Honest scope", "نطاق صادق"],
    title: ["What registration does not do.", "ما لا يفعله التسجيل."],
    items: [
      { title: ["Signing up is not a listing", "التسجيل ليس إدراجًا"], body: ["Registration starts a review. Catalogue items are reviewed before they appear.", "التسجيل يبدأ مراجعة، وتُراجع بنود الكتالوج قبل ظهورها."] },
      { title: ["No access without assignment", "لا وصول دون إسناد"], body: ["You see the requests allocated to your account, not the whole market.", "ترى الطلبات المخصصة لحسابك، لا السوق كله."] },
      { title: ["No visibility into other terms", "لا اطلاع على شروط الآخرين"], body: ["Your prices stay with the hotel that asked.", "أسعارك تبقى مع الفندق الذي طلب."] },
      { title: ["Nothing is promised by registering", "لا وعود بمجرد التسجيل"], body: ["Registration does not guarantee demand, orders or a place on a shortlist.", "التسجيل لا يضمن طلبًا أو أوامر أو مكانًا في قائمة مختصرة."] },
    ],
  },
  tools: {
    eyebrow: ["Where you meet the buyer", "أين تقابل المشتري"],
    title: ["Answer where the request reaches you.", "أجب حيث يصل إليك الطلب."],
    items: [
      { name: ["Assigned RFQ", "طلب عرض مسند"], solves: ["Pain: you are compared on price against a different specification.", "الألم: تُقارن بالسعر مقابل مواصفات مختلفة."], body: ["You receive the exact line the hotel wrote, and your answer is compared against that same line.", "تستلم السطر الذي كتبه الفندق بالضبط، ويُقارن ردك على السطر نفسه."] },
      { name: ["Private terms", "شروط خاصة"], solves: ["Pain: a public thread exposes your commercial position.", "الألم: محادثة علنية تكشف موقفك التجاري."], body: ["Your prices stay with the hotel that asked; other buyers see nothing.", "تبقى أسعارك مع الفندق الذي طلب، ولا يرى المشترون الآخرون شيئًا."] },
      { name: ["Ana on WhatsApp", "آنا على واتساب"], solves: ["Pain: profile and catalogue setup feels like paperwork.", "الألم: إعداد الملف والكتالوج يبدو كأعمال ورقية."], body: ["Ana starts the supplier conversation in WhatsApp and carries the answers into the profile, so setup is not a form to conquer.", "تبدأ آنا محادثة المورّد على واتساب وتحمل الإجابات إلى الملف، فلا يكون الإعداد نموذجًا يجب التغلب عليه."] },
    ],
  },
  close: {
    title: ["Bring the catalogue you already have.", "ابدأ بالكتالوج الذي لديك."],
    body: ["Create the supplier workspace, describe what you supply, and answer the first assigned request on the record.", "أنشئ مساحة المورّد، وصف ما تورده، وأجب أول طلب مسند على السجل."],
    actions: [
      { label: ["Create supplier workspace", "إنشاء مساحة مورّد"], href: "/suppliers/signup" },
      closeAllSolutions,
    ],
  },
};

export const carriersContent: PainLedContent = {
  image: { src: "/hero-entrance.jpg", alt: ["Hotel entrance at night where supplier deliveries arrive", "مدخل فندق ليلًا تصل إليه توريدات الموردين"] },
  eyebrow: ["Solutions · Carriers", "الحلول · الناقلون"],
  title: [
    "The delivery is arranged by phone and proven by nobody.",
    "التسليم يُرتّب هاتفيًا ولا يثبته أحد.",
  ],
  lead: [
    "Verified carriers accept assigned movements, record the handoff, and give the dock a delivery code. Receiving and payment authority stay with the hotel.",
    "الناقلون الموثقون يقبلون الشحنات المسندة، ويسجلون التسليم، ويمنحون الرصيف رمز تسليم. وتبقى سلطة الاستلام والدفع للفندق.",
  ],
  actions: [
    { label: ["Partner enquiry", "استفسار شراكة"], href: "mailto:support@hotelsvendors.com" },
  ],
  problems: {
    eyebrow: ["Where it breaks", "أين ينكسر"],
    title: ["A movement nobody can reconstruct.", "شحنة لا يمكن إعادة تركيبها."],
    items: [
      { title: ["The dock cannot tell what changed.", "الرصيف لا يعرف ما تغير."], body: ["Pickup slips, a changed vehicle and a new delivery time all live in separate phone calls.", "إيصالات تحميل، ومركبة تغيرت، وموعد تسليم جديد، كلها في مكالمات منفصلة."] },
      { title: ["The shortage has no owner.", "النقص بلا مسؤول."], body: ["When fewer units arrive, the carrier, the supplier and the dock each describe a different handoff.", "عندما تصل وحدات أقل، يصف الناقل والمورّد والرصيف كل منهم تسليمًا مختلفًا."] },
      { title: ["The proof is a photo on someone's phone.", "الدليل صورة على هاتف أحدهم."], body: ["There is no record that ties the delivery to the order, the count and the person who signed.", "لا يوجد سجل يربط التسليم بالأمر والعدد والشخص الذي وقع."] },
    ],
  },
  resolution: {
    eyebrow: ["What you get", "ما تحصل عليه"],
    title: ["Assigned work, recorded once.", "عمل مسند، مسجل مرة واحدة."],
    steps: [
      { title: ["Accept or decline the assignment", "اقبل الإسناد أو اعتذر"], body: ["You see the movement a hotel allocated to you, not an open board of unclaimed jobs.", "ترى الشحنة التي خصصها لك فندق، لا سوقًا مفتوحًا لشحنات غير مسندة."], owner: ["Carrier", "الناقل"] },
      { title: ["Record each status", "سجّل كل حالة"], body: ["Scheduled, picked up, in transit and delivered are states on the record, with evidence attached at delivery.", "المجدولة والمحمّلة وفي الطريق والمسلّمة حالات على السجل، مع دليل مرفق عند التسليم."] },
      { title: ["Hand the dock a delivery code", "امنح الرصيف رمز تسليم"], body: ["The receiving team checks the code before it records the count.", "يتحقق فريق الاستلام من الرمز قبل تسجيل العدد."], owner: ["Carrier", "الناقل"] },
      { title: ["Leave receiving with the hotel", "اترك الاستلام للفندق"], body: ["The goods receipt and payment authority are recorded by the hotel, not by the carrier.", "يسجل الفندق إيصال الاستلام وسلطة الدفع، لا الناقل."], owner: ["Hotel", "الفندق"] },
    ],
  },
  boundaries: {
    eyebrow: ["Honest scope", "نطاق صادق"],
    title: ["What is not live yet.", "ما ليس فعّالًا بعد."],
    items: [
      { title: ["No live courier booking", "لا حجز نقل حي"], body: ["Live booking against external courier APIs is not switched on. Status lives on the HotelsVendors shipment record.", "الحجز المباشر عبر واجهات شركات التوصيل غير مفعّل، والحالة تُسجل على سجل الشحنة في HotelsVendors."] },
      { title: ["No external GPS feed", "لا بث موقع خارجي"], body: ["This is not a live telematics feed until a provider adapter is provisioned and verified.", "هذا ليس بثًا مباشرًا للموقع إلى أن يُفعّل موائم المزوّد ويُتحقق منه."] },
      { title: ["No self-serve carrier signup", "لا تسجيل ذاتي للناقلين"], body: ["Carrier accounts are provisioned after partner review.", "تُهيأ حسابات الناقلين بعد مراجعة الشراكة."] },
      { title: ["No payment authority", "لا سلطة دفع"], body: ["The carrier records the movement; the hotel records the receipt and owns payment.", "يسجل الناقل الحركة، ويسجل الفندق الاستلام ويملك الدفع."] },
    ],
  },
  tools: {
    eyebrow: ["How the handoff is proven", "كيف يُثبت التسليم"],
    title: ["The carrier records movement. The hotel records receipt.", "الناقل يسجل الحركة، والفندق يسجل الاستلام."],
    items: [
      { name: ["Assigned movement", "شحنة مسندة"], solves: ["Pain: jobs arrive by phone with no clear scope.", "الألم: المهام تصل هاتفيًا بلا نطاق واضح."], body: ["Accept or decline a movement a hotel allocated to you; there is no open board.", "اقبل أو اعتذر عن شحنة خصصها لك فندق، ولا يوجد سوق مفتوح."] },
      { name: ["Delivery code", "رمز التسليم"], solves: ["Pain: the dock cannot verify who delivered what.", "الألم: الرصيف لا يتحقق من سلّم ماذا."], body: ["The carrier shows a code that the receiving team checks before it records the count.", "يعرض الناقل رمزًا يتحقق منه فريق الاستلام قبل تسجيل العدد."] },
      { name: ["HOVIN at the dock", "HOVIN عند الرصيف"], solves: ["Pain: evidence is a photo that never reaches the order.", "الألم: الدليل صورة لا تصل إلى الأمر أبدًا."], body: ["The dock captures the count and evidence on the phone, against the same order the carrier moved.", "يلتقط الرصيف العدد والدليل على الهاتف، مقابل الأمر نفسه الذي تحركه الناقل."] },
    ],
  },
  close: {
    title: ["Bring your fleet and your lanes.", "أحضر أسطولك وخطوطك."],
    body: ["Write to the partner mailbox with your fleet, lanes and cold-chain capability.", "راسل بريد الشركاء بأسطولك وخطوطك وقدرتك على النقل المبرد."],
    actions: [
      { label: ["Email partner enquiries", "راسل استفسارات الشركاء"], href: "mailto:support@hotelsvendors.com" },
      closeAllSolutions,
    ],
  },
};

export const fundersContent: PainLedContent = {
  image: { src: "/atelier-people.webp", alt: ["Hotel decision-maker reviewing a procurement dashboard before a funding referral", "صاحب قرار فندقي يراجع لوحة مشتريات قبل إحالة تمويلية"] },
  eyebrow: ["Solutions · Funders", "الحلول · الممولون"],
  title: [
    "The file arrives without the evidence trail.",
    "الملف يصل بلا مسار أدلة.",
  ],
  lead: [
    "Underwriting should begin with a decision, not with follow-up. HotelsVendors surfaces the procurement record a hotel has already authorised, so an external funder can assess with context.",
    "يجب أن يبدأ تقييم المخاطر بقرار، لا بمتابعة. تعرض HotelsVendors سجل الشراء الذي فوّضه الفندق بالفعل، ليقيّم الممول الخارجي بسياق حقيقي.",
  ],
  actions: [
    { label: ["Partner enquiry", "استفسار شراكة"], href: "mailto:support@hotelsvendors.com" },
  ],
  problems: {
    eyebrow: ["Where it breaks", "أين ينكسر"],
    title: ["The packet is incomplete before it reaches you.", "الملف ناقص قبل أن يصل إليك."],
    items: [
      { title: ["Evidence is assembled from phone calls.", "الأدلة تُجمع من مكالمات."], body: ["Delivery, acceptance and invoice status come from different people with no shared trail.", "حالة التسليم والقبول والفاتورة تأتي من أشخاص مختلفين بلا مسار مشترك."] },
      { title: ["Consent is unclear.", "الموافقة غير واضحة."], body: ["Nobody can show exactly which organisation granted access, to what, and for how long.", "لا أحد يستطيع إثبات أي مؤسسة منحت الوصول، إلى ماذا، وإلى متى."] },
      { title: ["The platform pretends to be a lender.", "المنصة تدعي أنها جهة إقراض."], body: ["A workflow that blurs the decision boundary creates regulatory and credit risk for everyone.", "مسار يخلط حدود القرار يخلق مخاطر تنظيمية وائتمانية للجميع."] },
    ],
  },
  resolution: {
    eyebrow: ["What you get", "ما تحصل عليه"],
    title: ["Consented evidence, and your decision.", "أدلة بموافقة، وقرارك أنت."],
    steps: [
      { title: ["The referral opens only when evidence is complete", "الإحالة تُفتح فقط عند اكتمال الدليل"], body: ["Delivery, recorded guarantee, accepted receipt and cleared e-invoice must all hold.", "يجب تحقق التسليم والضمان المسجل والاستلام المقبول والفاتورة الإلكترونية المعتمدة."], owner: ["Record", "السجل"] },
      { title: ["Review in a scoped workspace", "راجع في مساحة محددة النطاق"], body: ["Your assigned organisation sees the packet and records its own outcome.", "ترى مؤسستك المسندة الملف وتسجل نتيجتها."] },
      { title: ["Record the outcome on the packet", "سجّل النتيجة على الملف"], body: ["Under review, approved, disbursed, settled or defaulted, with your external reference.", "قيد المراجعة أو مقبول أو مصروف أو مسدد أو متعثر، بمرجعك الخارجي."] },
      { title: ["Keep credit and disbursement with you", "أبقِ الائتمان والصرف لديك"], body: ["HotelsVendors does not underwrite, price credit, hold hotel funds or disburse payouts.", "لا تقيّم HotelsVendors الائتمان ولا تسعّره ولا تحتفظ بأموال الفنادق ولا تصرف المستحقات."] },
    ],
  },
  boundaries: {
    eyebrow: ["Honest scope", "نطاق صادق"],
    title: ["What is not claimed.", "ما لا ندّعيه."],
    items: [
      { title: ["No registered institutional connection", "لا اتصال مؤسسي مسجل"], body: ["A partner name on a page is not evidence of a live API session.", "اسم شريك على صفحة ليس دليلًا على جلسة واجهة فعلية."] },
      { title: ["Oliv remains referral-only", "Oliv يبقى إحالة فقط"], body: ["Oliv issues credentials after its own onboarding evidence; until then no live adapter runs.", "يصدر Oliv بيانات الاعتماد بعد أدلة الإعداد الخاصة به، وحتى ذلك الحين لا يعمل موائم حي."] },
      { title: ["No credit offer", "لا عرض ائتمان"], body: ["Nothing here constitutes a facility, rate or commitment to fund.", "لا شيء هنا يشكل تسهيلًا أو سعرًا أو التزامًا بالتمويل."] },
      { title: ["No money movement", "لا حركة أموال"], body: ["Funds do not move inside HotelsVendors.", "الأموال لا تتحرك داخل HotelsVendors."] },
    ],
  },
  tools: {
    eyebrow: ["What reaches your desk", "ما يصل إلى مكتبك"],
    title: ["A consented packet, not a phone call.", "ملف بموافقة، لا مكالمة هاتفية."],
    items: [
      { name: ["Scoped funder workspace", "مساحة ممول محددة"], solves: ["Pain: evidence arrives in pieces with no consent trail.", "الألم: الأدلة تصل متفرقة بلا أثر موافقة."], body: ["Your organisation sees the packet it was granted, and every access is recorded.", "ترى مؤسستك الملف الذي مُنح لها، ويُسجل كل وصول."] },
      { name: ["Evidence packet", "حزمة الأدلة"], solves: ["Pain: underwriting starts with follow-up.", "الألم: تقييم المخاطر يبدأ بالمتابعة."], body: ["Delivery, receipt and the cleared e-invoice sit in sequence before the referral opens.", "التسليم والاستلام والفاتورة الإلكترونية المعتمدة تأتي بالتسلسل قبل فتح الإحالة."] },
      { name: ["Provider-controlled outcome", "نتيجة يديرها المزوّد"], solves: ["Pain: the platform blurs who decided.", "الألم: المنصة تخلط من قرر."], body: ["Your team records approved, disbursed, settled or defaulted, with your external reference.", "يسجل فريقك مقبولًا أو مصروفًا أو مسددًا أو متعثرًا، بمرجعك الخارجي."] },
    ],
  },
  close: {
    title: ["Engage as an independent finance partner.", "انضم كشريك تمويل مستقل."],
    body: ["Funder organisations are onboarded through partner review and work from consented packets.", "تُقبل المؤسسات الممولة عبر مراجعة شراكة وتعمل من ملفات بموافقة."],
    actions: [
      { label: ["Partner enquiry", "استفسار شراكة"], href: "mailto:support@hotelsvendors.com" },
      { label: ["Investor briefing", "نظرة للمستثمرين"], href: "/investors", variant: "link" },
    ],
  },
};

export const etaConnectContent: PainLedContent = {
  image: { src: "/hero/source/hotel-manager-numbers.jpg", alt: ["Hotel finance manager reviewing procurement figures for electronic invoicing", "مدير مالي فندقي يراجع أرقام المشتريات للفاتورة الإلكترونية"] },
  eyebrow: ["E-invoicing", "الفاتورة الإلكترونية"],
  title: [
    "The invoice arrives cleared, but not matched.",
    "الفاتورة تصل معتمدة، لكن غير مطابقة.",
  ],
  lead: [
    "A cleared e-invoice proves the tax authority accepted it. It does not prove the goods arrived, the price matched or the receipt agreed. HotelsVendors matches the invoice to the purchase it belongs to.",
    "الفاتورة الإلكترونية المعتمدة تثبت قبول مصلحة الضرائب لها، لا وصول البضاعة ولا مطابقة السعر ولا اتفاق الاستلام. تربط HotelsVendors الفاتورة بالشراء الذي تنتمي إليه.",
  ],
  problems: {
    eyebrow: ["Where it breaks", "أين ينكسر"],
    title: ["Compliance is not reconciliation.", "الامتثال ليس مطابقة."],
    items: [
      { title: ["A valid invoice is not a correct invoice.", "الفاتورة الصحيحة ليست بالضرورة مطابقة."], body: ["The document can be valid while the quantity, price or terms differ from what the hotel approved.", "قد تكون الفاتورة صحيحة بينما تختلف الكمية أو السعر أو الشروط عما اعتمده الفندق."] },
      { title: ["The e-seal belongs to the issuer.", "الختم الإلكتروني يخص المُصدر."], body: ["The buyer cannot sign the vendor's invoice, and should not be asked to.", "لا يستطيع المشتري توقيع فاتورة المورّد، ولا ينبغي أن يُطلب منه ذلك."] },
      { title: ["Finance reconciles by hand.", "المالية تطابق يدويًا."], body: ["The invoice sits next to a PDF and a delivery note, and the differences are found later.", "تجلس الفاتورة بجوار ملف PDF وإذن تسليم، وتُكتشف الفروق لاحقًا."] },
    ],
  },
  resolution: {
    eyebrow: ["What you get", "ما تحصل عليه"],
    title: ["The invoice closes the record it belongs to.", "الفاتورة تغلق السجل الذي تنتمي إليه."],
    steps: [
      { title: ["Authorise the organisation", "خوّل المؤسسة"], body: ["Credentials and authorisation are verified for that specific organisation.", "تُتحقق بيانات الاعتماد والتخويل لتلك المؤسسة تحديدًا."], owner: ["Organisation", "المؤسسة"] },
      { title: ["Ingest the cleared invoice", "استلم الفاتورة المعتمدة"], body: ["Only an authorised, verified source is accepted for matching.", "لا يُقبل للمطابقة إلا مصدر مخوّل ومتحقق منه."] },
      { title: ["Match to order and receipt", "طابق مع الأمر والاستلام"], body: ["Quantity, price and terms are compared against the approved order and the goods receipt.", "تُقارن الكمية والسعر والشروط بالأمر المعتمد وإيصال الاستلام."] },
      { title: ["Hold the difference", "احجز الفرق"], body: ["A mismatch is surfaced before settlement, not discovered after payment.", "يظهر عدم التطابق قبل التسوية، لا بعد الدفع."] },
    ],
  },
  boundaries: {
    eyebrow: ["Honest scope", "نطاق صادق"],
    title: ["What activation needs.", "ما يلزم للتفعيل."],
    items: [
      { title: ["Organisation-specific", "خاص بكل مؤسسة"], body: ["Activation needs the taxpayer credentials and authorisation verified for that organisation.", "يتطلب التفعيل التحقق من بيانات دافعي الضرائب والتخويل لتلك المؤسسة."] },
      { title: ["Issuer holds the e-seal", "المُصدر يحمل الختم"], body: ["The e-seal stays with the party that signs the vendor invoice.", "يبقى الختم الإلكتروني مع الطرف الذي يوقّع فاتورة المورّد."] },
      { title: ["No automatic award or payment", "لا ترسية أو دفع تلقائي"], body: ["Validated evidence feeds authorised workflows; it does not approve or pay by itself.", "الدليل المتحقق يغذي مسارات مخوّلة، ولا يعتمد أو يدفع بنفسه."] },
      { title: ["No ETA endorsement claimed", "لا ادعاء تأييد من المصلحة"], body: ["The reference does not constitute ETA endorsement or a guarantee of registration.", "المرجع لا يشكل تأييدًا من المصلحة ولا ضمانًا للتسجيل."] },
    ],
  },
  tools: {
    eyebrow: ["How the invoice is closed", "كيف تُغلق الفاتورة"],
    title: ["Compliance is the floor. Matching is the work.", "الامتثال هو الأساس، والمطابقة هي العمل."],
    items: [
      { name: ["Invoice ingest", "استلام الفاتورة"], solves: ["Pain: cleared invoices land in a finance inbox, not the purchase.", "الألم: الفواتير المعتمدة تصل إلى بريد المالية، لا إلى الشراء."], body: ["An authorised, verified source is accepted for matching against the order it belongs to.", "يُقبل مصدر مخوّل ومتحقق منه للمطابقة مع الأمر الذي تنتمي إليه."] },
      { name: ["Line matching", "مطابقة البنود"], solves: ["Pain: quantity and price differences are found after payment.", "الألم: فروق الكمية والسعر تُكتشف بعد الدفع."], body: ["Quantity, price and terms are compared to the approved order and the goods receipt.", "تُقارن الكمية والسعر والشروط بالأمر المعتمد وإيصال الاستلام."] },
      { name: ["Difference hold", "حجز الفرق"], solves: ["Pain: a mismatch becomes a dispute nobody owns.", "الألم: عدم التطابق يصبح نزاعًا بلا مسؤول."], body: ["The difference is surfaced before settlement and stays on the record until it is resolved.", "يظهر الفرق قبل التسوية ويبقى على السجل حتى يُحل."] },
    ],
  },
  close: {
    title: ["Connect with your organisation's authorisation.", "اتصل بتخويل مؤسستك."],
    body: ["Until activation is verified, we do not describe it as a live connection.", "إلى أن يُتحقق من التفعيل، لا نصفه كاتصال فعّال."],
    actions: [
      { label: ["Talk to us", "تحدث إلينا"], href: "/contact" },
      closeAllSolutions,
    ],
  },
};

export const securityContent: PainLedContent = {
  image: { src: "/category-hotel-technology.webp", alt: ["Connected hotel room systems and tablet secured by role", "أنظمة غرف فندقية متصلة وجهاز لوحي مؤمّن بالصلاحيات"] },
  eyebrow: ["Security overview", "نظرة على الأمان"],
  title: [
    "Access is decided by the record, not the page.",
    "الوصول يحدده السجل، لا الصفحة.",
  ],
  lead: [
    "Procurement data is only useful if the right people can act on it and everyone else cannot. HotelsVendors scopes access to the organisation and the record relationship, and keeps the audit trail of who acted.",
    "بيانات الشراء لا تنفع إلا إذا استطاع من يملك الصلاحية التصرف عليها، ومن لا يملكها لا يستطيع. تحدد HotelsVendors الوصول بالمؤسسة وعلاقتها بالسجل، وتحفظ أثر من تصرف.",
  ],
  problems: {
    eyebrow: ["Where it breaks", "أين ينكسر"],
    title: ["Shared links and shared inboxes.", "روابط مشتركة وصناديق بريد مشتركة."],
    items: [
      { title: ["Everyone sees everything.", "الجميع يرى كل شيء."], body: ["A shared folder gives the same access to a buyer, a supplier and a former employee.", "مجلد مشترك يمنح المشتري والمورّد والموظف السابق الوصول نفسه."] },
      { title: ["Navigation looks like permission.", "التنقل يبدو كتخويل."], body: ["Hiding a menu item does not stop a request, and it does not create an audit record.", "إخفاء عنصر قائمة لا يمنع طلبًا، ولا ينشئ سجل مراجعة."] },
      { title: ["Nobody can prove who changed what.", "لا أحد يثبت من غيّر ماذا."], body: ["When a term changes after approval, the trail is a set of timestamps in different systems.", "عندما يتغير شرط بعد الاعتماد، يكون الأثر مجموعة توقيتات في أنظمة مختلفة."] },
    ],
  },
  resolution: {
    eyebrow: ["What you get", "ما تحصل عليه"],
    title: ["Three controls, each with its boundary.", "ثلاثة ضوابط، لكل منها حدوده."],
    steps: [
      { title: ["Identity and authorisation", "الهوية والتخويل"], body: ["Clerk authenticates the session. The server resolves an active database user using the verified primary email, then checks the persisted role, tenant and record relationship.", "يتحقق Clerk من الجلسة، ويحدد الخادم مستخدمًا فعّالًا في قاعدة البيانات عبر البريد الأساسي المتحقق منه، ثم يفحص الدور والمستأجر والعلاقة بالسجل."], owner: ["Server-side", "من جانب الخادم"] },
      { title: ["Record-scoped access", "وصول محدد بالسجل"], body: ["A request is authorised against the record it targets, not against the page it came from.", "يُخوّل الطلب مقابل السجل الذي يستهدفه، لا مقابل الصفحة التي جاء منها."] },
      { title: ["Audit and sharing", "المراجعة والمشاركة"], body: ["Administrators review their organisation's audit records. External access is scoped, expiring and revocable.", "يراجع المسؤولون سجلات المراجعة لمؤسستهم، والوصول الخارجي محدد النطاق وله تاريخ انتهاء وقابل للإلغاء."], owner: ["Organisation admin", "مسؤول المؤسسة"] },
    ],
  },
  boundaries: {
    eyebrow: ["Honest scope", "نطاق صادق"],
    title: ["What these controls are not.", "ما ليست عليه هذه الضوابط."],
    items: [
      { title: ["Not a security certification", "ليست شهادة أمنية"], body: ["These controls are described as implemented behaviour, not as an external certification.", "توصف هذه الضوابط كسلوك منفذ، لا كشهادة خارجية."] },
      { title: ["No credit decisions", "لا قرارات ائتمان"], body: ["HotelsVendors does not run credit scoring or make lending decisions.", "لا تجري HotelsVendors تقييمًا ائتمانيًا ولا تتخذ قرارات إقراض."] },
      { title: ["Operational verification required", "التحقق التشغيلي مطلوب"], body: ["Identity configuration, encryption, backup recovery and institution connections require operational verification.", "إعداد الهوية والتشفير والنسخ الاحتياطي والاستعادة واتصالات المؤسسات تحتاج تحققًا تشغيليًا."] },
      { title: ["Navigation is not authorisation", "التنقل ليس تخويلًا"], body: ["Visibility in the interface is never treated as permission.", "ظهور عنصر في الواجهة لا يُعامل أبدًا كصلاحية."] },
    ],
  },
  tools: {
    eyebrow: ["The controls in practice", "الضوابط عمليًا"],
    title: ["Three controls, three different jobs.", "ثلاثة ضوابط، وثلاث مهام مختلفة."],
    items: [
      { name: ["Identity", "الهوية"], solves: ["Pain: a shared login becomes everyone's login.", "الألم: تسجيل دخول مشترك يصبح دخول الجميع."], body: ["Clerk authenticates the session; the server resolves the active database user from the verified primary email.", "يتحقق Clerk من الجلسة، ويحدد الخادم المستخدم الفعّال من البريد الأساسي المتحقق منه."] },
      { name: ["Authorisation", "التخويل"], solves: ["Pain: hiding a menu item is mistaken for permission.", "الألم: إخفاء عنصر قائمة يُفهم خطأً كصلاحية."], body: ["Every request checks the persisted role, tenant and record relationship server-side.", "يفحص كل طلب الدور والمستأجر والعلاقة بالسجل من جانب الخادم."] },
      { name: ["Audit", "المراجعة"], solves: ["Pain: nobody can prove who changed a term.", "الألم: لا أحد يثبت من غيّر شرطًا."], body: ["Administrators review their organisation's audit trail, and external access is scoped and revocable.", "يراجع المسؤولون أثر المراجعة لمؤسستهم، والوصول الخارجي محدد النطاق وقابل للإلغاء."] },
    ],
  },
  close: {
    title: ["Check your own permissions.", "راجع صلاحياتك."],
    body: ["Administrators can review their organisation's audit records and who holds access.", "يستطيع المسؤولون مراجعة سجلات المراجعة لمؤسستهم ومن يحمل الوصول."],
    actions: [
      { label: ["Open workspace", "افتح مساحة العمل"], href: "/login" },
      { label: ["Talk to us", "تحدث إلينا"], href: "/contact", variant: "link" },
    ],
  },
};

export const gettingStartedContent: PainLedContent = {
  image: { src: "/hovin-receiving-field.jpg", alt: ["Hotel team member recording a delivery on a phone to start receiving", "عضو فريق فندقي يسجل تسليمًا على الهاتف لبدء الاستلام"] },
  eyebrow: ["Before you join", "قبل الانضمام"],
  title: [
    "Start with the organisation that will do the work.",
    "ابدأ بالمؤسسة التي ستقوم بالعمل.",
  ],
  lead: [
    "A workspace belongs to an organisation, not to a login. Before the first requirement, decide which legal entity buys, who is allowed to approve, and which properties are covered.",
    "مساحة العمل تخص مؤسسة، لا حساب دخول. قبل أول متطلب، حدد الكيان القانوني الذي يشتري، ومن يملك الاعتماد، وأي الفنادق مشمولة.",
  ],
  problems: {
    eyebrow: ["Why it matters", "لماذا يهم"],
    title: ["A workspace cannot fix an unclear organisation.", "المساحة لا تصلح مؤسسة غير واضحة."],
    items: [
      { title: ["Who is allowed to approve?", "من يملك الاعتماد؟"], body: ["A purchase approved by the wrong role cannot be defended later.", "شراء يعتمده دور غير صحيح لا يمكن الدفاع عنه لاحقًا."] },
      { title: ["Which entity is buying?", "أي كيان يشتري؟"], body: ["The invoice, the receipt and the authority must belong to the same organisation.", "الفاتورة والاستلام والصلاحية يجب أن تنتمي للمؤسسة نفسها."] },
      { title: ["Which properties are covered?", "أي فنادق مشمولة؟"], body: ["Access follows the properties and records you grant, not the whole group by default.", "الوصول يتبع الفنادق والسجلات التي تمنحها، لا المجموعة كلها تلقائيًا."] },
    ],
  },
  resolution: {
    eyebrow: ["The first hour", "الساعة الأولى"],
    title: ["Four things before the first requirement.", "أربعة أمور قبل أول متطلب."],
    steps: [
      { title: ["Choose hotel or supplier", "اختر فندقًا أو مورّدًا"], body: ["The first question asks which side of the market you are on, and the setup changes from there.", "يسأل السؤال الأول عن جانبك في السوق، ويتغير الإعداد من هناك."], owner: ["You", "أنت"] },
      { title: ["Name the organisation", "سمِّ المؤسسة"], body: ["The legal entity, the operating name and the properties or categories it covers.", "الكيان القانوني والاسم التشغيلي والفنادق أو الفئات المشمولة."] },
      { title: ["Identify the approvers", "حدد المعتمدين"], body: ["The people who may commit spend, and the limits attached to each role.", "الأشخاص الذين يجوز لهم الالتزام بالإنفاق، والحدود المرتبطة بكل دور."] },
      { title: ["Record the first requirement", "سجّل أول متطلب"], body: ["Quantity, specification and delivery need, against the property that will receive it.", "الكمية والمواصفات وحاجة التسليم، مرتبطة بالفندق الذي سيستلم."] },
    ],
  },
  boundaries: {
    eyebrow: ["Honest scope", "نطاق صادق"],
    title: ["What joining does not do.", "ما لا يفعله الانضمام."],
    items: [
      { title: ["No role change on sign-up", "لا تغيير للدور عند التسجيل"], body: ["Registering never edits an existing account or moves it to another workspace type.", "التسجيل لا يعدّل حسابًا قائمًا ولا ينقله إلى نوع مساحة آخر."] },
      { title: ["No access to another organisation", "لا وصول إلى مؤسسة أخرى"], body: ["Each organisation keeps its own records and its own members.", "لكل مؤسسة سجلاتها وأعضاؤها."] },
      { title: ["No purchase without authority", "لا شراء دون صلاحية"], body: ["The approval gate is required before a purchase order stands.", "بوابة الاعتماد مطلوبة قبل قيام أمر الشراء."] },
      { title: ["No credit created by registration", "لا ائتمان ينشأ بالتسجيل"], body: ["Any financing path is separate and provider-controlled.", "أي مسار تمويل منفصل ويديره المزوّد."] },
    ],
  },
  close: {
    title: ["Create the workspace that fits the organisation.", "أنشئ المساحة التي تناسب المؤسسة."],
    body: ["Hotels and suppliers can register directly. Carriers and funders connect through controlled onboarding.", "يمكن للفنادق والموردين التسجيل مباشرة، والناقلون والممولون يتصلون عبر إعداد مضبوط."],
    actions: [
      { label: ["Create a workspace", "أنشئ مساحة عمل"], href: "/register" },
      closeAllSolutions,
    ],
  },
};

export const walkthroughContent: PainLedContent = {
  image: { src: "/home-visuals/walkthrough.img7.png", alt: ["Sourcing workflow illustrated on one record", "مسار توريد موضح على سجل واحد"] },
  eyebrow: ["Product walkthrough", "مسار المنتج"],
  title: [
    "Follow one purchase from need to receipt.",
    "اتبع شراءً واحدًا من الحاجة إلى الاستلام.",
  ],
  lead: [
    "This is the web workspace path. Each step names the party accountable for it, and nothing moves on until the current step is recorded.",
    "هذا هو المسار في مساحة العمل على الويب. كل خطوة تحدد الطرف المسؤول عنها، ولا شيء ينتقل قبل تسجيل الخطوة الحالية.",
  ],
  problems: {
    eyebrow: ["The six handoffs", "التسليمات الستة"],
    title: ["Where a purchase usually loses its thread.", "حيث يفقد الشراء خيطه عادة."],
    items: [
      { title: ["Requirement and RFQ", "المتطلب وطلب العرض"], body: ["The specification leaves one system and the answers come back in another.", "تخرج المواصفات من نظام وتعود الردود في نظام آخر."] },
      { title: ["Quote and order", "العرض والأمر"], body: ["The accepted terms change between the quote and the purchase order.", "تتغير الشروط المقبولة بين العرض وأمر الشراء."] },
      { title: ["Approval and commitment", "الاعتماد والالتزام"], body: ["Authority is verbal, and the record cannot show the version that was approved.", "الصلاحية شفهية، ولا يستطيع السجل إظهار النسخة التي اعتُمدت."] },
      { title: ["Delivery and receipt", "التسليم والاستلام"], body: ["The dock records a count that finance never sees.", "يسجل الرصيف عددًا لا تراه المالية أبدًا."] },
    ],
  },
  resolution: {
    eyebrow: ["The path", "المسار"],
    title: ["Six steps, one record.", "ست خطوات، سجل واحد."],
    steps: [
      { title: ["Requirement", "المتطلب"], body: ["The hotel states quantity, specification and delivery need.", "يذكر الفندق الكمية والمواصفات وحاجة التسليم."], owner: ["Hotel", "الفندق"] },
      { title: ["Request for quotation", "طلب عرض السعر"], body: ["Eligible suppliers answer the same line with complete commercial terms.", "يجيب الموردون المؤهلون السطر نفسه بشروط تجارية كاملة."], owner: ["Suppliers", "الموردون"] },
      { title: ["Purchase order", "أمر الشراء"], body: ["The hotel accepts one response and the terms become the order.", "يقبل الفندق عرضًا واحدًا وتصبح شروطه هي الأمر."], owner: ["Hotel", "الفندق"] },
      { title: ["Approval", "الاعتماد"], body: ["Financial and organisation authority decide before the commitment stands.", "تقرر السلطة المالية والمؤسسية قبل قيام الالتزام."], owner: ["Named approver", "المعتمد المحدد"] },
      { title: ["Delivery time", "موعد التسليم"], body: ["The supplier commits a time on the order, not off the record.", "يلتزم المورّد بموعد على الأمر، لا خارج السجل."], owner: ["Supplier", "المورّد"] },
      { title: ["Goods receipt", "إيصال الاستلام"], body: ["The property records quantities and evidence against the order.", "يسجل الفندق الكميات والأدلة على الأمر."], owner: ["Property", "الفندق"] },
    ],
  },
  boundaries: {
    eyebrow: ["Honest scope", "نطاق صادق"],
    title: ["What this walkthrough is.", "ما هذا المسار."],
    items: [
      { title: ["A workflow, not live customer data", "سير عمل لا بيانات عملاء حية"], body: ["The steps describe the product path; they do not display another organisation's records.", "تصف الخطوات مسار المنتج، ولا تعرض سجلات مؤسسة أخرى."] },
      { title: ["Approval is a gate", "الاعتماد بوابة"], body: ["The purchase order only stands once the authority that carries the commitment approves it.", "لا يقوم أمر الشراء إلا بعد اعتماد السلطة التي تحمل الالتزام."] },
      { title: ["One owner per handoff", "مسؤول واحد لكل تسليم"], body: ["Each step has a named owner inside the organisation, not a shared inbox.", "لكل خطوة مالك محدد داخل المؤسسة، لا صندوق بريد مشترك."] },
      { title: ["Evidence closes each step", "الدليل يغلق كل خطوة"], body: ["A stage is closed when its evidence is on the record, not when someone says it is.", "تُغلق المرحلة عند وجود دليلها على السجل، لا عند قول أحد إنها تمت."] },
    ],
  },
  tools: {
    eyebrow: ["Where the tools appear", "أين تظهر الأدوات"],
    title: ["The record, the solver, the phone.", "السجل، والمحلل، والهاتف."],
    items: [
      { name: ["The Solver", "المُحلِّل"], solves: ["Pain: comparison is a spreadsheet of screenshots.", "الألم: المقارنة جدول من لقطات الشاشة."], body: ["It sits between the requirement and the approval, explaining the trade-off across supplier answers.", "يقع بين المتطلب والاعتماد، ويشرح المقايضة بين ردود الموردين."] },
      { name: ["HOVIN", "HOVIN"], solves: ["Pain: receiving is completed after the fact.", "الألم: الاستلام يُكمل بعد وقوعه."], body: ["It closes the goods receipt on the phone, at the dock, against the same order.", "يغلق إيصال الاستلام على الهاتف، عند الرصيف، مقابل الأمر نفسه."] },
      { name: ["Ana on WhatsApp", "آنا على واتساب"], solves: ["Pain: the first request is a voice note.", "الألم: أول طلب رسالة صوتية."], body: ["It starts the onboarding conversation in WhatsApp, then hands a structured requirement to the record.", "تبدأ محادثة الإعداد على واتساب، ثم تسلّم متطلبًا منظمًا إلى السجل."] },
    ],
  },
  close: {
    title: ["Run the first purchase on the record.", "نفّذ أول شراء على السجل."],
    body: ["Create a workspace and walk the same path with your own requirement.", "أنشئ مساحة عمل واتبع المسار نفسه بمتطلبك."],
    actions: [
      { label: ["Open a workspace", "افتح مساحة عمل"], href: "/register" },
      closeAllSolutions,
    ],
  },
};

export const investorsContent: PainLedContent = {
  image: { src: "/atelier-people.webp", alt: ["Hotel operations and procurement team at work", "فريق عمليات ومشتريات فندقية أثناء العمل"] },
  eyebrow: ["Investor briefing · 2026", "إحاطة للمستثمرين · 2026"],
  title: [
    "A large market with an evidence problem.",
    "سوق كبير يعاني مشكلة أدلة.",
  ],
  lead: [
    "Hospitality procurement in Egypt runs on relationships and memory. The opportunity is not another catalogue; it is the operating record that makes sourcing, approval, delivery and reconciliation accountable.",
    "يعمل توريد الضيافة في مصر بالعلاقات والذاكرة. الفرصة ليست كتالوجًا آخر، بل سجل التشغيل الذي يجعل التوريد والاعتماد والتسليم والمطابقة قابلة للمساءلة.",
  ],
  actions: [
    { label: ["Talk to the team", "تحدث إلى الفريق"], href: "/contact" },
    { label: ["Review the platform", "راجع المنصة"], href: "/platform", variant: "link" },
  ],
  problems: {
    eyebrow: ["The gap", "الفجوة"],
    title: ["Why hospitality procurement is underserved.", "لماذا توريد الضيافة محروم من الحلول."],
    items: [
      { title: ["Vertical depth", "عمق القطاع"], body: ["Hospitality has its own categories, units, seasonality and suppliers. A horizontal B2B catalogue does not represent it well.", "للضيافة فئاتها ووحداتها وموسميتها وموردوها. والكتالوج الأفقي لا يمثلها جيدًا."] },
      { title: ["Working-capital pressure", "ضغط رأس المال العامل"], body: ["Hotels pay suppliers on terms while their own revenue is seasonal, so liquidity and payment evidence are inseparable.", "تدفع الفنادق للموردين وفق آجال بينما إيرادها موسمي، فالسيولة وأدلة الدفع مترابطتان."] },
      { title: ["Fragmented sourcing", "توريد مجزأ"], body: ["Multi-property groups still coordinate purchasing through informal channels, which makes spend hard to review and defend.", "ما زالت مجموعات الفنادق تنسق المشتريات عبر قنوات غير رسمية، فيصعب مراجعة الإنفاق والدفاع عنه."] },
      { title: ["Regulatory timing", "توقيت تنظيمي"], body: ["Mandatory e-invoicing creates a compliance deadline that procurement systems must absorb, not bolt on.", "تفرض الفاتورة الإلكترونية الإلزامية موعدًا يجب أن تستوعبه أنظمة المشتريات، لا أن تضيفه لاحقًا."] },
    ],
  },
  resolution: {
    eyebrow: ["The operating model", "نموذج التشغيل"],
    title: ["Network activity, reviewed honestly.", "نشاط شبكي، بمراجعة صادقة."],
    steps: [
      { title: ["Procurement network", "شبكة توريد"], body: ["Hotels frame requirements, suppliers respond with sealed terms, and the platform records comparison, approval and receiving.", "تطرح الفنادق المتطلبات، ويجيب الموردون بشروط محكمة، وتسجل المنصة المقارنة والاعتماد والاستلام."] },
      { title: ["Transactional model", "نموذج معاملاتي"], body: ["Revenue is intended to follow completed network activity, aligning the platform with the transactions it helps complete.", "يُقصد أن يتبع الإيراد نشاط الشبكة المكتمل، ليتوافق ذلك مع المعاملات التي تساعد المنصة على إتمامها."] },
      { title: ["Compliance backbone", "عمود الامتثال"], body: ["Egyptian Tax Authority e-invoicing is built into the workflow, not added as an afterthought.", "الفاتورة الإلكترونية لمصلحة الضرائب مدمجة في سير العمل، لا مضافة لاحقًا."] },
      { title: ["Provider-controlled finance", "تمويل يديره المزوّد"], body: ["External funders and carriers use their own portals. HotelsVendors does not hold funds, extend credit or underwrite risk.", "يستخدم الممولون والناقلون بواباتهم. ولا تحتفظ HotelsVendors بالأموال ولا تمنح ائتمانًا ولا تتحمل المخاطر."] },
    ],
  },
  boundaries: {
    eyebrow: ["Evidence boundary", "حدود الأدلة"],
    title: ["What can be verified today.", "ما يمكن التحقق منه اليوم."],
    items: [
      { title: ["Release identity", "هوية الإصدار"], body: ["The live source commit is available at /api/health, and production state is reported separately from roadmap claims.", "معرّف المصدر الفعّال متاح على /api/health، وتُفصل حالة الإنتاج عن ادعاءات خطة الطريق."] },
      { title: ["Workflow scope", "نطاق سير العمل"], body: ["Requirements, comparison, approval, order and receiving evidence.", "المتطلبات والمقارنة والاعتماد والأمر ودليل الاستلام."] },
      { title: ["No manufactured figures", "لا أرقام مصنوعة"], body: ["Production figures, customer results and funding commitments are not manufactured for an introduction.", "لا تُصنع أرقام الإنتاج أو نتائج العملاء أو التزامات التمويل لمجرد تقديم."] },
      { title: ["Funder status", "حالة الممولين"], body: ["Oliv remains referral-only until it issues credentials after agreed onboarding evidence.", "يبقى Oliv على وضع الإحالة فقط إلى أن يصدر بيانات الاعتماد بعد أدلة الإعداد المتفق عليها."] },
    ],
  },
  tools: {
    eyebrow: ["The product surface", "سطح المنتج"],
    title: ["Three tools that carry the operating model.", "ثلاث أدوات تحمل نموذج التشغيل."],
    items: [
      { name: ["The Solver", "المُحلِّل"], solves: ["Pain: comparisons are opaque and hard to defend.", "الألم: المقارنات غامضة ويصعب الدفاع عنها."], body: ["A decision surface that shows the trade-off between price, lead time and stock, and leaves the choice with the buyer.", "سطح قرار يظهر المقايضة بين السعر ومدة التوريد والمخزون، ويترك الاختيار للمشتري."] },
      { name: ["HOVIN", "HOVIN"], solves: ["Pain: receiving and counts happen away from a desk.", "الألم: الاستلام والجرد يحدثان بعيدًا عن المكتب."], body: ["The field app closes the goods receipt and stock count on the phone, with evidence.", "يغلق تطبيق الميدان إيصال الاستلام وجرد المخزون على الهاتف، مع الدليل."] },
      { name: ["Ana on WhatsApp", "آنا على واتساب"], solves: ["Pain: the first order starts in a chat.", "الألم: أول طلب يبدأ في محادثة."], body: ["An onboarding and intake channel that turns conversation into a structured record.", "قناة إعداد واستقبال تحول المحادثة إلى سجل منظم."] },
    ],
  },
  close: {
    title: ["Evaluate the product in context.", "قيّم المنتج في سياقه."],
    body: ["Start with the public workflow, then request a controlled workspace walkthrough.", "ابدأ بمسار العمل العام، ثم اطلب جولة مضبوطة في مساحة العمل."],
    actions: [
      { label: ["Request a walkthrough", "اطلب جولة"], href: "/contact" },
      { label: ["Terms and conditions", "الشروط والأحكام"], href: "/terms", variant: "link" },
    ],
  },
};

export const aboutContent: PainLedContent = {
  founder: {
    eyebrowKey: 't("about.founder.eyebrow")',
    titleKey: 't("about.founder.title")',
    nameKey: 't("about.founder.name")',
    experienceKey: 't("about.founder.experience")',
    originKey: 't("about.founder.origin")',
    todayKey: 't("about.founder.today")',
  },
  image: { src: "/hero/source/terrace-table.jpeg", alt: ["Seaside hotel terrace", "تراس فندق على الساحل"] },
  eyebrow: ["About HOTELSVENDORS · Egypt", "عن HOTELSVENDORS · مصر"],
  title: [
    "Hospitality procurement, held to evidence.",
    "توريد الضيافة، قائم على الأدلة.",
  ],
  lead: [
    "HotelsVendors connects Egyptian hotels, suppliers, carriers and independent funders around one accountable commercial record, from sealed requirement to dock receipt and settlement.",
    "تربط HotelsVendors الفنادق المصرية والموردين والناقلين والممولين المستقلين حول سجل تجاري واحد قابل للمساءلة، من المتطلب المحكم إلى إيصال الرصيف والتسوية.",
  ],
  actions: [
    { label: ["Open a workspace", "افتح مساحة عمل"], href: "/register" },
    { label: ["Read the platform", "اقرأ عن المنصة"], href: "/platform", variant: "link" },
  ],
  problems: {
    eyebrow: ["Why we exist", "لماذا نحن هنا"],
    title: ["Where legacy procurement breaks.", "حيث ينكسر التوريد التقليدي."],
    items: [
      { title: ["Sealed demand and commercial integrity", "طلب محكم ونزاهة تجارية"], body: ["Hotels lock specifications, quantities and receiving criteria upfront while vendor identities and private terms stay protected until the right commercial stage.", "تثبت الفنادق المواصفات والكميات ومعايير الاستلام مسبقًا، بينما تبقى هوية المورّد والشروط الخاصة محمية إلى المرحلة التجارية الصحيحة."] },
      { title: ["Supplier access", "وصول الموردين"], body: ["Suppliers receive qualified, structured demand instead of noisy public price threads.", "يستلم الموردون طلبًا مؤهلًا منظمًا بدلًا من سلاسل أسعار علنية صاخبة."] },
      { title: ["Handoffs and dock evidence", "التسليمات وأدلة الرصيف"], body: ["Carriers and receiving teams record movement and dock milestones on one shared operational trail.", "يسجل الناقلون وفرق الاستلام الحركة ومراحل الرصيف على مسار تشغيلي مشترك."] },
      { title: ["Accountable settlement", "تسوية قابلة للمساءلة"], body: ["Verified dock and invoice records give independent funders cleaner evidence, while credit decisions remain with the funder.", "تمنح سجلات الرصيف والفاتورة المتحقق منها الممولين المستقلين أدلة أوضح، بينما يبقى قرار الائتمان للممول."] },
    ],
  },
  resolution: {
    eyebrow: ["How we work", "كيف نعمل"],
    title: ["The record follows the responsibility.", "السجل يتبع المسؤولية."],
    steps: [
      { title: ["The hotel frames demand", "الفندق يطرح الطلب"], body: ["A requirement with quantity, specification and delivery need, owned by the property that will receive it.", "متطلب بالكمية والمواصفات وحاجة التسليم، يملكه الفندق الذي سيستلم."], owner: ["Hotel", "الفندق"] },
      { title: ["Suppliers answer in private", "الموردون يجيبون بخصوصية"], body: ["Responses stay with the hotel that asked; no public price thread, no cross-customer visibility.", "تبقى الردود مع الفندق الذي طلب، بلا سلسلة أسعار علنية ولا رؤية عبر العملاء."] },
      { title: ["People approve, not software", "الأشخاص يعتمدون، لا البرنامج"], body: ["The approver is named on the record, and the terms they approved remain visible.", "المعتمد مذكور على السجل، وتبقى الشروط التي اعتمدها ظاهرة."] },
      { title: ["Evidence closes the purchase", "الدليل يغلق الشراء"], body: ["Receiving and a matched e-invoice close the record that the requirement opened.", "الاستلام والفاتورة الإلكترونية المطابقة يغلقان السجل الذي فتحه المتطلب."] },
    ],
  },
  boundaries: {
    eyebrow: ["Our boundary", "حدودنا"],
    title: ["What we do not claim.", "ما لا ندّعيه."],
    items: [
      { title: ["Not a lender", "لسنا جهة إقراض"], body: ["HotelsVendors does not underwrite, price credit, hold funds or disburse payouts.", "لا تقيّم HotelsVendors الائتمان ولا تسعّره ولا تحتفظ بالأموال ولا تصرف المستحقات."] },
      { title: ["No invented customer proof", "لا أدلة عملاء مختلقة"], body: ["Customer logos, testimonials and savings are not fabricated for marketing.", "لا تُصنع شعارات العملاء أو الشهادات أو الوفورات لأغراض التسويق."] },
      { title: ["No unverified integration", "لا تكامل غير متحقق"], body: ["A partner is described as live only when the production connection is verified.", "لا يوصف شريك بأنه فعّال إلا بعد التحقق من اتصال الإنتاج."] },
      { title: ["No silent edits", "لا تعديل صامت"], body: ["Every change carries who made it and when.", "كل تغيير يحمل من أجراه ووقته."] },
    ],
  },
  close: {
    title: ["Work inside an accountable supply network.", "اعمل داخل شبكة توريد قابلة للمساءلة."],
    body: ["Hotels and suppliers register directly. Carriers and funders connect through controlled onboarding.", "تسجل الفنادق والموردون مباشرة، ويتصل الناقلون والممولون عبر إعداد مضبوط."],
    actions: [
      { label: ["Contact the team", "تواصل مع الفريق"], href: "/contact" },
      closeAllSolutions,
    ],
  },
};

export const contactContent: PainLedContent = {
  image: { src: "/hero-entrance.jpg", alt: ["Hotel entrance", "مدخل فندق"] },
  eyebrow: ["Contact", "تواصل"],
  title: [
    "Tell us which side of a purchase you are on.",
    "أخبرنا في أي جانب من الشراء أنت.",
  ],
  lead: [
    "Buying, supplying, moving, funding or reviewing: the right path depends on the organisation and the decision it is allowed to make.",
    "شراء أو توريد أو نقل أو تمويل أو مراجعة: المسار الصحيح يعتمد على المؤسسة والقرار المسموح لها به.",
  ],
  actions: [
    { label: ["support@hotelsvendors.com", "support@hotelsvendors.com"], href: "mailto:support@hotelsvendors.com" },
    { label: ["About the company", "عن الشركة"], href: "/about", variant: "link" },
  ],
  problems: {
    eyebrow: ["Choose your path", "اختر مسارك"],
    title: ["Four paths, four different decisions.", "أربعة مسارات، وأربعة قرارات مختلفة."],
    items: [
      { title: ["We buy for one hotel or a group", "نشتري لفندق واحد أو مجموعة"], body: ["Bring the properties, the people who approve purchases and the questions you need answered before the first requirement goes out.", "أحضر الفنادق والأشخاص الذين يعتمدون المشتريات والأسئلة التي تحتاج إجابتها قبل أول متطلب."] },
      { title: ["We supply a hospitality category", "نورّد فئة ضيافة"], body: ["Bring your registered business, the categories you stock and the evidence behind each listing.", "أحضر نشاطك المسجل والفئات التي تخزنها والأدلة وراء كل إدراج."] },
      { title: ["We move or finance hotel supply", "ننقل أو نمول توريد الفنادق"], body: ["Carrier and funder access is provisioned after review. Each keeps its own operating, credit and funding authority.", "وصول الناقلين والممولين يُهيأ بعد المراجعة، ويحتفظ كل منهم بسلطته التشغيلية والائتمانية والتمويلية."] },
      { title: ["We are reviewing the business", "نراجع الأعمال"], body: ["Read the operating model and evidence boundary first. Figures are not manufactured for an introduction.", "اقرأ نموذج التشغيل وحدود الأدلة أولًا. الأرقام لا تُصنع لمجرد تقديم."] },
    ],
  },
  resolution: {
    eyebrow: ["What happens next", "ما يحدث بعد ذلك"],
    title: ["A real conversation, not a sales funnel.", "محادثة حقيقية، لا قمع مبيعات."],
    steps: [
      { title: ["You describe the organisation", "تصف المؤسسة"], body: ["The entity, the role and the side of the purchase you own.", "الكيان والدور وجانب الشراء الذي تملكه."] },
      { title: ["We route to the right workspace", "نوجهك للمساحة الصحيحة"], body: ["Hotels and suppliers register directly. Carriers and funders go through partner review.", "الفنادق والموردون يسجلون مباشرة، والناقلون والممولون عبر مراجعة شراكة."] },
      { title: ["You get a scoped next step", "تحصل على خطوة تالية محددة"], body: ["A workspace path or a partner conversation with clear boundaries, not a generic demo.", "مسار مساحة عمل أو محادثة شراكة بحدود واضحة، لا عرضًا عامًا."] },
    ],
  },
  close: {
    title: ["Write to the team.", "اكتب إلى الفريق."],
    body: ["Email is the fastest route for partner, investor and access questions.", "البريد الإلكتروني أسرع طريق لأسئلة الشراكة والمستثمرين والوصول."],
    actions: [
      { label: ["support@hotelsvendors.com", "support@hotelsvendors.com"], href: "mailto:support@hotelsvendors.com" },
      { label: ["Open workspace", "افتح مساحة العمل"], href: "/login", variant: "link" },
    ],
  },
};

export const supportContent: PainLedContent = {
  image: { src: "/IMG_9943.PNG", alt: ["Housekeeping supplies in a hotel", "مستلزمات التدبير الفندقي"] },
  eyebrow: ["Support", "الدعم"],
  title: [
    "When something goes wrong in a purchase, where do you look?",
    "عندما يحدث خطأ في شراء، أين تنظر؟",
  ],
  lead: [
    "Procurement breaks between systems: a price in a chat, a receipt on paper, an invoice in an inbox. This is the short path to where each question is answered inside HotelsVendors.",
    "ينكسر التوريد بين الأنظمة: سعر في محادثة، وإيصال على ورق، وفاتورة في بريد. هذا هو المسار القصير إلى حيث تُجاب كل مسألة داخل HotelsVendors.",
  ],
  actions: [
    { label: ["Open workspace", "افتح مساحة العمل"], href: "/login" },
    { label: ["Email support", "راسل الدعم"], href: "mailto:support@hotelsvendors.com", variant: "link" },
  ],
  problems: {
    eyebrow: ["Common questions", "أسئلة شائعة"],
    title: ["What went wrong, and where is it recorded?", "ما الذي حدث، وأين سُجل؟"],
    items: [
      { title: ["A supplier quoted a price that does not match the contract rate", "مورّد عرض سعرًا لا يطابق سعر العقد"], body: ["The approval screen shows each line against the contract rate and the last price paid before anyone approves. Check the order record, not a chat thread.", "تعرض شاشة الاعتماد كل بند مقابل سعر العقد وآخر سعر مدفوع قبل الاعتماد. راجع سجل الأمر، لا محادثة."] },
      { title: ["The delivery arrived short and the invoice is for the full amount", "وصل النقص والفاتورة بكامل المبلغ"], body: ["Receiving is recorded against the goods receipt, line by line. Anything short is held from settlement until it is resolved.", "يُسجل الاستلام على إيصال الاستلام بندًا ببند، ويُحتجز أي نقص عن التسوية حتى يُحل."] },
      { title: ["The funder is slow and the supplier is waiting", "الممول بطيء والمورّد ينتظر"], body: ["The hotel selects a licensed funder after the supplier accepts. The funder records its own decision; the platform does not approve or advance funds.", "يختار الفندق ممولًا مرخّصًا بعد قبول المورّد، ويسجل الممول قراره، ولا تعتمد المنصة أو تصرف أموالًا."] },
      { title: ["I need to fix access or finish setup", "أحتاج إصلاح الوصول أو إكمال الإعداد"], body: ["Sign in with the same email used at sign-up. A second sign-up does not repair an account that already exists.", "سجّل الدخول بالبريد نفسه المستخدم عند التسجيل. التسجيل الثاني لا يصلح حسابًا قائمًا."] },
    ],
  },
  resolution: {
    eyebrow: ["Where to look", "أين تنظر"],
    title: ["Three places, in order.", "ثلاثة أماكن، بالترتيب."],
    steps: [
      { title: ["The order record", "سجل الأمر"], body: ["Requirement, quote, approval, order and receiving on one timeline.", "المتطلب والعرض والاعتماد والأمر والاستلام على خط زمني واحد."] },
      { title: ["The audit trail", "أثر المراجعة"], body: ["Administrators can see who changed a record and when.", "يرى المسؤولون من غيّر السجل ومتى."] },
      { title: ["Support", "الدعم"], body: ["If the record does not answer the question, email support with the order reference.", "إذا لم يجب السجل، راسل الدعم بمرجع الأمر."] },
    ],
  },
  close: {
    title: ["Get help without a second sign-up.", "احصل على المساعدة دون تسجيل ثانٍ."],
    body: ["Use the email the organisation already uses, and include the order reference if you have one.", "استخدم البريد الذي تستخدمه المؤسسة بالفعل، وأدرج مرجع الأمر إن وُجد."],
    actions: [
      { label: ["Email support", "راسل الدعم"], href: "mailto:support@hotelsvendors.com" },
      { label: ["Contact the team", "تواصل مع الفريق"], href: "/contact", variant: "link" },
    ],
  },
};

export const pricingContent: PainLedContent = {
  image: { src: "/hero-clean.jpeg", alt: ["Hotel room with a sea view — the goods a hotel procures and maintains", "غرفة فندقية بإطلالة بحرية — السلع التي يشتريها الفندق ويصونها"] },
  eyebrow: ["Commercial terms", "الشروط التجارية"],
  title: [
    "No public price list, because scope changes the work.",
    "لا قائمة أسعار علنية، لأن النطاق يغيّر العمل.",
  ],
  lead: [
    "A hotel group, a single property and a supplier network need different controls. The commercial scope, responsibilities and activation terms are agreed in writing before a workspace is activated.",
    "مجموعة فنادق وفندق واحد وشبكة موردين تحتاج ضوابط مختلفة. يُتفق على النطاق التجاري والمسؤوليات وشروط التفعيل كتابةً قبل تفعيل مساحة العمل.",
  ],
  problems: {
    eyebrow: ["Why no public rate", "لماذا لا سعر علني"],
    title: ["A rate without scope is a guess.", "السعر دون نطاق تخمين."],
    items: [
      { title: ["The platform records and orchestrates the purchase", "المنصة تسجل وتنسق الشراء"], body: ["Requirements, supplier responses, approvals, orders, receiving and invoice status stay on one permissioned record.", "المتطلبات وردود الموردين والاعتمادات والأوامر والاستلام وحالة الفاتورة على سجل واحد مصرح به."] },
      { title: ["Each organisation keeps its decision rights", "كل مؤسسة تحتفظ بحقوق قرارها"], body: ["A hotel keeps approval authority, a supplier sets its own response, and a licensed funder owns credit and disbursement.", "يحتفظ الفندق بسلطة الاعتماد، ويحدد المورّد رده، ويملك الممول المرخّص الائتمان والصرف."] },
      { title: ["HotelsVendors does not lend", "HotelsVendors لا تقرض"], body: ["The platform does not approve a credit line, set financing risk or move funds.", "لا تعتمد المنصة خط ائتمان ولا تحدد مخاطر التمويل ولا تحرك الأموال."] },
      { title: ["Nothing is published before approval", "لا نشر قبل الموافقة"], body: ["This page publishes no unapproved rate or commitment.", "لا تنشر هذه الصفحة سعرًا أو التزامًا غير معتمد."] },
    ],
  },
  resolution: {
    eyebrow: ["What gets agreed", "ما يُتفق عليه"],
    title: ["Five parts of a commercial scope.", "خمسة أجزاء للنطاق التجاري."],
    steps: [
      { title: ["Organisation", "المؤسسة"], body: ["Which legal entities, properties or supply categories the workspace covers.", "أي الكيانات القانونية والفنادق أو فئات التوريد تشملها المساحة."] },
      { title: ["People and authority", "الأشخاص والصلاحيات"], body: ["Who can prepare, approve, order, receive and review, and the limits attached to each role.", "من يعد ويعتمد ويأمر ويستلم ويراجع، والحدود المرتبطة بكل دور."] },
      { title: ["Operating scope", "نطاق التشغيل"], body: ["The modules and handoffs being activated, including any controlled partner data-sharing.", "الوحدات والتسليمات التي تُفعّل، بما في ذلك أي مشاركة بيانات مضبوطة مع شريك."] },
      { title: ["Commercial terms", "الشروط التجارية"], body: ["The agreed basis for use of the service and the responsibilities of each party.", "الأساس المتفق عليه لاستخدام الخدمة ومسؤوليات كل طرف."] },
      { title: ["Funding boundary", "حد التمويل"], body: ["Any referral is separate from the platform agreement, and the funder's own terms govern its decision.", "أي إحالة منفصلة عن اتفاق المنصة، وشروط الممول تحكم قراره."] },
    ],
  },
  close: {
    title: ["Agree the scope before activation.", "اتفق على النطاق قبل التفعيل."],
    body: ["Talk to the team about the organisation, the properties and the controls you need.", "تحدث إلى الفريق عن المؤسسة والفنادق والضوابط التي تحتاجها."],
    actions: [
      { label: ["Talk to the team", "تحدث إلى الفريق"], href: "/contact" },
      { label: ["Open a workspace", "افتح مساحة عمل"], href: "/register", variant: "link" },
    ],
  },
};

export const hotelsJoinContent: PainLedContent = {
  image: { src: "/category-hotel-technology.webp", alt: ["Hotel technology workspace", "مساحة تقنية فندقية"] },
  eyebrow: ["Join · Hotels", "الانضمام · الفنادق"],
  title: [
    "Turn a hotel need into one controlled record.",
    "حوّل احتياج الفندق إلى سجل واحد محكم.",
  ],
  lead: [
    "Create requirements, route approval and keep delivery evidence with the purchase. The first question is which side of the market you are on, and the setup changes from there.",
    "أنشئ المتطلبات، ووجه الاعتماد، واحفظ دليل التسليم مع الشراء. السؤال الأول عن جانبك في السوق، ويتغير الإعداد من هناك.",
  ],
  actions: [
    { label: ["Create a hotel workspace", "أنشئ مساحة فندق"], href: "/hotels/signup" },
    { label: ["Join as a supplier", "انضم كمورّد"], href: "/suppliers/signup", variant: "link" },
  ],
  problems: {
    eyebrow: ["What you get on day one", "ما تحصل عليه من اليوم الأول"],
    title: ["Three records, connected from the start.", "ثلاثة سجلات متصلة من البداية."],
    items: [
      { title: ["Requirements", "المتطلبات"], body: ["Written with quantity, specification and delivery date, against the property that will receive.", "مكتوبة بالكمية والمواصفات وموعد التسليم، مرتبطة بالفندق الذي سيستلم."] },
      { title: ["Approvals", "الاعتمادات"], body: ["Routed to the person named on the record, with the version they approved kept visible.", "توجه إلى الشخص المذكور على السجل، مع بقاء النسخة التي اعتمدها ظاهرة."] },
      { title: ["Delivery evidence", "دليل التسليم"], body: ["Count, condition and photos kept with the purchase record, not in a separate folder.", "العدد والحالة والصور محفوظة مع سجل الشراء، لا في مجلد منفصل."] },
    ],
  },
  resolution: {
    eyebrow: ["Guided setup", "إعداد موجه"],
    title: ["One question at a time.", "سؤال واحد في كل خطوة."],
    steps: [
      { title: ["Choose hotel, group or procurement team", "اختر فندقًا أو مجموعة أو فريق مشتريات"], body: ["The answer decides which setup you get, so a hotel never fills in supplier fields.", "الإجابة تحدد الإعداد الذي تحصل عليه، فلا يملأ الفندق حقول المورّد."], owner: ["Step 1", "الخطوة 1"] },
      { title: ["Name the organisation", "سمِّ المؤسسة"], body: ["The legal entity and the properties it covers.", "الكيان القانوني والفنادق المشمولة."], owner: ["Step 2", "الخطوة 2"] },
      { title: ["Identify the approvers", "حدد المعتمدين"], body: ["The people who may commit spend, and the limits on each role.", "الأشخاص الذين يجوز لهم الالتزام بالإنفاق، وحدود كل دور."], owner: ["Step 3", "الخطوة 3"] },
      { title: ["Record the first requirement", "سجّل أول متطلب"], body: ["Quantity, specification and delivery need, on the record.", "الكمية والمواصفات وحاجة التسليم على السجل."], owner: ["Step 4", "الخطوة 4"] },
    ],
  },
  boundaries: {
    eyebrow: ["Honest scope", "نطاق صادق"],
    title: ["What registration does not do.", "ما لا يفعله التسجيل."],
    items: [
      { title: ["No role change on sign-up", "لا تغيير للدور عند التسجيل"], body: ["Registering never edits an existing account or gives access to another organisation.", "التسجيل لا يعدل حسابًا قائمًا ولا يمنح وصولًا لمؤسسة أخرى."] },
      { title: ["No purchase without authority", "لا شراء دون صلاحية"], body: ["The approval gate is required before an order stands.", "بوابة الاعتماد مطلوبة قبل قيام الأمر."] },
      { title: ["No credit created by registering", "لا ائتمان ينشأ بالتسجيل"], body: ["Any financing path is separate and provider-controlled.", "أي مسار تمويل منفصل ويديره المزوّد."] },
      { title: ["Nothing bought or sold on day one", "لا يُشترى أو يُباع شيء في اليوم الأول"], body: ["The workspace records requirements and approvals first.", "تسجل المساحة المتطلبات والاعتمادات أولًا."] },
    ],
  },
  close: {
    title: ["Create the hotel workspace.", "أنشئ مساحة الفندق."],
    body: ["For hotel groups, properties and authorised procurement teams.", "لمجموعات الفنادق والفنادق وفرق المشتريات المعتمدة."],
    actions: [
      { label: ["Create a hotel workspace", "إنشاء مساحة فندق"], href: "/hotels/signup" },
      { label: ["Access boundaries", "حدود الوصول"], href: "/security-overview", variant: "link" },
    ],
  },
};

export const founderContent: PainLedContent = {
  image: { src: "/hovin-receiving-field.jpg", alt: ["Hotel team member recording a delivery on a phone", "عضو فريق فندقي يسجل تسليمًا على الهاتف"] },
  eyebrow: ["The work behind the network", "العمل وراء الشبكة"],
  title: [
    "Built around real hospitality operations.",
    "مبني حول عمليات ضيافة حقيقية.",
  ],
  lead: [
    "The product is being developed around practical hotel work: clear requirements, accountable approvals and a record of what was actually received. Not a catalogue pretending to be a procurement system.",
    "يُطوّر المنتج حول عمل الفندق العملي: متطلبات واضحة، واعتمادات قابلة للمساءلة، وسجل لما وصل فعلًا. لا كتالوج يدعي أنه نظام مشتريات.",
  ],
  actions: [
    { label: ["Read the platform", "اقرأ عن المنصة"], href: "/platform" },
    { label: ["Contact the team", "تواصل مع الفريق"], href: "/contact", variant: "link" },
  ],
  problems: {
    eyebrow: ["What we heard", "ما سمعناه"],
    title: ["The people doing the work described the same gaps.", "الأشخاص الذين يؤدون العمل وصفوا الفجوات نفسها."],
    items: [
      { title: ["Procurement lives in messages", "المشتريات تعيش في الرسائل"], body: ["Requirements, quotes and approvals are spread across chats and inboxes that nobody can reconstruct later.", "المتطلبات والعروض والاعتمادات موزعة على محادثات وبريد لا يمكن إعادة تركيبها لاحقًا."] },
      { title: ["Receiving is the weakest link", "الاستلام هو الحلقة الأضعف"], body: ["What actually arrived is recorded on paper or in a photo, disconnected from the order and the invoice.", "ما وصل فعلًا يُسجل على ورق أو صورة، منفصلًا عن الأمر والفاتورة."] },
      { title: ["Finance starts from zero", "المالية تبدأ من الصفر"], body: ["The invoice is checked against a memory of the agreement, not the agreement itself.", "تُفحص الفاتورة مقابل ذكرى الاتفاق، لا مقابل الاتفاق نفسه."] },
    ],
  },
  resolution: {
    eyebrow: ["How we are building", "كيف نبني"],
    title: ["Evidence before claims.", "الأدلة قبل الادعاءات."],
    steps: [
      { title: ["Start from the operational record", "ابدأ من السجل التشغيلي"], body: ["Requirements, approvals and receiving evidence come first.", "المتطلبات والاعتمادات ودليل الاستلام تأتي أولًا."] },
      { title: ["Make each handoff attributable", "اجعل كل تسليم منسوبًا"], body: ["The record shows who acted, when and against which version.", "يبين السجل من تصرف ومتى وعلى أي نسخة."] },
      { title: ["Keep decision rights where they belong", "أبقِ حقوق القرار في مكانها"], body: ["Approval stays with the hotel, credit with the funder, movement with the carrier.", "يبقى الاعتماد للفندق، والائتمان للممول، والحركة للناقل."] },
      { title: ["Describe only what is live", "اوصف فقط ما هو فعال"], body: ["If a capability is not connected or verified, the product says so.", "إذا كانت القدرة غير متصلة أو غير متحققة، يقول المنتج ذلك."] },
    ],
  },
  close: {
    title: ["Build the evidence trail with the team.", "ابنِ مسار الأدلة مع الفريق."],
    body: ["Hotels and suppliers can register directly; carriers and funders connect through controlled onboarding.", "تسجل الفنادق والموردون مباشرة، ويتصل الناقلون والممولون عبر إعداد مضبوط."],
    actions: [
      { label: ["Open a workspace", "افتح مساحة عمل"], href: "/register" },
      { label: ["About the company", "عن الشركة"], href: "/about", variant: "link" },
    ],
  },
};

export const sandboxContent: PainLedContent = {
  image: { src: "/hero-chess-plate.png", alt: ["A decision on the board", "قرار على الرقعة"] },
  eyebrow: ["Platform", "المنصة"],
  title: [
    "See the workflow before connecting a property.",
    "شاهد سير العمل قبل ربط فندق.",
  ],
  lead: [
    "This page explains the request, comparison, approval and receiving stages. Live organisation data stays behind authentication, and the walkthrough shows the shape of the record without exposing a real purchase.",
    "تشرح هذه الصفحة مراحل الطلب والمقارنة والاعتماد والاستلام. تبقى بيانات المؤسسة الحية خلف المصادقة، ويعرض المسار شكل السجل دون كشف شراء حقيقي.",
  ],
  actions: [
    { label: ["View the platform", "اعرض المنصة"], href: "/platform" },
    { label: ["Open a workspace", "افتح مساحة عمل"], href: "/register", variant: "link" },
  ],
  problems: {
    eyebrow: ["Four stages", "أربع مراحل"],
    title: ["What the record shows.", "ما يعرضه السجل."],
    items: [
      { title: ["Request", "الطلب"], body: ["Quantity, specification and delivery need, stated once by the hotel.", "الكمية والمواصفات وحاجة التسليم، يذكرها الفندق مرة واحدة."] },
      { title: ["Comparison", "المقارنة"], body: ["Supplier answers on the same line, with price, terms and lead time together.", "ردود الموردين على السطر نفسه، بالسعر والشروط ومدة التوريد معًا."] },
      { title: ["Approval", "الاعتماد"], body: ["The named approver acts on the record, with the version kept visible.", "يتصرف المعتمد المحدد على السجل، وتبقى النسخة ظاهرة."] },
      { title: ["Receiving", "الاستلام"], body: ["Count, condition and evidence recorded by the property against the order.", "العدد والحالة والدليل يسجلها الفندق على الأمر."] },
    ],
  },
  resolution: {
    eyebrow: ["What stays protected", "ما يبقى محميًا"],
    title: ["A walkthrough, not a leak.", "مسار، وليس تسريبًا."],
    steps: [
      { title: ["No live customer data", "لا بيانات عملاء حية"], body: ["The stages describe the product path; they do not display another organisation's records.", "تصف المراحل مسار المنتج، ولا تعرض سجلات مؤسسة أخرى."] },
      { title: ["No supplier identity before execution", "لا هوية مورّد قبل التنفيذ"], body: ["Buyer-facing discovery and RFQ flows keep vendor identity private until the authorised stage.", "تحفظ مسارات الاكتشاف وطلب العرض هوية المورّد حتى المرحلة المخولة."] },
      { title: ["No binding offer in public", "لا عرض ملزم في العلن"], body: ["Prices, stock and terms stay inside the authenticated workspace.", "الأسعار والمخزون والشروط تبقى داخل مساحة العمل المصادق عليها."] },
      { title: ["No approval by software", "لا اعتماد من البرنامج"], body: ["A person named on the record approves the commitment.", "شخص مذكور على السجل يعتمد الالتزام."] },
    ],
  },
  close: {
    title: ["Run it with your own requirement.", "نفذه بمتطلبك."],
    body: ["Create a workspace and walk the same path with your organisation's own data.", "أنشئ مساحة عمل واتبع المسار نفسه ببيانات مؤسستك."],
    actions: [
      { label: ["Open a workspace", "افتح مساحة عمل"], href: "/register" },
      { label: ["Product walkthrough", "مسار المنتج"], href: "/walkthrough", variant: "link" },
    ],
  },
};
