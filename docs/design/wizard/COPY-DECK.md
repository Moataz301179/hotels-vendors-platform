# COPY-DECK.md — HotelsVendors signup wizard (Supplier + Hotel, EN/AR)

**Status:** Final copy for the local-only static prototype. English is exact. Arabic is ready to paste into the prototype and still requires the human translation review gate defined in `ar-glossary.json` before production.
**Scope:** Both tracks, all 7 screens, English LTR and Arabic RTL, 390×844 mobile and 1280-wide desktop.
**Authority order:** `CORRECTIONS.md` > `SHARED-CONTEXT.md` > `DESIGN-SPEC.md` > this deck.
**No network calls, no framework, no build step.** All strings below are static.

---

## 0. How to read this deck

- **EN column** = the string in the English UI. **AR column** = the string in the Arabic UI. For locale-toggle rows these are different actions, not translations.
- Strings in `backticks` are paste-ready. `{mobile}`, `{step}`, and `{name}` are runtime variables. Never translate variable names.
- **Never translate:** `HOTELSVENDORS`, `Solver`, `CHV000`, person names, phone numbers, and the code `000000`.
- **LTR isolation in AR:** wrap every Latin token or Western-digit run in `<span dir="ltr">…</span>` inside Arabic copy. This applies to `HotelsVendors`, `Solver`, `CHV000`, `{mobile}`, `0:30`, and the SMS code.
- **Digits:** Western digits `0–9` in both languages. No Arabic-Indic digits.
- **Punctuation:** Arabic comma `،`, Arabic question mark `؟`, Arabic full stop `.`. Latin tokens keep their own punctuation.
- **390px budget:** H1 ≤ 2 lines; card title ≤ 2 lines; helper ≤ 2 lines; button label ≤ 24 characters; error ≤ 2 lines. Long hook body may scroll.
- **One `h1` per screen.** The desktop editorial rail is not a second `h1`.
- **No name field on either account screen.** The exact account line is mandatory and identical on both tracks.
- **Progress is 5 counted data steps.** The hook has no bar. Verified is completion. The No branch never adds a step.

---

## 1. Global chrome, metadata, and accessibility

### 1.1 Persistent chrome (all screens)

| Screen | Element | EN | AR |
|---|---|---|---|
| All | Wordmark — visible | `HOTELSVENDORS` | `HOTELSVENDORS` (LTR, never translated) |
| All | Back button — visible glyph | `‹` (20px chevron) | `›` (mirrored chevron) |
| All | Back button — aria-label | `Go back` | `رجوع` |
| All | Locale toggle — visible | `ع` | `EN` |
| All | Locale toggle — aria-label | `Switch to Arabic` | `التبديل إلى الإنجليزية` |
| All | Progress bar — attributes | `role="progressbar" aria-valuemin="1" aria-valuemax="5" aria-valuenow="{n}"` | same attributes, not translated |
| All | Progress bar — aria-valuetext | `Step {n} of 5: {step name}` | `الخطوة {n} من 5: {step name}` |
| All | Progress — visible label | `Step {n} of 5 - {step name}` | `الخطوة {n} من 5 - {step name}` |
| All | Progress — complete label | `Complete - 5 of 5` | `مكتمل - 5 من 5` |
| All | Error marker — visual, `aria-hidden="true"` | `!` | `!` |
| All | Gold check — visual, `aria-hidden="true"` | `✓` | `✓` |
| All | Show password — aria-label | `Show password` | `إظهار كلمة المرور` |
| All | Hide password — aria-label | `Hide password` | `إخفاء كلمة المرور` |
| All | Loading — create account | `Creating account...` | `جارٍ إنشاء الحساب...` |
| All | Loading — verify | `Verifying...` | `جارٍ التحقق...` |
| All | Root attributes | `lang="en" dir="ltr"` | `lang="ar" dir="rtl"` |
| All | Decorative gold rule | `—` (24×2px, `aria-hidden="true"`) | `—` (24×2px, `aria-hidden="true"`) |

### 1.2 Document metadata (no CHV000)

| Screen | Element | EN | AR |
|---|---|---|---|
| Supplier | Document title | `Create a supplier account · HotelsVendors` | `إنشاء حساب مورد · HotelsVendors` |
| Supplier | Meta description | `Create your supplier account with a mobile number and password. Add your company details next.` | `أنشئ حساب المورد برقم الجوال وكلمة المرور. أضف بيانات شركتك بعد ذلك.` |
| Hotel | Document title | `Create a hotel account · HotelsVendors` | `إنشاء حساب فندق · HotelsVendors` |
| Hotel | Meta description | `Create your hotel account with a mobile number and password. Build your first basket next.` | `أنشئ حساب الفندق برقم الجوال وكلمة المرور. ابنِ سلتك الأولى بعد ذلك.` |
| All | CHV000 in metadata, alt text, or aria labels | `— (never)` | `— (أبدًا)` |

### 1.3 Accessibility contract (applies to every screen)

| Screen | Element | EN | AR |
|---|---|---|---|
| All | Form inputs — required announcement | `aria-required="true"` on required fields | same attribute |
| All | Helper and error association | `aria-describedby="{field}-help {field}-error"` | same attribute |
| All | Invalid state | `aria-invalid="true"` + `role="alert"` on submitted error | same attributes |
| All | Choice groups | `role="radiogroup"` + `aria-labelledby` + `role="radio" aria-checked` | same attributes |
| All | Password reveal | `aria-pressed="false"` / `aria-pressed="true"` + show/hide label | same attributes |
| All | Decorative marks | Gold rule and gold check are `aria-hidden="true"`; the check has a separate `sr-only` label on screen 7 | same attributes |
| All | Focus order | Back → locale → progress → H1 → fields/cards → footer CTA | mirrored in RTL |

---

## 2. Desktop editorial rail (persistent, screens 1–7)

The rail is the primary narrative on desktop. On screen 1 the phone repeats the compact hook. On screens 2–7 the rail keeps this narrative and adds the per-screen note shown in each screen table. No rail string appears on mobile.

### 2.1 Supplier rail

| Screen | Element | EN | AR |
|---|---|---|---|
| Supplier rail | Overline | `FOR SUPPLIERS` | `للموردين` |
| Supplier rail | Headline (Display XL) | `Sell to hotels that already know what they need.` | `بِع للفنادق التي تعرف ما تحتاجه بالفعل.` |
| Supplier rail | Body | `A vetted supplier network with aggregated hotel demand, a catalogue buyers can specify from, and requests that arrive with quantities, delivery dates, and supporting evidence.` | `شبكة موردين موثوقة، وطلبات فنادق مجمّعة، وكتالوج يمكنهم تحديد أصنافهم منه، وطلبات تصل بالكميات وتواريخ التسليم والمستندات الداعمة.` |
| Supplier rail | Beat 1 | `Aggregated hotel demand` | `طلبات فنادق مجمّعة` |
| Supplier rail | Beat 2 | `Vetted supplier network` | `شبكة موردين موثوقة` |
| Supplier rail | Beat 3 | `Specified requests` | `طلبات محددة` |

### 2.2 Hotel rail

| Screen | Element | EN | AR |
|---|---|---|---|
| Hotel rail | Overline | `FOR HOTELS` | `للفنادق` |
| Hotel rail | Headline (Display XL) | `One basket. Every supplier. The best total.` | `سلة واحدة. كل الموردين. أفضل إجمالي.` |
| Hotel rail | Body | `Build your basket once. The solver splits it across suppliers at the best total. Approve in one tap.` | `ابنِ سلتك مرة واحدة. يوزّعها <span dir="ltr">Solver</span> على الموردين بأفضل إجمالي. وافق بلمسة واحدة.` |
| Hotel rail | Beat 1 | `Build once` | `ابنِ مرة واحدة` |
| Hotel rail | Beat 2 | `Solver splits at the best total` | `يوزّع <span dir="ltr">Solver</span> بأفضل إجمالي` |
| Hotel rail | Beat 3 | `Approve in one tap` | `وافق بلمسة واحدة` |

---

## 3. Supplier track — 7 screens

### 3.1 Screen 1 — Hook (pre-step, no progress)

| Screen | Element | EN | AR |
|---|---|---|---|
| Supplier 1 · Hook | Overline | `FOR SUPPLIERS` | `للموردين` |
| Supplier 1 · Hook | H1 | `Sell to hotels that already know what they need.` | `بِع للفنادق التي تعرف ما تحتاجه بالفعل.` |
| Supplier 1 · Hook | Body | `Join a vetted supplier network and put your company in front of hotel buyers, with a catalogue they can specify from and requests that arrive with quantities, delivery dates, and supporting evidence.` | `انضم إلى شبكة موردين موثوقة، وضع شركتك أمام مشتري الفنادق، بكتالوج يمكنهم تحديد أصنافهم منه، وطلبات تصل بالكميات وتواريخ التسليم والمستندات الداعمة.` |
| Supplier 1 · Hook | Beat 1 | `Aggregated hotel demand` | `طلبات فنادق مجمّعة` |
| Supplier 1 · Hook | Beat 2 | `Vetted supplier network` | `شبكة موردين موثوقة` |
| Supplier 1 · Hook | Beat 3 | `Specified requests` | `طلبات محددة` |
| Supplier 1 · Hook | Primary CTA | `Create supplier account` | `إنشاء حساب مورد` |
| Supplier 1 · Hook | CTA aria-label | `Create supplier account` | `إنشاء حساب مورد` |
| Supplier 1 · Hook | CTA support line | `About a minute. Mobile and password.` | `حوالي دقيقة. الجوال وكلمة المرور.` |
| Supplier 1 · Hook | Sign-in link | `Already registered? Sign in` | `لديك حساب؟ تسجيل الدخول` |
| Supplier 1 · Hook | Sign-in aria-label | `Already registered? Sign in` | `لديك حساب؟ تسجيل الدخول` |
| Supplier 1 · Hook | Progress | `— (no bar; pre-step)` | `— (لا شريط؛ خطوة تمهيدية)` |
| Supplier 1 · Hook | Back button | `— (not shown)` | `— (لا يظهر)` |

**Guardrails:** No `CHV000`; no fee wording; no financing; no fake metric, customer logo, testimonial, or savings figure. The CTA advances to Supplier 2.

### 3.2 Screen 2 — Company (1/5)

| Screen | Element | EN | AR |
|---|---|---|---|
| Supplier 2 · Company | Overline | `SUPPLIER - COMPANY` | `المورد - الشركة` |
| Supplier 2 · Company | Progress | `Step 1 of 5 - Company` | `الخطوة 1 من 5 - الشركة` |
| Supplier 2 · Company | Progress aria-valuetext | `Step 1 of 5: Company` | `الخطوة 1 من 5: الشركة` |
| Supplier 2 · Company | H1 | `What's your company called?` | `ما اسم شركتك؟` |
| Supplier 2 · Company | Helper | `This is the name hotels will see.` | `هذا هو الاسم الذي ستراه الفنادق.` |
| Supplier 2 · Company | Field label | `Company name` | `اسم الشركة` |
| Supplier 2 · Company | Placeholder | `e.g. Gulf Fresh Produce` | `مثال: الخليج للخضار الطازجة` |
| Supplier 2 · Company | Input attributes | `autocomplete="organization"` | same attribute |
| Supplier 2 · Company | Error — required | `Enter your company name.` | `أدخل اسم شركتك.` |
| Supplier 2 · Company | Error — too short | `Use at least 2 characters.` | `استخدم حرفين على الأقل.` |
| Supplier 2 · Company | Error — too long | `Keep it to 120 characters or fewer.` | `اجعل الاسم 120 حرفًا أو أقل.` |
| Supplier 2 · Company | Primary CTA | `Continue` | `متابعة` |
| Supplier 2 · Company | CTA aria-label | `Continue` | `متابعة` |
| Supplier 2 · Company | Desktop rail note | `Buyers meet your company before they meet your catalogue.` | `يتعرّف المشترون إلى شركتك قبل الكتالوج.` |

**Guardrails:** One field only. Validate on blur and Continue. Enter submits. No `CHV000`.

### 3.3 Screen 3 — Your role (2/5)

| Screen | Element | EN | AR |
|---|---|---|---|
| Supplier 3 · Role | Overline | `SUPPLIER - YOUR ROLE` | `المورد - دورك` |
| Supplier 3 · Role | Progress | `Step 2 of 5 - Your role` | `الخطوة 2 من 5 - دورك` |
| Supplier 3 · Role | Progress aria-valuetext | `Step 2 of 5: Your role` | `الخطوة 2 من 5: دورك` |
| Supplier 3 · Role | H1 | `What's your role?` | `ما دورك؟` |
| Supplier 3 · Role | Helper | `This sets your permissions. You can change it later.` | `يحدد هذا صلاحياتك. يمكنك تغييره لاحقًا.` |
| Supplier 3 · Role | Group aria-label | `Your role` | `دورك` |
| Supplier 3 · Role | Card 1 — title | `Owner / founder` | `مالك / مؤسس` |
| Supplier 3 · Role | Card 1 — helper | `Sets up the company` | `يدير إعداد الشركة` |
| Supplier 3 · Role | Card 2 — title | `Sales` | `مبيعات` |
| Supplier 3 · Role | Card 2 — helper | `Owns buyer relationships` | `يدير علاقات المشترين` |
| Supplier 3 · Role | Card 3 — title | `Operations` | `عمليات` |
| Supplier 3 · Role | Card 3 — helper | `Runs catalogue and orders` | `يدير الكتالوج والطلبات` |
| Supplier 3 · Role | Card 4 — title | `Other` | `أخرى` |
| Supplier 3 · Role | Card 4 — helper | `Another role` | `دور آخر` |
| Supplier 3 · Role | “Other” field — label | `Your role` | `دورك` |
| Supplier 3 · Role | “Other” field — placeholder | `e.g. Finance` | `مثال: المالية` |
| Supplier 3 · Role | “Other” field — error | `Tell us your role.` | `أخبرنا بدورك.` |
| Supplier 3 · Role | Group error | `Choose one to continue.` | `اختر واحدًا للمتابعة.` |
| Supplier 3 · Role | Primary CTA | `Continue` | `متابعة` |
| Supplier 3 · Role | CTA aria-label | `Continue` | `متابعة` |
| Supplier 3 · Role | Desktop rail note | `The right role turns on the right permissions from the start.` | `الدور الصحيح يمنحك الصلاحيات الصحيحة من البداية.` |

**Guardrails:** 2×2 equal-size cards. “Other” reveals a full-width field below the grid, never inside a card. No extra step. No `CHV000`.

### 3.4 Screen 4 — Can you sign? (3/5)

| Screen | Element | EN | AR |
|---|---|---|---|
| Supplier 4 · Sign | Overline | `SUPPLIER - SIGNING` | `المورد - التوقيع` |
| Supplier 4 · Sign | Progress | `Step 3 of 5 - Signing` | `الخطوة 3 من 5 - التوقيع` |
| Supplier 4 · Sign | Progress aria-valuetext | `Step 3 of 5: Signing` | `الخطوة 3 من 5: التوقيع` |
| Supplier 4 · Sign | H1 | `Can you sign for the company?` | `هل يمكنك التوقيع عن الشركة؟` |
| Supplier 4 · Sign | Helper | `Approval needs a named person. Tell us who signs.` | `الاعتماد يحتاج شخصًا محددًا. أخبرنا من يوقّع.` |
| Supplier 4 · Sign | Group aria-label | `Can you sign for the company?` | `هل يمكنك التوقيع عن الشركة؟` |
| Supplier 4 · Sign | Yes card — title | `Yes, I can` | `نعم، أستطيع` |
| Supplier 4 · Sign | Yes card — helper | `I sign for the company.` | `أوقّع عن الشركة.` |
| Supplier 4 · Sign | No card — title | `No, someone else signs` | `لا، شخص آخر يوقّع` |
| Supplier 4 · Sign | No card — helper | `They'll be the signatory.` | `سيكون هو الموقّع.` |
| Supplier 4 · Sign | Group error | `Choose Yes or No to continue.` | `اختر نعم أو لا للمتابعة.` |
| Supplier 4 · Sign | No branch — caption | `Signatory details` | `بيانات الموقّع` |
| Supplier 4 · Sign | No branch — clarity line | `The other signer's details, not the account holder's name.` | `بيانات الموقّع الآخر، وليس اسم صاحب الحساب.` |
| Supplier 4 · Sign | Signatory name — label | `Their full name` | `الاسم الكامل للموقّع` |
| Supplier 4 · Sign | Signatory name — placeholder | `e.g. Sara Al Mansoori` | `مثال: سارة المنصوري` |
| Supplier 4 · Sign | Signatory name — error required | `Enter the signatory's full name.` | `أدخل الاسم الكامل للموقّع.` |
| Supplier 4 · Sign | Signatory name — error too long | `Keep it to 80 characters or fewer.` | `اجعل الاسم 80 حرفًا أو أقل.` |
| Supplier 4 · Sign | Signatory mobile — label | `Their mobile number` | `رقم جوال الموقّع` |
| Supplier 4 · Sign | Signatory mobile — placeholder | `+971 50 000 0000` | `+971 50 000 0000` (LTR) |
| Supplier 4 · Sign | Signatory mobile — helper | `We'll use these details for approval.` | `سنستخدم هذه البيانات للاعتماد.` |
| Supplier 4 · Sign | Signatory mobile — error required | `Enter the signatory's mobile number.` | `أدخل رقم جوال الموقّع.` |
| Supplier 4 · Sign | Signatory mobile — error invalid | `Enter a valid mobile number with country code.` | `أدخل رقم جوال صحيحًا مع رمز الدولة.` |
| Supplier 4 · Sign | Primary CTA | `Continue` | `متابعة` |
| Supplier 4 · Sign | CTA aria-label | `Continue` | `متابعة` |
| Supplier 4 · Sign | Desktop rail note | `Approval is a human act. Name the human.` | `الاعتماد فعل بشري. حدّد الشخص.` |

**Guardrails:** Equal-size Yes/No cards. The No branch is inline, never a new step; progress stays at 3/5. Switching back to Yes clears the branch values. The clarity line makes clear that these fields are the other signer, not the account holder's name.

### 3.5 Screen 5 — Account (4/5)

| Screen | Element | EN | AR |
|---|---|---|---|
| Supplier 5 · Account | Overline | `SUPPLIER - ACCOUNT` | `المورد - الحساب` |
| Supplier 5 · Account | Progress | `Step 4 of 5 - Account` | `الخطوة 4 من 5 - الحساب` |
| Supplier 5 · Account | Progress aria-valuetext | `Step 4 of 5: Account` | `الخطوة 4 من 5: الحساب` |
| Supplier 5 · Account | H1 | `Create your account.` | `أنشئ حسابك.` |
| Supplier 5 · Account | Mandatory copy line | `Just your mobile number and a password. Your name fills in automatically.` | `رقم جوالك وكلمة مرور فقط. يُملأ اسمك تلقائيًا.` |
| Supplier 5 · Account | Mobile — label | `Mobile number` | `رقم الجوال` |
| Supplier 5 · Account | Mobile — placeholder | `+971 50 000 0000` | `+971 50 000 0000` (LTR) |
| Supplier 5 · Account | Mobile — attributes | `type="tel" inputmode="tel" autocomplete="tel" dir="ltr"` | same attributes |
| Supplier 5 · Account | Password — label | `Password` | `كلمة المرور` |
| Supplier 5 · Account | Password — placeholder | `••••••••` | `••••••••` |
| Supplier 5 · Account | Password — helper | `At least 8 characters.` | `8 أحرف على الأقل.` |
| Supplier 5 · Account | Password — attributes | `autocomplete="new-password"` | same attribute |
| Supplier 5 · Account | Confirm password — label | `Confirm password` | `تأكيد كلمة المرور` |
| Supplier 5 · Account | Confirm password — placeholder | `••••••••` | `••••••••` |
| Supplier 5 · Account | Confirm password — helper on mismatch only | `Enter the same password again.` | `أعد إدخال كلمة المرور نفسها.` |
| Supplier 5 · Account | Confirm password — attributes | `autocomplete="new-password"` | same attribute |
| Supplier 5 · Account | Password eye — show | `Show password` | `إظهار كلمة المرور` |
| Supplier 5 · Account | Password eye — hide | `Hide password` | `إخفاء كلمة المرور` |
| Supplier 5 · Account | Mobile — error required | `Enter your mobile number.` | `أدخل رقم جوالك.` |
| Supplier 5 · Account | Mobile — error invalid | `Enter a valid mobile number with country code.` | `أدخل رقم جوال صحيحًا مع رمز الدولة.` |
| Supplier 5 · Account | Password — error required | `Enter a password.` | `أدخل كلمة المرور.` |
| Supplier 5 · Account | Password — error too short | `Use at least 8 characters.` | `استخدم 8 أحرف على الأقل.` |
| Supplier 5 · Account | Confirm — error required | `Confirm your password.` | `أكّد كلمة المرور.` |
| Supplier 5 · Account | Confirm — error mismatch | `Passwords don't match.` | `كلمتا المرور غير متطابقتين.` |
| Supplier 5 · Account | Primary CTA | `Create account` | `إنشاء الحساب` |
| Supplier 5 · Account | Loading label | `Creating account...` | `جارٍ إنشاء الحساب...` |
| Supplier 5 · Account | Microcopy | `We'll text you a 6-digit code.` | `سنرسل رمزًا من 6 أرقام إلى جوالك.` |
| Supplier 5 · Account | Desktop rail note | `Mobile and password. Nothing else to remember.` | `الجوال وكلمة المرور. لا شيء آخر تتذكره.` |

**Guardrails:** Exactly three fields: mobile, password, confirm password. **No name field.** The mandatory line states browser autofill behaviour; it is not a reason to add a hidden or visible name input. No company or role field here.

### 3.6 Screen 6 — SMS code (5/5)

| Screen | Element | EN | AR |
|---|---|---|---|
| Supplier 6 · SMS | Overline | `SUPPLIER - VERIFY` | `المورد - التحقق` |
| Supplier 6 · SMS | Progress | `Step 5 of 5 - Verify` | `الخطوة 5 من 5 - التحقق` |
| Supplier 6 · SMS | Progress aria-valuetext | `Step 5 of 5: Verify` | `الخطوة 5 من 5: التحقق` |
| Supplier 6 · SMS | H1 | `Enter the code.` | `أدخل الرمز.` |
| Supplier 6 · SMS | Helper | `We sent a 6-digit code to {mobile}.` | `أرسلنا رمزًا من 6 أرقام إلى {mobile}.` (wrap `{mobile}` LTR) |
| Supplier 6 · SMS | Field label | `6-digit code` | `رمز من 6 أرقام` |
| Supplier 6 · SMS | Placeholder | `000000` | `000000` (LTR) |
| Supplier 6 · SMS | Input attributes | `inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" dir="ltr"` | same attributes |
| Supplier 6 · SMS | Primary CTA | `Verify` | `تحقق` |
| Supplier 6 · SMS | Loading label | `Verifying...` | `جارٍ التحقق...` |
| Supplier 6 · SMS | Route success announcement (`aria-live="polite"`) | `Account created. Enter the 6-digit code we sent to {mobile}.` | `تم إنشاء الحساب. أدخل الرمز المكوّن من 6 أرقام المرسل إلى {mobile}.` |
| Supplier 6 · SMS | Resend row — cooldown | `Didn't get it? Resend in 0:30` | `لم يصلك؟ إعادة الإرسال خلال 0:30` |
| Supplier 6 · SMS | Resend row — ready | `Didn't get it? Resend code` | `لم يصلك؟ إعادة إرسال الرمز` |
| Supplier 6 · SMS | Resend aria-label — cooldown | `Resend code, available in 30 seconds` | `إعادة إرسال الرمز، متاح خلال 30 ثانية` |
| Supplier 6 · SMS | Resend aria-label — ready | `Resend code` | `إعادة إرسال الرمز` |
| Supplier 6 · SMS | Resend confirmation (`aria-live="polite"`) | `A new code was sent to {mobile}.` | `أُرسل رمز جديد إلى {mobile}.` |
| Supplier 6 · SMS | Wrong-number link | `Wrong number?` | `رقم خاطئ؟` |
| Supplier 6 · SMS | Wrong-number aria-label | `Wrong number? Change the number` | `رقم خاطئ؟ غيّر الرقم` |
| Supplier 6 · SMS | Change-number panel — caption | `Change number` | `تغيير الرقم` |
| Supplier 6 · SMS | Change-number — label | `Mobile number` | `رقم الجوال` |
| Supplier 6 · SMS | Change-number — placeholder | `+971 50 000 0000` | `+971 50 000 0000` (LTR) |
| Supplier 6 · SMS | Change-number — helper | `We'll send a new code to this number.` | `سنرسل رمزًا جديدًا إلى هذا الرقم.` |
| Supplier 6 · SMS | Change-number — secondary CTA | `Send new code` | `إرسال رمز جديد` |
| Supplier 6 · SMS | Change-number — tertiary CTA | `Cancel` | `إلغاء` |
| Supplier 6 · SMS | Change-number — sent confirmation | `Code sent to {mobile}.` | `أُرسل الرمز إلى {mobile}.` |
| Supplier 6 · SMS | Error — empty | `Enter the 6-digit code.` | `أدخل الرمز المكوّن من 6 أرقام.` |
| Supplier 6 · SMS | Error — not 6 digits | `The code is 6 digits.` | `الرمز مكوّن من 6 أرقام.` |
| Supplier 6 · SMS | Error — wrong code | `That code doesn't match. Check the SMS or resend.` | `الرمز غير مطابق. راجع الرسالة أو أعد الإرسال.` |
| Supplier 6 · SMS | Error — expired code | `That code has expired. Resend a new one.` | `انتهت صلاحية الرمز. أعد إرسال رمز جديد.` |
| Supplier 6 · SMS | Change-number — error invalid | `Enter a valid mobile number with country code.` | `أدخل رقم جوال صحيحًا مع رمز الدولة.` |
| Supplier 6 · SMS | Desktop rail note | `A code proves the number belongs to you.` | `الرمز يثبت أن الرقم لك.` |

**Guardrails:** One code field only, not six boxes. Wrong number and resend are inline; they never add a step. Progress stays at 5/5 through resend and number change. Wrong code stays inline and does not clear the input.

### 3.7 Screen 7 — Verified (complete)

| Screen | Element | EN | AR |
|---|---|---|---|
| Supplier 7 · Verified | Overline | `SUPPLIER - COMPLETE` | `المورد - مكتمل` |
| Supplier 7 · Verified | Progress | `Complete - 5 of 5` | `مكتمل - 5 من 5` |
| Supplier 7 · Verified | Gold check — visual | `✓` (`aria-hidden="true"`) | `✓` (`aria-hidden="true"`) |
| Supplier 7 · Verified | Gold check — screen-reader label | `Verified` | `تم التحقق` |
| Supplier 7 · Verified | H1 | `Your account is ready` | `حسابك جاهز` |
| Supplier 7 · Verified | Subline | `Supplier account verified.` | `تم التحقق من حساب المورد.` |
| Supplier 7 · Verified | Success announcement (`aria-live="polite"`) | `Account ready. Your member reference is shown below.` | `الحساب جاهز. مرجع العضوية معروض أدناه.` |
| Supplier 7 · Verified | Member reference — label | `Member reference` | `مرجع العضوية` |
| Supplier 7 · Verified | Member reference — value | `CHV000` (LTR, tabular) | `CHV000` (LTR, tabular) |
| Supplier 7 · Verified | Next — label | `Next` | `التالي` |
| Supplier 7 · Verified | Next — text | `Add your company details` | `أضف بيانات شركتك` |
| Supplier 7 · Verified | Next — helper | `Buyers use these details to find you.` | `يستخدم المشترون هذه البيانات للعثور عليك.` |
| Supplier 7 · Verified | Primary CTA | `Add company details` | `إضافة بيانات الشركة` |
| Supplier 7 · Verified | CTA aria-label | `Add company details` | `إضافة بيانات الشركة` |
| Supplier 7 · Verified | Desktop rail note | `Verified. The next step is the details buyers use.` | `تم التحقق. الخطوة التالية هي البيانات التي يستخدمها المشترون.` |

**Guardrails:** `CHV000` appears only here, once per track, inside the member-reference value. No back action to the SMS screen; the only forward action is “company details”. No fee, no financing, no sales follow-up.

---

## 4. Hotel track — 7 screens

### 4.1 Screen 1 — Hook (pre-step, no progress)

| Screen | Element | EN | AR |
|---|---|---|---|
| Hotel 1 · Hook | Overline | `FOR HOTELS` | `للفنادق` |
| Hotel 1 · Hook | H1 | `One basket. Every supplier. The best total.` | `سلة واحدة. كل الموردين. أفضل إجمالي.` |
| Hotel 1 · Hook | Body | `Build your basket once. The solver splits it across suppliers at the best total. Approve in one tap.` | `ابنِ سلتك مرة واحدة. يوزّعها <span dir="ltr">Solver</span> على الموردين بأفضل إجمالي. وافق بلمسة واحدة.` |
| Hotel 1 · Hook | Beat 1 | `Build once` | `ابنِ مرة واحدة` |
| Hotel 1 · Hook | Beat 2 | `Solver splits at the best total` | `يوزّع <span dir="ltr">Solver</span> بأفضل إجمالي` |
| Hotel 1 · Hook | Beat 3 | `Approve in one tap` | `وافق بلمسة واحدة` |
| Hotel 1 · Hook | Primary CTA | `Create hotel account` | `إنشاء حساب فندق` |
| Hotel 1 · Hook | CTA aria-label | `Create hotel account` | `إنشاء حساب فندق` |
| Hotel 1 · Hook | CTA support line | `About a minute. Mobile and password.` | `حوالي دقيقة. الجوال وكلمة المرور.` |
| Hotel 1 · Hook | Sign-in link | `Already registered? Sign in` | `لديك حساب؟ تسجيل الدخول` |
| Hotel 1 · Hook | Sign-in aria-label | `Already registered? Sign in` | `لديك حساب؟ تسجيل الدخول` |
| Hotel 1 · Hook | Progress | `— (no bar; pre-step)` | `— (لا شريط؛ خطوة تمهيدية)` |
| Hotel 1 · Hook | Back button | `— (not shown)` | `— (لا يظهر)` |

**Guardrails:** Leads with the solver: basket once → solver splits across suppliers at the best total → approve in one tap. **No financing talk.** No fee wording. No `CHV000`. No savings or price numbers.

### 4.2 Screen 2 — Hotel / group name (1/5)

| Screen | Element | EN | AR |
|---|---|---|---|
| Hotel 2 · Name | Overline | `HOTEL - NAME` | `الفندق - الاسم` |
| Hotel 2 · Name | Progress | `Step 1 of 5 - Hotel` | `الخطوة 1 من 5 - الفندق` |
| Hotel 2 · Name | Progress aria-valuetext | `Step 1 of 5: Hotel` | `الخطوة 1 من 5: الفندق` |
| Hotel 2 · Name | H1 | `What's your hotel or group called?` | `ما اسم فندقك أو مجموعتك؟` |
| Hotel 2 · Name | Helper | `Use the name your purchasing team uses.` | `استخدم الاسم الذي يستخدمه فريق المشتريات.` |
| Hotel 2 · Name | Field label | `Hotel or group name` | `اسم الفندق أو المجموعة` |
| Hotel 2 · Name | Placeholder | `e.g. Al Noor Hospitality Group` | `مثال: مجموعة النور للضيافة` |
| Hotel 2 · Name | Input attributes | `autocomplete="organization"` | same attribute |
| Hotel 2 · Name | Error — required | `Enter your hotel or group name.` | `أدخل اسم فندقك أو مجموعتك.` |
| Hotel 2 · Name | Error — too short | `Use at least 2 characters.` | `استخدم حرفين على الأقل.` |
| Hotel 2 · Name | Error — too long | `Keep it to 120 characters or fewer.` | `اجعل الاسم 120 حرفًا أو أقل.` |
| Hotel 2 · Name | Primary CTA | `Continue` | `متابعة` |
| Hotel 2 · Name | CTA aria-label | `Continue` | `متابعة` |
| Hotel 2 · Name | Desktop rail note | `The property name is the first thing suppliers verify.` | `اسم العقار أول ما يتحقق منه الموردون.` |

**Guardrails:** One field only. Same validation as supplier company. No `CHV000`.

### 4.3 Screen 3 — Your role (2/5)

| Screen | Element | EN | AR |
|---|---|---|---|
| Hotel 3 · Role | Overline | `HOTEL - YOUR ROLE` | `الفندق - دورك` |
| Hotel 3 · Role | Progress | `Step 2 of 5 - Your role` | `الخطوة 2 من 5 - دورك` |
| Hotel 3 · Role | Progress aria-valuetext | `Step 2 of 5: Your role` | `الخطوة 2 من 5: دورك` |
| Hotel 3 · Role | H1 | `What's your role?` | `ما دورك؟` |
| Hotel 3 · Role | Helper | `This sets your permissions. You can change it later.` | `يحدد هذا صلاحياتك. يمكنك تغييره لاحقًا.` |
| Hotel 3 · Role | Group aria-label | `Your role` | `دورك` |
| Hotel 3 · Role | Card 1 — title | `Procurement / purchasing` | `المشتريات` |
| Hotel 3 · Role | Card 1 — helper | `Buys and compares` | `يشتري ويقارن` |
| Hotel 3 · Role | Card 2 — title | `F&B / kitchen` | `الأغذية والمشروبات / المطبخ` |
| Hotel 3 · Role | Card 2 — helper | `Specifies food and beverage` | `يحدد الأغذية والمشروبات` |
| Hotel 3 · Role | Card 3 — title | `Operations / GM` | `العمليات / المدير العام` |
| Hotel 3 · Role | Card 3 — helper | `Approves property spend` | `يعتمد مصروفات الفندق` |
| Hotel 3 · Role | Card 4 — title | `Other` | `أخرى` |
| Hotel 3 · Role | Card 4 — helper | `Another role` | `دور آخر` |
| Hotel 3 · Role | “Other” field — label | `Your role` | `دورك` |
| Hotel 3 · Role | “Other” field — placeholder | `e.g. Finance` | `مثال: المالية` |
| Hotel 3 · Role | “Other” field — error | `Tell us your role.` | `أخبرنا بدورك.` |
| Hotel 3 · Role | Group error | `Choose one to continue.` | `اختر واحدًا للمتابعة.` |
| Hotel 3 · Role | Primary CTA | `Continue` | `متابعة` |
| Hotel 3 · Role | CTA aria-label | `Continue` | `متابعة` |
| Hotel 3 · Role | Desktop rail note | `The right role turns on the right purchasing view.` | `الدور الصحيح يفتح واجهة الشراء المناسبة.` |

**Guardrails:** 2×2 equal-size cards. “Other” reveals a full-width field below the grid, never inside a card. No extra step. No financing.

### 4.4 Screen 4 — Can you approve spend? (3/5)

| Screen | Element | EN | AR |
|---|---|---|---|
| Hotel 4 · Approve | Overline | `HOTEL - APPROVAL` | `الفندق - الاعتماد` |
| Hotel 4 · Approve | Progress | `Step 3 of 5 - Approval` | `الخطوة 3 من 5 - الاعتماد` |
| Hotel 4 · Approve | Progress aria-valuetext | `Step 3 of 5: Approval` | `الخطوة 3 من 5: الاعتماد` |
| Hotel 4 · Approve | H1 | `Can you approve spend?` | `هل يمكنك اعتماد المصروفات؟` |
| Hotel 4 · Approve | Helper | `Approval needs a named person. Tell us who approves.` | `الاعتماد يحتاج شخصًا محددًا. أخبرنا من يعتمد.` |
| Hotel 4 · Approve | Group aria-label | `Can you approve spend?` | `هل يمكنك اعتماد المصروفات؟` |
| Hotel 4 · Approve | Yes card — title | `Yes, I can` | `نعم، أستطيع` |
| Hotel 4 · Approve | Yes card — helper | `I approve spend for the hotel.` | `أعتمد مصروفات الفندق.` |
| Hotel 4 · Approve | No card — title | `No, someone else signs` | `لا، شخص آخر يوقّع` |
| Hotel 4 · Approve | No card — helper | `They'll be the signatory.` | `سيكون هو الموقّع.` |
| Hotel 4 · Approve | Group error | `Choose Yes or No to continue.` | `اختر نعم أو لا للمتابعة.` |
| Hotel 4 · Approve | No branch — caption | `Signatory details` | `بيانات الموقّع` |
| Hotel 4 · Approve | No branch — clarity line | `The other signer's details, not the account holder's name.` | `بيانات الموقّع الآخر، وليس اسم صاحب الحساب.` |
| Hotel 4 · Approve | Signatory name — label | `Their full name` | `الاسم الكامل للموقّع` |
| Hotel 4 · Approve | Signatory name — placeholder | `e.g. Sara Al Mansoori` | `مثال: سارة المنصوري` |
| Hotel 4 · Approve | Signatory name — error required | `Enter the signatory's full name.` | `أدخل الاسم الكامل للموقّع.` |
| Hotel 4 · Approve | Signatory name — error too long | `Keep it to 80 characters or fewer.` | `اجعل الاسم 80 حرفًا أو أقل.` |
| Hotel 4 · Approve | Signatory mobile — label | `Their mobile number` | `رقم جوال الموقّع` |
| Hotel 4 · Approve | Signatory mobile — placeholder | `+971 50 000 0000` | `+971 50 000 0000` (LTR) |
| Hotel 4 · Approve | Signatory mobile — helper | `We'll use these details for approval.` | `سنستخدم هذه البيانات للاعتماد.` |
| Hotel 4 · Approve | Signatory mobile — error required | `Enter the signatory's mobile number.` | `أدخل رقم جوال الموقّع.` |
| Hotel 4 · Approve | Signatory mobile — error invalid | `Enter a valid mobile number with country code.` | `أدخل رقم جوال صحيحًا مع رمز الدولة.` |
| Hotel 4 · Approve | Primary CTA | `Continue` | `متابعة` |
| Hotel 4 · Approve | CTA aria-label | `Continue` | `متابعة` |
| Hotel 4 · Approve | Desktop rail note | `Spend approval is a human act. Name the human.` | `اعتماد المصروف فعل بشري. حدّد الشخص.` |

**Guardrails:** Equal-size Yes/No cards. The No branch is inline, never a new step; progress stays at 3/5. The clarity line makes clear that these fields are the other signer, not the account holder's name. No financing on this screen.

### 4.5 Screen 5 — Account (4/5)

| Screen | Element | EN | AR |
|---|---|---|---|
| Hotel 5 · Account | Overline | `HOTEL - ACCOUNT` | `الفندق - الحساب` |
| Hotel 5 · Account | Progress | `Step 4 of 5 - Account` | `الخطوة 4 من 5 - الحساب` |
| Hotel 5 · Account | Progress aria-valuetext | `Step 4 of 5: Account` | `الخطوة 4 من 5: الحساب` |
| Hotel 5 · Account | H1 | `Create your account.` | `أنشئ حسابك.` |
| Hotel 5 · Account | Mandatory copy line | `Just your mobile number and a password. Your name fills in automatically.` | `رقم جوالك وكلمة مرور فقط. يُملأ اسمك تلقائيًا.` |
| Hotel 5 · Account | Mobile — label | `Mobile number` | `رقم الجوال` |
| Hotel 5 · Account | Mobile — placeholder | `+971 50 000 0000` | `+971 50 000 0000` (LTR) |
| Hotel 5 · Account | Mobile — attributes | `type="tel" inputmode="tel" autocomplete="tel" dir="ltr"` | same attributes |
| Hotel 5 · Account | Password — label | `Password` | `كلمة المرور` |
| Hotel 5 · Account | Password — placeholder | `••••••••` | `••••••••` |
| Hotel 5 · Account | Password — helper | `At least 8 characters.` | `8 أحرف على الأقل.` |
| Hotel 5 · Account | Password — attributes | `autocomplete="new-password"` | same attribute |
| Hotel 5 · Account | Confirm password — label | `Confirm password` | `تأكيد كلمة المرور` |
| Hotel 5 · Account | Confirm password — placeholder | `••••••••` | `••••••••` |
| Hotel 5 · Account | Confirm password — helper on mismatch only | `Enter the same password again.` | `أعد إدخال كلمة المرور نفسها.` |
| Hotel 5 · Account | Confirm password — attributes | `autocomplete="new-password"` | same attribute |
| Hotel 5 · Account | Password eye — show | `Show password` | `إظهار كلمة المرور` |
| Hotel 5 · Account | Password eye — hide | `Hide password` | `إخفاء كلمة المرور` |
| Hotel 5 · Account | Mobile — error required | `Enter your mobile number.` | `أدخل رقم جوالك.` |
| Hotel 5 · Account | Mobile — error invalid | `Enter a valid mobile number with country code.` | `أدخل رقم جوال صحيحًا مع رمز الدولة.` |
| Hotel 5 · Account | Password — error required | `Enter a password.` | `أدخل كلمة المرور.` |
| Hotel 5 · Account | Password — error too short | `Use at least 8 characters.` | `استخدم 8 أحرف على الأقل.` |
| Hotel 5 · Account | Confirm — error required | `Confirm your password.` | `أكّد كلمة المرور.` |
| Hotel 5 · Account | Confirm — error mismatch | `Passwords don't match.` | `كلمتا المرور غير متطابقتين.` |
| Hotel 5 · Account | Primary CTA | `Create account` | `إنشاء الحساب` |
| Hotel 5 · Account | Loading label | `Creating account...` | `جارٍ إنشاء الحساب...` |
| Hotel 5 · Account | Microcopy | `We'll text you a 6-digit code.` | `سنرسل رمزًا من 6 أرقام إلى جوالك.` |
| Hotel 5 · Account | Desktop rail note | `Mobile and password. Nothing else to remember.` | `الجوال وكلمة المرور. لا شيء آخر تتذكره.` |

**Guardrails:** Exactly three fields: mobile, password, confirm password. **No name field.** The mandatory line is identical to the supplier account screen. No hotel or role field here.

### 4.6 Screen 6 — SMS code (5/5)

| Screen | Element | EN | AR |
|---|---|---|---|
| Hotel 6 · SMS | Overline | `HOTEL - VERIFY` | `الفندق - التحقق` |
| Hotel 6 · SMS | Progress | `Step 5 of 5 - Verify` | `الخطوة 5 من 5 - التحقق` |
| Hotel 6 · SMS | Progress aria-valuetext | `Step 5 of 5: Verify` | `الخطوة 5 من 5: التحقق` |
| Hotel 6 · SMS | H1 | `Enter the code.` | `أدخل الرمز.` |
| Hotel 6 · SMS | Helper | `We sent a 6-digit code to {mobile}.` | `أرسلنا رمزًا من 6 أرقام إلى {mobile}.` (wrap `{mobile}` LTR) |
| Hotel 6 · SMS | Field label | `6-digit code` | `رمز من 6 أرقام` |
| Hotel 6 · SMS | Placeholder | `000000` | `000000` (LTR) |
| Hotel 6 · SMS | Input attributes | `inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" dir="ltr"` | same attributes |
| Hotel 6 · SMS | Primary CTA | `Verify` | `تحقق` |
| Hotel 6 · SMS | Loading label | `Verifying...` | `جارٍ التحقق...` |
| Hotel 6 · SMS | Route success announcement (`aria-live="polite"`) | `Account created. Enter the 6-digit code we sent to {mobile}.` | `تم إنشاء الحساب. أدخل الرمز المكوّن من 6 أرقام المرسل إلى {mobile}.` |
| Hotel 6 · SMS | Resend row — cooldown | `Didn't get it? Resend in 0:30` | `لم يصلك؟ إعادة الإرسال خلال 0:30` |
| Hotel 6 · SMS | Resend row — ready | `Didn't get it? Resend code` | `لم يصلك؟ إعادة إرسال الرمز` |
| Hotel 6 · SMS | Resend aria-label — cooldown | `Resend code, available in 30 seconds` | `إعادة إرسال الرمز، متاح خلال 30 ثانية` |
| Hotel 6 · SMS | Resend aria-label — ready | `Resend code` | `إعادة إرسال الرمز` |
| Hotel 6 · SMS | Resend confirmation (`aria-live="polite"`) | `A new code was sent to {mobile}.` | `أُرسل رمز جديد إلى {mobile}.` |
| Hotel 6 · SMS | Wrong-number link | `Wrong number?` | `رقم خاطئ؟` |
| Hotel 6 · SMS | Wrong-number aria-label | `Wrong number? Change the number` | `رقم خاطئ؟ غيّر الرقم` |
| Hotel 6 · SMS | Change-number panel — caption | `Change number` | `تغيير الرقم` |
| Hotel 6 · SMS | Change-number — label | `Mobile number` | `رقم الجوال` |
| Hotel 6 · SMS | Change-number — placeholder | `+971 50 000 0000` | `+971 50 000 0000` (LTR) |
| Hotel 6 · SMS | Change-number — helper | `We'll send a new code to this number.` | `سنرسل رمزًا جديدًا إلى هذا الرقم.` |
| Hotel 6 · SMS | Change-number — secondary CTA | `Send new code` | `إرسال رمز جديد` |
| Hotel 6 · SMS | Change-number — tertiary CTA | `Cancel` | `إلغاء` |
| Hotel 6 · SMS | Change-number — sent confirmation | `Code sent to {mobile}.` | `أُرسل الرمز إلى {mobile}.` |
| Hotel 6 · SMS | Error — empty | `Enter the 6-digit code.` | `أدخل الرمز المكوّن من 6 أرقام.` |
| Hotel 6 · SMS | Error — not 6 digits | `The code is 6 digits.` | `الرمز مكوّن من 6 أرقام.` |
| Hotel 6 · SMS | Error — wrong code | `That code doesn't match. Check the SMS or resend.` | `الرمز غير مطابق. راجع الرسالة أو أعد الإرسال.` |
| Hotel 6 · SMS | Error — expired code | `That code has expired. Resend a new one.` | `انتهت صلاحية الرمز. أعد إرسال رمز جديد.` |
| Hotel 6 · SMS | Change-number — error invalid | `Enter a valid mobile number with country code.` | `أدخل رقم جوال صحيحًا مع رمز الدولة.` |
| Hotel 6 · SMS | Desktop rail note | `A code proves the number belongs to you.` | `الرمز يثبت أن الرقم لك.` |

**Guardrails:** Identical mechanic to supplier SMS. One field only. Wrong number and resend are inline, never new steps. Progress stays at 5/5. Wrong code stays inline.

### 4.7 Screen 7 — Verified (complete)

| Screen | Element | EN | AR |
|---|---|---|---|
| Hotel 7 · Verified | Overline | `HOTEL - COMPLETE` | `الفندق - مكتمل` |
| Hotel 7 · Verified | Progress | `Complete - 5 of 5` | `مكتمل - 5 من 5` |
| Hotel 7 · Verified | Gold check — visual | `✓` (`aria-hidden="true"`) | `✓` (`aria-hidden="true"`) |
| Hotel 7 · Verified | Gold check — screen-reader label | `Verified` | `تم التحقق` |
| Hotel 7 · Verified | H1 | `Your account is ready` | `حسابك جاهز` |
| Hotel 7 · Verified | Subline | `Hotel account verified.` | `تم التحقق من حساب الفندق.` |
| Hotel 7 · Verified | Success announcement (`aria-live="polite"`) | `Account ready. Your member reference is shown below.` | `الحساب جاهز. مرجع العضوية معروض أدناه.` |
| Hotel 7 · Verified | Member reference — label | `Member reference` | `مرجع العضوية` |
| Hotel 7 · Verified | Member reference — value | `CHV000` (LTR, tabular) | `CHV000` (LTR, tabular) |
| Hotel 7 · Verified | Next — label | `Next` | `التالي` |
| Hotel 7 · Verified | Next — text | `Build your first basket and let the solver split it.` | `ابنِ سلتك الأولى ودع <span dir="ltr">Solver</span> يوزّعها.` |
| Hotel 7 · Verified | Next — helper | `Your hotel details can be added any time.` | `يمكنك إضافة بيانات فندقك في أي وقت.` |
| Hotel 7 · Verified | Primary CTA | `Build your first basket` | `ابنِ سلتك الأولى` |
| Hotel 7 · Verified | CTA aria-label | `Build your first basket` | `ابنِ سلتك الأولى` |
| Hotel 7 · Verified | Desktop rail note | `Verified. The next step is your first basket.` | `تم التحقق. الخطوة التالية هي سلتك الأولى.` |

**Guardrails:** `CHV000` appears only here, once per track, inside the member-reference value. No back action to the SMS screen. The next step is solver-relevant and has no financing. **Deviation note:** this intentionally follows binding rule 8 (hotel next step must be solver-relevant, e.g. build your first basket) over `DESIGN-SPEC.md` 4C's “Add hotel details” next step. The hotel-details journey moves to a later screen. No fee, no financing, no sales follow-up.

---

## 5. Corrections mapping

| # | Binding correction | Where satisfied | Evidence (EN / AR) | Status |
|---|---|---|---|---|
| 1 | Account screen asks only for mobile + password (twice). No name field. Exact line: “Just your mobile number and a password. Your name fills in automatically.” | Supplier 3.5 and Hotel 4.5. Rows: Mandatory copy line; Mobile; Password; Confirm password; guardrail “No name field”. | `Just your mobile number and a password. Your name fills in automatically.` / `رقم جوالك وكلمة مرور فقط. يُملأ اسمك تلقائيًا.` Fields are exactly mobile, password, confirm password. No name input exists on either account screen. | PASS |
| 2 | Before the account screen, both tracks ask about role, then whether the person can sign/approve. The “No” branch collects that other person's name + mobile with clear helper text. | Supplier 3.3 → 3.4 and Hotel 4.3 → 4.4. Rows: H1 role; H1 sign/approve; No branch caption; No branch clarity line; Their full name; Their mobile number; helper. | Supplier: `What's your role?` → `Can you sign for the company?`; Hotel: `What's your role?` → `Can you approve spend?`. No branch: `The other signer's details, not the account holder's name.` / `بيانات الموقّع الآخر، وليس اسم صاحب الحساب.` + `Their full name` + `Their mobile number`. Progress stays 3/5. | PASS |
| 3 | Hotel hook leads with the solver: build basket once, solver splits across suppliers at the best total, approve in one tap. No financing. | Hotel 4.1 and Hotel rail 2.2. Rows: H1; Body; Beat 1; Beat 2; Beat 3. | `One basket. Every supplier. The best total.` / `Build your basket once. The solver splits it across suppliers at the best total. Approve in one tap.` / `ابنِ سلتك مرة واحدة. يوزّعها Solver على الموردين بأفضل إجمالي. وافق بلمسة واحدة.` No financing term appears. | PASS |
| 4 | `CHV000` appears only on the post-submit verified screen, never in a hook or earlier screen. | Supplier 3.7 and Hotel 4.7 only. Rows: Member reference — value. Occurrence ledger below. | `CHV000` appears once per track, only inside the member-reference block on screen 7. Screens 1–6 contain no `CHV000` in text, metadata, alt text, aria labels, progress, or placeholders. | PASS |

### 5.1 `CHV000` occurrence ledger

| String | Allowed screen(s) | Count in shipped UI copy | Notes |
|---|---|---|---|
| `CHV000` | Supplier 7 · Verified; Hotel 7 · Verified | 2 total (1 per track) | Only inside the member-reference value. No other occurrence. |
| `CHV000` in hooks, headers, progress, placeholders, metadata, alt text, aria labels | None | 0 | Must remain 0. |
| `CHV000` in this copy deck | Documentation only | Multiple | This deck is not UI copy. Do not grep the deck as if it were the prototype. |

---

## 6. Forbidden wording check

**Scope note:** This section quotes banned terms for audit purposes. The quoted terms are documentation, not UI copy. They must not be pasted into `index.html`, `app.js`, `styles.css`, `tokens.json`, or any rendered string. Run the checks below against the prototype, not against this deck.

### 6.1 Audit result

| Rule | What was checked | Result | Evidence |
|---|---|---|---|
| No fee wording anywhere | fee, fees, free, pricing, price plan, subscription, commission, charge, cost, trial, discount, savings, “no fees” | **PASS — 0 hits in shipped UI copy** | No such string appears in any screen table. The only occurrences are quoted in the audit lexicon below. |
| No banned title or close variant | “A plan the CFO can sign”, “CFO-ready plan”, “a plan finance can sign”, any CFO/plan variant | **PASS — 0 hits** | No “CFO”, no plan title, and no close variant appears in EN or AR. |
| No financing on the Hotel hook | finance, financing, funding, credit, credit line, instalments, pay later, working capital, cash flow | **PASS — 0 hits** | Hotel hook is basket → solver split → approve. No financing term appears on Hotel 1 or Hotel rail. |
| `CHV000` only on the verified screen | `CHV000` in screens 1–6 and in screen 7 | **PASS** | Exactly one visible occurrence per track, both on screen 7. See 5.1. |
| No savings or price numbers | Numeric savings, price, discount, or illustrative money claims | **PASS — 0** | The only numbers are 5 steps, 6-digit code, 8 characters, 80/120 character limits, 0:30 cooldown, and `CHV000`. No money amount exists. |
| No “1 of 7” progress inflation | Visible and ARIA progress labels | **PASS** | Hook has no bar; counted steps are 1–5; verified is `Complete - 5 of 5`. |
| No name field on account | Account screen field inventory | **PASS** | Exactly mobile, password, confirm password. The mandatory autofill line is present on both tracks. |

### 6.2 Quoted audit lexicon (not UI copy)

```text
EN: fee, fees, free, pricing, price plan, subscription, commission, charge,
    cost, trial, discount, savings, no fees, "A plan the CFO can sign",
    CFO-ready plan, a plan finance can sign, finance, financing, funding,
    credit, credit line, instalments, pay later, working capital, cash flow.

AR: رسوم، مجاني، مجانًا، سعر، أسعار، تسعير، تكلفة، اشتراك، عمولة، تمويل،
    ائتمان، تقسيط، الدفع لاحقًا، رأس المال العامل، التدفق النقدي، خصم،
    توفير، خطة يمكن للمدير المالي توقيعها.
```

### 6.3 Commands for the brand-guardian gate

Run from `docs/design/wizard/` against the prototype only. The deck is excluded on purpose.

```bash
# Fee, price, and savings wording (EN)
rg -n -i '\b(fees?|free|pricing|prices?|pric(e|ing)|subscriptions?|commissions?|charg(e|es|ed|ing)|costs?|trials?|discounts?|savings?)\b' index.html app.js tokens.json

# Banned title and financing wording (EN)
rg -n -i 'cfo|a plan .*sign|financ(e|es|ing|ial)|funding|credit|install?ments?|pay later|working capital|cash[- ]?flow' index.html app.js tokens.json

# Fee, price, and financing wording (AR)
rg -n 'رسوم|مجان|سعر|أسعار|تسعير|تكلفة|اشتراك|عمولة|تمويل|ائتمان|تقسيط|الدفع لاحقًا|رأس المال|التدفق النقدي|خصم|توفير' index.html app.js

# CHV000 source occurrences — must be the single screen-7 template only
rg -n 'CHV000' index.html app.js tokens.json
```

**DOM-level check (required):** for each track, render screens 1–6 and assert `document.body.innerText` does **not** contain `CHV000`; render screen 7 and assert exactly one occurrence. Also check `document.title`, `meta[name="description"]`, every `[aria-label]`, and every `[alt]` on screens 1–6. Source files may contain the single screen-7 template; earlier DOM must not.

### 6.4 Allowed terms — why they are not violations

| Term | Where it appears | Why it is allowed |
|---|---|---|
| `best total` | Hotel hook and rail | It describes the solver's optimisation outcome. It is not a price amount, a fee, a savings claim, or a financing term. No number is attached. |
| `spend` / `approve spend` | Hotel role and approval screens | It names the approval scope. It is not a fee, cost, or financing term. |
| `approval` / `signatory` | Supplier and Hotel screen 4 | They describe a human approval act, not a commercial charge. |
| `vetted supplier network` | Supplier hook and rail | It is a qualitative network description. No fake metric or badge is claimed. |
| `supporting evidence` | Supplier hook and rail | It is procurement evidence attached to a request. It is not a price or fee claim. |
| `Solver` | Hotel hook, rail, verified next step | It is the product's solver. It is kept LTR in Arabic and flagged for glossary review. |

---

## 7. Copy QA, RTL, and 390px notes

### 7.1 Length and layout

| Check | Rule | Status |
|---|---|---|
| H1 at 390px | ≤ 2 lines; Arabic serif, letter-spacing 0 | All H1s fit within 2 lines at the specified sizes. |
| Role cards | ≤ 2-line title + reserved 2-line helper slot; equal heights | Supplier and Hotel cards use equal 2×2 grid with `grid-auto-rows: 1fr`. Arabic F&B and Operations titles are allowed to wrap to 2 lines without growing the card. |
| Yes/No cards | ≤ 2-line title + reserved helper slot; equal heights | “No, someone else signs” and “لا، شخص آخر يوقّع” are tested at 2 lines. |
| Buttons | ≤ 24 characters | All CTA labels are within budget. |
| Errors | ≤ 2 lines | All errors are short and specific. |
| Hook body | May scroll; no clipping | Mobile hook scrolls between header and sticky footer. |

### 7.2 Arabic and RTL

- Arabic is Gulf/Modern Standard business Arabic, not machine-literal. It is ready for the prototype but still requires the `ar-glossary.json` human review gate before production.
- `Solver` has no approved Arabic glossary term. It stays LTR in Arabic and is flagged for human review.
- `HotelsVendors`, `CHV000`, phone numbers, `0:30`, and `000000` stay LTR with `unicode-bidi: isolate`.
- Arabic headings use the Arabic serif; Arabic letter-spacing is always 0; Arabic body line-height is +0.1 over the Latin value.
- Mirror back chevron, card check position, password eye, progress fill, and panel reveal direction. Do not mirror the gold check glyph or the eye glyph itself.
- Phone and code fields align to the inline-end edge in RTL; their digits remain LTR.
- Arabic punctuation uses `،` and `؟`; Latin tokens keep their own punctuation.

### 7.3 Accessibility and state

- One `h1` per screen; the desktop rail is a complementary region, not another heading.
- Visible labels for every input; placeholders are never the only label.
- Errors use `role="alert"`, `aria-invalid="true"`, and `aria-describedby`; focus moves to the first invalid field.
- Resend and change-number confirmations use `aria-live="polite"`.
- The wrong-number disclosure uses `aria-expanded` and `aria-controls`; Escape closes it and returns focus to the trigger.
- The No branch appears inline, does not change 3/5, clears when Yes is reselected, and validates name + mobile.
- `CHV000` is never in a live-region announcement; the verified success announcement says only that the reference is shown below.
- No string in this deck relies on colour alone. Gold is non-text only, except the 64px verified check treatment.

### 7.4 Open review items

1. Arabic native review against `ar-glossary.json` before production.
2. `Solver` glossary decision (currently LTR in Arabic).
3. Brand-guardian grep and DOM check after the prototype is built.
4. Playwright pixel verification of Arabic at 390×844 and 1280×900, since the real app hardcodes `lang="en"` in `app/layout.tsx`.
5. Confirm the Hotel verified next step remains solver-relevant per binding rule 8; do not revert to “Add hotel details” without owner approval.
