import { HovinApiError } from "../api/hovin";

export type AssistantLanguage = "en" | "ar";

export function assistantErrorMessage(error: unknown, language: AssistantLanguage): string {
  const arabic = language === "ar";
  if (error instanceof HovinApiError) {
    if (error.status === 401) return arabic ? "انتهت جلسة الحساب. سجّل الدخول مرة أخرى." : "Your account session could not be verified. Sign in again.";
    if (error.status === 403) return arabic ? "هذا الحساب لا يملك صلاحية استخدام المساعد." : "This account does not have permission to use the assistant.";
    if (error.status === 503) return arabic ? "نموذج الذكاء الاصطناعي غير متاح الآن. لم تُقدّم إجابة." : "The AI model is unavailable now. No answer was generated.";
  }
  return arabic ? "تعذّر جلب إجابة موثّقة. تحقّق من الاتصال وحاول مجدداً." : "Could not retrieve a verified answer. Check your connection and try again.";
}

export const assistantCopy = {
  en: {
    title: "HOVIN intelligence",
    description: "Ask about records this account is authorized to see.",
    boundary: "Read-only guidance. Requests, orders, approvals and payments stay in their own workflows.",
    prompt: "Ask about your procurement work",
    send: "Ask HOVIN",
    thinking: "Checking available records…",
    empty: "Ask a question to see an answer from the connected assistant.",
    source: "Server records checked",
    noSource: "No account record source was returned",
    links: "Open a workflow",
    catalog: "Catalogue",
    quotes: "Quotes",
    rfqs: "RFQs",
    orders: "Orders",
    requests: "Requests",
    questionOne: "What open RFQs and orders can you verify for this account?",
    questionTwo: "Which procurement signals can you verify, and when were they observed?",
  },
  ar: {
    title: "ذكاء HOVIN",
    description: "اسأل عن السجلات التي يحق لهذا الحساب رؤيتها.",
    boundary: "إرشاد للقراءة فقط. تبقى الطلبات والأوامر والموافقات والمدفوعات في مساراتها المعتمدة.",
    prompt: "اسأل عن عمل المشتريات",
    send: "اسأل HOVIN",
    thinking: "جارٍ فحص السجلات المتاحة…",
    empty: "اطرح سؤالاً لعرض إجابة من المساعد المتصل.",
    source: "سجلات الخادم التي فُحصت",
    noSource: "لم يُرجع الخادم مصدر سجلات لهذا الحساب",
    links: "افتح مسار عمل",
    catalog: "الدليل",
    quotes: "العروض",
    rfqs: "طلبات الأسعار",
    orders: "الأوامر",
    requests: "الطلبات",
    questionOne: "ما طلبات الأسعار والأوامر المفتوحة التي يمكنك التحقق منها لهذا الحساب؟",
    questionTwo: "ما إشارات المشتريات التي يمكنك التحقق منها، ومتى رُصدت؟",
  },
} as const;
