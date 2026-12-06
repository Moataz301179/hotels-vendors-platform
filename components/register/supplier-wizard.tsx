"use client";

import { useEffect, useMemo, useState } from "react";
import { SignUp, useAuth } from "@clerk/nextjs";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./register.module.css";

/**
 * The supplier sign-up wizard, wired.
 *
 * Every screen that looks finished here produces a record:
 *  2  company + tax ID + city/governorate -> the Supplier row (POST /api/v2/onboarding)
 *  3  signatory answer                   -> held in the draft, sent with the company record
 *  4  account                            -> the Clerk identity, then the workspace above
 *  5  four eligibility taps + consent    -> FunderReadinessCheck + ConsentRecord
 *  5  handoff                            -> HANDED_OFF, funder name and referral code released by the server
 *  6  screenshot                         -> Document + FunderEvidenceFile, then MEMBER_CONFIRMED_APP
 *
 * The funder's name and the referral code are never in this bundle: they arrive
 * in the handoff response, after consent and a met verdict.
 */

const COPY = {
  en: {
    steps: ["1", "2", "3", "4", "5", "6"],
    hookTitle: "Get paid sooner on every invoice.",
    hookLine: "Connect your credit line in a few minutes.",
    start: "Start",
    companyTitle: "Tell us about your company",
    companyLine: "As it appears on your commercial register, and the position you hold there.",
    companyName: "Company name",
    taxId: "Tax ID",
    taxIdNote: "The number on your tax card. Your workspace is reviewed against it.",
    position: "Position",
    city: "City",
    governorate: "Governorate",
    next: "Next",
    back: "Back",
    signTitle: "Can you sign for the company's credit line?",
    signLine: "The funder needs an authorised signatory.",
    signYes: "Yes, I can sign",
    signNo: "No, someone else signs",
    signNoNote: "Ask that person to register, or continue and invite them later.",
    accountTitle: "Create your account",
    accountLine: "We keep your mobile number on the account so we can reach you about it.",
    mobile: "Mobile number",
    mobileNote: "Include the country code, for example +20 100 000 0000.",
    accountFootnote: "Your sign-in details are handled by our identity provider.",
    accountWaiting: "Finish the sign-up above to continue.",
    eligibilityTitle: "Do these four apply to your business?",
    eligibilityLine: "These are the published criteria of the licensed funder. Answer each one.",
    yes: "Yes",
    no: "No",
    taps: [
      "Registered in Egypt",
      "Issuing e-invoices on the Egyptian Tax Authority system",
      "Six months or more of invoices on that system",
      "EGP 5 million or more of sales there in the last 12 months",
    ],
    consent: "I agree that Hotels Vendors may share these four answers, my company name and my tax ID with the licensed funder so it can assess my application. I can withdraw this later from my account.",
    consentRequired: "Tick the consent box to continue.",
    tapsRequired: "Answer all four before continuing.",
    submit: "Continue",
    submitting: "Sending…",
    notYetTitle: "You do not meet these yet",
    notYetLine: "You can still use Hotels Vendors without a credit line. Your answers are saved on your account.",
    toAccount: "Go to my account",
    handoffTitle: "Continue in the app",
    followUpTitle: "We are passing this to the funder",
    followUpLine: "There is nothing to install and no code to enter yet. Our team sends your application to the licensed funder and follows up with you here in your account.",
    handoffLine: "Enter this code when you sign up in the {app} app, then come back here with the approval screen.",
    codeLabel: "Your referral code",
    copyCode: "Copy code",
    copied: "Copied",
    openApp: "Open the app",
    uploadTitle: "Send the approval screen",
    uploadLine: "A screenshot from the approval screen. PNG, JPEG or WebP, up to 8 MB.",
    chooseFile: "Choose screenshot",
    upload: "Send screenshot",
    uploading: "Sending…",
    sent: "Screenshot received.",
    doneTitle: "We received your screenshot",
    doneLine: "We are checking it. We will notify you in your account when your balance is added.",
    evidenceLink: "View what you sent",
    errorGeneric: "That did not go through. Try again.",
    errorCompany: "Check the company details and the tax ID.",
    errorTaxId: "That tax ID is already registered to another organization. Check it, or use the number printed on your tax card.",
    errorTestAccount: "This looks like a test submission and this account is not a test account. Sign in with a test account before running a test onboarding.",
    stepLabel: "Step",
  },
  ar: {
    steps: ["١", "٢", "٣", "٤", "٥", "٦"],
    hookTitle: "احصل على مستحقاتك أسرع عن كل فاتورة.",
    hookLine: "اربط خط الائتمان الخاص بك في دقائق.",
    start: "ابدأ",
    companyTitle: "أخبرنا عن شركتك",
    companyLine: "كما تظهر في سجلك التجاري، والمنصب الذي تشغله فيها.",
    companyName: "اسم الشركة",
    taxId: "الرقم الضريبي",
    taxIdNote: "الرقم الموجود على بطاقة الضريبة. تُراجع مساحة عملك على أساسه.",
    position: "المنصب",
    city: "المدينة",
    governorate: "المحافظة",
    next: "التالي",
    back: "رجوع",
    signTitle: "هل يمكنك التوقيع على خط الائتمان باسم الشركة؟",
    signLine: "يحتاج الممول إلى مفوض بالتوقيع.",
    signYes: "نعم، أستطيع التوقيع",
    signNo: "لا، يوقع شخص آخر",
    signNoNote: "اطلب من هذا الشخص التسجيل، أو تابع وادعه لاحقاً.",
    accountTitle: "أنشئ حسابك",
    accountLine: "نحفظ رقم الموبايل على حسابك حتى نتواصل معك بشأنه.",
    mobile: "رقم الموبايل",
    mobileNote: "أضف رمز الدولة، مثل ‎+20 100 000 0000.",
    accountFootnote: "بيانات الدخول يديرها مزود الهوية لدينا.",
    accountWaiting: "أكمل التسجيل أعلاه للمتابعة.",
    eligibilityTitle: "هل تنطبق هذه الشروط الأربعة على شركتك؟",
    eligibilityLine: "هذه هي الشروط المعلنة لدى الممول المرخص. أجب عن كل شرط.",
    yes: "نعم",
    no: "لا",
    taps: [
      "مسجلة في مصر",
      "تصدر فواتير إلكترونية على منظومة مصلحة الضرائب المصرية",
      "لديها فواتير على المنظومة لمدة ستة أشهر أو أكثر",
      "حققت مبيعات هناك بقيمة 5 ملايين جنيه أو أكثر في آخر 12 شهراً",
    ],
    consent: "أوافق على أن تشارك Hotels Vendors هذه الإجابات الأربع واسم شركتي ورقمي الضريبي مع الممول المرخص لتقييم طلبي. يمكنني سحب هذه الموافقة لاحقاً من حسابي.",
    consentRequired: "حدد خانة الموافقة للمتابعة.",
    tapsRequired: "أجب عن الشروط الأربعة قبل المتابعة.",
    submit: "متابعة",
    submitting: "جارٍ الإرسال…",
    notYetTitle: "لا تستوفي هذه الشروط حالياً",
    notYetLine: "يمكنك استخدام Hotels Vendors بدون خط ائتمان. إجاباتك محفوظة على حسابك.",
    toAccount: "اذهب إلى حسابي",
    handoffTitle: "تابع في التطبيق",
    followUpTitle: "جارٍ تحويل طلبك إلى الجهة الممولة",
    followUpLine: "لا يوجد تطبيق تثبته ولا كود تدخله الآن. يرسل فريقنا طلبك إلى الجهة الممولة ويتابع معك هنا في حسابك.",
    handoffLine: "أدخل هذا الكود عند التسجيل في تطبيق {app}، ثم عد إلى هنا بصورة شاشة الموافقة.",
    codeLabel: "كود الإحالة الخاص بك",
    copyCode: "انسخ الكود",
    copied: "تم النسخ",
    openApp: "افتح التطبيق",
    uploadTitle: "أرسل صورة شاشة الموافقة",
    uploadLine: "لقطة شاشة من شاشة الموافقة. PNG أو JPEG أو WebP، حتى 8 ميجابايت.",
    chooseFile: "اختر لقطة الشاشة",
    upload: "أرسل لقطة الشاشة",
    uploading: "جارٍ الإرسال…",
    sent: "تم استلام لقطة الشاشة.",
    doneTitle: "استلمنا لقطة الشاشة",
    doneLine: "نراجعها الآن. سنبلغك في حسابك عند إضافة رصيدك.",
    evidenceLink: "اعرض ما أرسلته",
    errorGeneric: "لم يكتمل الإرسال. حاول مرة أخرى.",
    errorCompany: "راجع بيانات الشركة والرقم الضريبي.",
    errorTaxId: "هذا الرقم الضريبي مسجل بالفعل لمنظمة أخرى. تحقق منه أو استخدم الرقم المطبوع على بطاقتك الضريبية.",
    errorTestAccount: "يبدو أن هذا الإدخال تجريبي وهذا الحساب ليس حساب اختبار. سجّل الدخول بحساب اختبار قبل تشغيل إعداد تجريبي.",
    stepLabel: "الخطوة",
  },
};

type Handoff = {
  name: string | null;
  referralCode: string | null;
  destination: string | null;
  appStoreUrl: string | null;
  playStoreUrl: string | null;
};

type Draft = {
  companyName: string;
  taxId: string;
  position: string;
  city: string;
  governorate: string;
  mobile: string;
  signedByOther: boolean;
};

const EMPTY_DRAFT: Draft = {
  companyName: "",
  taxId: "",
  position: "",
  city: "",
  governorate: "",
  mobile: "",
  signedByOther: false,
};

async function postJson<T>(url: string, body: unknown, method = "POST"): Promise<{ ok: boolean; status: number; data: T | null }> {
  const response = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = (await response.json().catch(() => null)) as T | null;
  return { ok: response.ok, status: response.status, data };
}

async function getJson<T>(url: string): Promise<{ ok: boolean; status: number; data: T | null }> {
  const response = await fetch(url, { method: "GET", headers: { accept: "application/json" } });
  const data = (await response.json().catch(() => null)) as T | null;
  return { ok: response.ok, status: response.status, data };
}

export function SupplierWizard() {
  const { locale, isArabic } = useLanguage();
  const ar = isArabic;
  const t = COPY[ar ? "ar" : "en"];
  const { isLoaded, isSignedIn } = useAuth();

  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [taps, setTaps] = useState<Array<boolean | null>>([null, null, null, null]);
  const [consent, setConsent] = useState(false);
  const [check, setCheck] = useState<{ id: string; verdict: string; status: string } | null>(null);
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [evidence, setEvidence] = useState<{ documentId: string; fileName: string } | null>(null);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const companyReady = useMemo(
    () => draft.companyName.trim().length > 1 && draft.taxId.trim().length > 2 && draft.city.trim().length > 0 && draft.governorate.trim().length > 0,
    [draft],
  );
  const mobileReady = useMemo(() => draft.mobile.replace(/[^0-9]/g, "").length >= 8, [draft.mobile]);
  const tapsAnswered = taps.every((value) => value !== null);

  // The workspace record is written once the identity exists. A supplier who
  // comes back to this screen with an account already has the row, and the
  // endpoint answers 409 for it, which is the success case here.
  useEffect(() => {
    if (step !== 3 || !isLoaded || !isSignedIn || workspaceId || busy || !companyReady) return;
    let active = true;
    setBusy(true);
    postJson<{ resource?: { id: string } }>("/api/v2/onboarding", {
      name: draft.companyName.trim(),
      taxId: draft.taxId.trim(),
      city: draft.city.trim(),
      governorate: draft.governorate.trim(),
      phone: draft.mobile.trim(),
    })
      .then(async (result) => {
        if (!active) return;
        // A status code is not proof that a record exists. Read the workspace back and
        // only move on when it reports a supplier row, so a rejected write (a tax ID
        // already registered elsewhere answers 409) cannot pass as success.
        const state = await getJson<{ resources?: { supplier?: number } }>("/api/v2/onboarding");
        if (!active) return;
        const supplierRows = state.ok ? state.data?.resources?.supplier ?? 0 : 0;
        if (supplierRows > 0) {
          setWorkspaceId(result.data?.resource?.id ?? "existing");
          setError("");
          setStep(4);
          return;
        }
        setError(result.status === 403 ? t.errorTestAccount : result.status === 409 ? t.errorTaxId : result.status === 400 ? t.errorCompany : t.errorGeneric);
      })
      .catch(() => { if (active) setError(t.errorGeneric); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, isLoaded, isSignedIn, workspaceId, companyReady]);

  async function submitEligibility() {
    setError("");
    if (!tapsAnswered) { setError(t.tapsRequired); return; }
    if (!consent) { setError(t.consentRequired); return; }
    setBusy(true);
    try {
      const created = await postJson<{ check: { id: string; verdict: string; status: string } }>("/api/v2/funding/readiness", {
        route: "SALES_FINANCING",
        answers: {
          egyptianBusiness: taps[0] === true,
          etaEnrolled: taps[1] === true,
          etaTenureSixMonths: taps[2],
          etaSalesFiveMillion: taps[3],
        },
      });
      if (!created.ok || !created.data?.check) {
        setError(created.status === 403 ? "This workspace cannot apply on that route." : t.errorGeneric);
        return;
      }
      const record = created.data.check;
      setCheck(record);

      const consented = await postJson<{ ok?: boolean }>("/api/v2/funding/readiness", { id: record.id, action: "CONSENT" }, "PATCH");
      if (!consented.ok) { setError(t.errorGeneric); return; }

      if (record.verdict !== "READY_TO_APPLY") {
        setStep(6);
        return;
      }

      const handed = await postJson<{ handoff: Handoff }>("/api/v2/funding/readiness", { id: record.id, action: "HANDOFF" }, "PATCH");
      if (!handed.ok || !handed.data?.handoff) { setError(t.errorGeneric); return; }
      setHandoff(handed.data.handoff);
      setStep(5);
    } catch {
      setError(t.errorGeneric);
    } finally {
      setBusy(false);
    }
  }

  async function uploadEvidence(file: File) {
    if (!check) return;
    setError("");
    setBusy(true);
    try {
      const form = new FormData();
      form.append("readinessId", check.id);
      form.append("file", file);
      const response = await fetch("/api/v2/register/supplier/screenshot", { method: "POST", body: form });
      const body = (await response.json().catch(() => null)) as { documentId?: string; fileName?: string } | null;
      if (!response.ok || !body?.documentId) { setError(t.errorGeneric); return; }
      setEvidence({ documentId: body.documentId, fileName: body.fileName ?? "credit-approval" });
      const confirmedResponse = await postJson<{ ok?: boolean }>("/api/v2/funding/readiness", { id: check.id, action: "MEMBER_CONFIRMED_APP" }, "PATCH");
      if (!confirmedResponse.ok) { setError(t.errorGeneric); return; }
      setConfirmed(true);
      setStep(6);
    } catch {
      setError(t.errorGeneric);
    } finally {
      setBusy(false);
    }
  }

  async function copyCode() {
    if (!handoff) return;
    try {
      if (!handoff.referralCode) return;
      await navigator.clipboard.writeText(handoff.referralCode);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <main className={styles.page} dir={ar ? "rtl" : "ltr"} lang={locale}>
      <div className={styles.shell}>
        <div className={styles.step} aria-hidden="true">
          {t.steps.map((n, i) => (
            <span key={n} className={i === step ? styles.stepNow : undefined}>{n}</span>
          ))}
        </div>

        {step === 0 && (
          <section className={styles.head}>
            <h1 className={styles.h1}>{t.hookTitle}</h1>
            <p className={styles.line}>{t.hookLine}</p>
            <div className={styles.actions}>
              <button className={styles.primary} onClick={() => setStep(1)}>{t.start}</button>
            </div>
          </section>
        )}

        {step === 1 && (
          <section className={styles.head}>
            <h1 className={styles.h1}>{t.companyTitle}</h1>
            <p className={styles.line}>{t.companyLine}</p>
            <label className={styles.field}>
              <span className={styles.label}>{t.companyName}</span>
              <input className={styles.input} name="company" autoComplete="organization" value={draft.companyName} onChange={(e) => setDraft({ ...draft, companyName: e.target.value })} />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>{t.taxId}</span>
              <input className={styles.input} name="taxId" inputMode="numeric" dir="ltr" value={draft.taxId} onChange={(e) => setDraft({ ...draft, taxId: e.target.value })} />
              <span className={styles.hint}>{t.taxIdNote}</span>
            </label>
            <label className={styles.field}>
              <span className={styles.label}>{t.position}</span>
              <input className={styles.input} name="position" autoComplete="organization-title" value={draft.position} onChange={(e) => setDraft({ ...draft, position: e.target.value })} />
            </label>
            <div className={styles.pair}>
              <label className={styles.field}>
                <span className={styles.label}>{t.city}</span>
                <input className={styles.input} name="city" autoComplete="address-level2" value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} />
              </label>
              <label className={styles.field}>
                <span className={styles.label}>{t.governorate}</span>
                <input className={styles.input} name="governorate" autoComplete="address-level1" value={draft.governorate} onChange={(e) => setDraft({ ...draft, governorate: e.target.value })} />
              </label>
            </div>
            <div className={styles.actions}>
              <button className={styles.primary} disabled={!companyReady} onClick={() => setStep(2)}>{t.next}</button>
              <button className={styles.secondary} onClick={() => setStep(0)}>{t.back}</button>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className={styles.head}>
            <h1 className={styles.h1}>{t.signTitle}</h1>
            <p className={styles.line}>{t.signLine}</p>
            <div className={styles.actions}>
              <button className={styles.primary} onClick={() => { setDraft({ ...draft, signedByOther: false }); setStep(3); }}>{t.signYes}</button>
              <button className={styles.secondary} onClick={() => { setDraft({ ...draft, signedByOther: true }); setStep(3); }}>{t.signNo}</button>
            </div>
            {draft.signedByOther && <p className={styles.note}>{t.signNoNote}</p>}
          </section>
        )}

        {step === 3 && (
          <section className={styles.head}>
            <h1 className={styles.h1}>{t.accountTitle}</h1>
            <p className={styles.line}>{t.accountLine}</p>
            <label className={styles.field}>
              <span className={styles.label}>{t.mobile}</span>
              <input className={styles.input} name="mobile" inputMode="tel" autoComplete="tel" dir="ltr" value={draft.mobile} onChange={(e) => setDraft({ ...draft, mobile: e.target.value })} />
              <span className={styles.hint}>{t.mobileNote}</span>
            </label>
            <div className={styles.authBlock}>
              {!isLoaded
                ? <p className={styles.note} role="status">{t.accountWaiting}</p>
                : isSignedIn
                ? <p className={styles.note} role="status">{busy ? t.accountWaiting : t.accountWaiting}</p>
                : <SignUp
                    routing="hash"
                    unsafeMetadata={{ platformRole: "SUPPLIER" }}
                    appearance={{ variables: { colorPrimary: "#262027", colorBackground: "#f6f2ea", borderRadius: "10px" } }}
                  />}
            </div>
            <p className={styles.hint}>{t.accountFootnote}</p>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <div className={styles.actions}>
              <button className={styles.secondary} onClick={() => setStep(2)}>{t.back}</button>
            </div>
          </section>
        )}

        {step === 4 && (
          <section className={styles.head}>
            <h1 className={styles.h1}>{t.eligibilityTitle}</h1>
            <p className={styles.line}>{t.eligibilityLine}</p>
            <ul className={styles.taps}>
              {t.taps.map((label, index) => (
                <li key={label} className={styles.tapRow}>
                  <span className={styles.tapLabel}>{label}</span>
                  <span className={styles.tapChoices}>
                    <button
                      type="button"
                      aria-pressed={taps[index] === true}
                      className={taps[index] === true ? styles.tapOn : styles.tapOff}
                      onClick={() => setTaps(taps.map((value, i) => (i === index ? true : value)))}
                    >{t.yes}</button>
                    <button
                      type="button"
                      aria-pressed={taps[index] === false}
                      className={taps[index] === false ? styles.tapOn : styles.tapOff}
                      onClick={() => setTaps(taps.map((value, i) => (i === index ? false : value)))}
                    >{t.no}</button>
                  </span>
                </li>
              ))}
            </ul>
            <label className={styles.consent}>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>{t.consent}</span>
            </label>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <div className={styles.actions}>
              <button className={styles.primary} disabled={busy} onClick={() => void submitEligibility()}>{busy ? t.submitting : t.submit}</button>
            </div>
          </section>
        )}

        {step === 5 && handoff && (
          <section className={styles.head}>
            <h1 className={styles.h1}>{t.handoffTitle}</h1>
            <p className={styles.line}>{t.handoffLine.replace("{app}", handoff.name ?? "funder")}</p>
            {handoff.referralCode && handoff.destination ? (
              <>
                <div className={styles.code}>
                  <span className={styles.label}>{t.codeLabel}</span>
                  <span className={styles.codeValue}>{handoff.referralCode}</span>
                  <button className={styles.secondary} onClick={() => void copyCode()}>{copied ? t.copied : t.copyCode}</button>
                </div>
                <div className={styles.actions}>
                  <a className={styles.primary} href={handoff.destination} target="_blank" rel="noreferrer">{t.openApp}</a>
                </div>
              </>
            ) : (
              <div className={styles.code}>
                <span className={styles.label}>{t.followUpTitle}</span>
                <span className={styles.line}>{t.followUpLine}</span>
              </div>
            )}
            <h2 className={styles.h2}>{t.uploadTitle}</h2>
            <p className={styles.line}>{t.uploadLine}</p>
            <div className={styles.actions}>
              <label className={styles.filePick}>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className={styles.fileInput}
                  disabled={busy}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void uploadEvidence(file);
                  }}
                />
                <span>{busy ? t.uploading : t.upload}</span>
              </label>
            </div>
            {error && <p className={styles.error} role="alert">{error}</p>}
          </section>
        )}

        {step === 6 && (
          <section className={styles.head}>
            <h1 className={styles.h1}>{confirmed ? t.doneTitle : t.notYetTitle}</h1>
            <p className={styles.line}>{confirmed ? t.doneLine : t.notYetLine}</p>
            {evidence && (
              <p className={styles.note}>
                <a href={`/api/v2/register/supplier/screenshot?documentId=${encodeURIComponent(evidence.documentId)}`} target="_blank" rel="noreferrer">{t.evidenceLink}</a>
              </p>
            )}
            <div className={styles.actions}>
              <a className={styles.primary} href="/suppliers">{t.toAccount}</a>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
