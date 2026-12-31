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
