"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./register.module.css";

/**
 * The supplier sign-up wizard: hook, company and position, signatory, account,
 * credit line, screenshot. Copy is the copy lane's, unedited.
 *
 * Not wired yet, and deliberately: the account is created by the auth provider
 * (phone identity, live since c54c3726), the screenshot upload needs storage,
 * and the admin confirm action needs the queue. The screens are here so the
 * flow can be seen and rendered; the steps hold local state only.
 *
 * The Open Oliv button is absent on purpose. No Oliv app or site link has been
 * verified, so the screen offers Copy code only.
 */

const COPY = {
  en: {
    steps: ["1", "2", "3", "4", "5", "6"],
    hookTitle: "Get paid sooner on every invoice.",
    hookLine: "Connect your credit line in a few minutes.",
    start: "Start",
    companyTitle: "Tell us about your company",
    companyLine: "Company name, as it appears on your commercial register. Position, for example owner, general manager or finance manager.",
    companyName: "Company name",
    position: "Position",
    next: "Next",
    signTitle: "Can you sign for the company's credit line?",
    signLine: "The funder needs an authorised signatory.",
    signYes: "Yes, I can sign",
    signNo: "No, someone else signs",
    signNoNote: "Ask that person to register, or continue and invite them later.",
    accountTitle: "Create your account",
    accountLine: "Your name and company are already filled in.",
    mobile: "Mobile number",
    password: "Password",
    confirm: "Confirm password",
    createAccount: "Create account",
    creditTitle: "Connect your credit line",
    creditLine: "Sign up in the Oliv app with our code.",
    creditHeading: "Oliv accepts businesses that:",
    creditItems: [
      "registered in Egypt",
      "issue e-invoices on the Egyptian Tax Authority system",
      "have 6 months or more of invoices there",
      "had EGP 5 million or more in sales in the last 12 months",
    ],
    codeLabel: "Your referral code",
    copyCode: "Copy code",
    copied: "Copied",
    codeNote: "Enter the code when you sign up. Then come back here.",
    notEligible: "I do not meet these,",
    stillUsable: "You can still use Hotels Vendors without a credit line.",
    uploadTitle: "Send your Oliv approval",
    uploadLine: "Upload a screenshot of the approval screen in Oliv.",
    upload: "Upload screenshot",
    photo: "Take a photo",
    doneTitle: "We received your screenshot",
    doneLine: "We are checking it. We will notify you in your account when your balance is added.",
    toAccount: "Go to my account",
  },
  ar: {
    steps: ["1", "2", "3", "4", "5", "6"],
    hookTitle: "احصل على مستحقاتك أسرع عن كل فاتورة.",
    hookLine: "اربط خط الائتمان الخاص بك في دقائق.",
    start: "ابدأ",
    companyTitle: "أخبرنا عن شركتك",
    companyLine: "اسم الشركة كما يظهر في سجلك التجاري. المنصب، مثل مالك أو مدير عام أو مدير مالي.",
    companyName: "اسم الشركة",
    position: "المنصب",
    next: "التالي",
    signTitle: "هل يمكنك التوقيع على خط الائتمان باسم الشركة؟",
    signLine: "يحتاج الممول إلى مفوض بالتوقيع.",
    signYes: "نعم، أستطيع التوقيع",
    signNo: "لا، يوقع شخص آخر",
    signNoNote: "اطلب من هذا الشخص التسجيل، أو تابع وادعه لاحقاً.",
    accountTitle: "أنشئ حسابك",
    accountLine: "اسمك واسم شركتك مكتوبان بالفعل.",
    mobile: "رقم الموبايل",
    password: "كلمة المرور",
    confirm: "تأكيد كلمة المرور",
    createAccount: "إنشاء الحساب",
    creditTitle: "اربط خط الائتمان الخاص بك",
    creditLine: "سجل في تطبيق Oliv باستخدام كودنا.",
    creditHeading: "تقبل Oliv الشركات التي:",
    creditItems: [
      "مسجلة في مصر",
      "تصدر فواتير على منظومة الفاتورة الإلكترونية",
      "لديها فواتير على المنظومة لمدة 6 أشهر أو أكثر",
      "حققت مبيعات 5 ملايين جنيه أو أكثر في آخر 12 شهراً",
    ],
    codeLabel: "كود الإحالة الخاص بك",
    copyCode: "انسخ الكود",
    copied: "تم النسخ",
    codeNote: "أدخل الكود عند التسجيل. ثم عد إلى هنا.",
    notEligible: "لا أستوفي هذه الشروط،",
    stillUsable: "يمكنك استخدام Hotels Vendors بدون خط ائتمان.",
    uploadTitle: "أرسل موافقة Oliv",
    uploadLine: "ارفع لقطة شاشة لشاشة الموافقة في تطبيق Oliv.",
    upload: "رفع لقطة الشاشة",
    photo: "التقط صورة",
    doneTitle: "استلمنا لقطة الشاشة",
    doneLine: "نراجعها الآن. سنبلغك في حسابك عند إضافة رصيدك.",
    toAccount: "اذهب إلى حسابي",
  },
};

const REFERRAL_CODE = "CHV000";

export function SupplierWizard() {
  const { language } = useLanguage();
  const ar = language === "ar";
  const t = COPY[ar ? "ar" : "en"];
  const [step, setStep] = useState(0);
  const [signedByOther, setSignedByOther] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(REFERRAL_CODE);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className={styles.page} dir={ar ? "rtl" : "ltr"} lang={ar ? "ar" : "en"}>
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
            <label className={styles.field}><span className={styles.label}>{t.companyName}</span><input className={styles.input} name="company" autoComplete="organization" /></label>
            <label className={styles.field}><span className={styles.label}>{t.position}</span><input className={styles.input} name="position" autoComplete="organization-title" /></label>
            <div className={styles.actions}>
              <button className={styles.primary} onClick={() => setStep(2)}>{t.next}</button>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className={styles.head}>
            <h1 className={styles.h1}>{t.signTitle}</h1>
            <p className={styles.line}>{t.signLine}</p>
            <div className={styles.actions}>
              <button className={styles.primary} onClick={() => { setSignedByOther(false); setStep(3); }}>{t.signYes}</button>
              <button className={styles.secondary} onClick={() => { setSignedByOther(true); setStep(3); }}>{t.signNo}</button>
            </div>
            {signedByOther && <p className={styles.note}>{t.signNoNote}</p>}
          </section>
        )}

        {step === 3 && (
          <section className={styles.head}>
            <h1 className={styles.h1}>{t.accountTitle}</h1>
            <p className={styles.line}>{t.accountLine}</p>
            <label className={styles.field}><span className={styles.label}>{t.mobile}</span><input className={styles.input} name="mobile" inputMode="tel" autoComplete="tel" dir="ltr" /></label>
            <label className={styles.field}><span className={styles.label}>{t.password}</span><input className={styles.input} name="password" type="password" autoComplete="new-password" /></label>
            <label className={styles.field}><span className={styles.label}>{t.confirm}</span><input className={styles.input} name="confirm" type="password" autoComplete="new-password" /></label>
            <div className={styles.actions}>
              <button className={styles.primary} onClick={() => setStep(4)}>{t.createAccount}</button>
            </div>
          </section>
        )}

        {step === 4 && (
          <section className={styles.head}>
            <h1 className={styles.h1}>{t.creditTitle}</h1>
            <p className={styles.line}>{t.creditLine}</p>
            <p className={styles.note}><strong>{t.creditHeading}</strong></p>
            <ul className={styles.list}>{t.creditItems.map((item) => <li key={item}>{item}</li>)}</ul>
            <div className={styles.code}>
              <span className={styles.label}>{t.codeLabel}</span>
              <span className={styles.codeValue}>{REFERRAL_CODE}</span>
              <button className={styles.secondary} onClick={copyCode}>{copied ? t.copied : t.copyCode}</button>
            </div>
            <p className={styles.note}>{t.codeNote}</p>
            <p className={styles.note}>{t.notEligible} {t.stillUsable}</p>
            <div className={styles.actions}>
              <button className={styles.primary} onClick={() => setStep(5)}>{t.next}</button>
            </div>
          </section>
        )}

        {step === 5 && (
          <section className={styles.head}>
            <h1 className={styles.h1}>{t.uploadTitle}</h1>
            <p className={styles.line}>{t.uploadLine}</p>
            <div className={styles.actions}>
              <button className={styles.primary}>{t.upload}</button>
              <button className={styles.secondary}>{t.photo}</button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
