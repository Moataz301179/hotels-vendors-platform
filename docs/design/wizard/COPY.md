# Wizard copy — EN / AR string sheet (static demo)

**Scope:** Every visible string for the local-only static HTML/CSS demo of the signup wizard. Two tracks (supplier, hotel) share the account, verification and success screens. Nothing here is live product data.

**How to use:** Each `Key` is stable — map it 1:1 to a DOM element or text node. The **EN** and **AR** columns are the two language columns; AR is Modern Standard Arabic in a hospitality/B2B register. The usage note tells the developer where the string renders. Short sentences are intentional for mobile widths.

**Screen order:** Supplier `S1 → S2 → S3 → S4 → S4N* → S5 → S6 → S6N* → S7`; Hotel `H1 → H2 → H3 → H4 → H4N* → S5 → S6 → S6N* → S7`. `*` = alternate path within the same step, not an extra step.

---

## SUPPLIER — S1 hook

| Key | EN | AR | Usage note |
|---|---|---|---|
| S1.progress | Step 1 of 7 | الخطوة 1 من 7 | Progress label, top of screen |
| S1.eyebrow | For hospitality suppliers | للموردين في قطاع الضيافة | Eyebrow above heading |
| S1.heading | Put your products in front of hotel buyers. | اعرض منتجاتك أمام مشتري الفنادق. | Main heading |
| S1.body | Create your supplier profile and respond to sourcing requests from hotels and groups in one place. | أنشئ ملفك كمورد وتابع طلبات التوريد من الفنادق والمجموعات في مكان واحد. | Intro paragraph |
| S1.cta | Get started | ابدأ الآن | Primary button |
| S1.trackSwitch | Signing up as a hotel? | هل تسجّل كفندق؟ | Cross-track link label, paired with H1 |
| S1.trackSwitchCta | Go to hotel signup | الانتقال إلى تسجيل الفندق | Cross-track link button |

---

## SUPPLIER — S2 company name

| Key | EN | AR | Usage note |
|---|---|---|---|
| S2.progress | Step 2 of 7 | الخطوة 2 من 7 | Progress label |
| S2.eyebrow | Your company | شركتك | Eyebrow |
| S2.heading | What is your company called? | ما اسم شركتك؟ | Main heading |
| S2.body | Use the registered name. Buyers will see this name when they review your profile. | استخدم الاسم المسجّل. سيظهر هذا الاسم للمشترين عند مراجعة ملفك. | Body copy |
| S2.field_label | Company name | اسم الشركة | Field label |
| S2.placeholder | Example: Atlas Hospitality Supplies | مثال: أطلس لتوريد مستلزمات الضيافة | Input placeholder (example format) |
| S2.helper | Enter the name as it appears on your registration documents. | أدخل الاسم كما يظهر في مستندات تسجيلك. | Helper text under field |
| S2.error_empty | Enter your company name. | أدخل اسم شركتك. | Error, empty field |
| S2.error_short | Company name must be at least 2 characters. | يجب أن يتكون اسم الشركة من حرفين على الأقل. | Error, value too short |
| S2.back | Back | رجوع | Secondary button |
| S2.continue | Continue | متابعة | Primary button |

---

## SUPPLIER — S3 your role

| Key | EN | AR | Usage note |
|---|---|---|---|
| S3.progress | Step 3 of 7 | الخطوة 3 من 7 | Progress label |
| S3.eyebrow | About you | عنك | Eyebrow |
| S3.heading | What is your role at the company? | ما دورك في الشركة؟ | Main heading |
| S3.body | This helps us route requests to the right person on your team. | يساعد هذا في توجيه الطلبات إلى الشخص المناسب في فريقك. | Body copy |
| S3.field_label | Your role | دورك | Field label |
| S3.placeholder | Example: Sales manager | مثال: مدير المبيعات | Input placeholder (example role) |
| S3.options_label | Or choose a role | أو اختر دورًا | Label above role chips |
| S3.option_owner | Owner / founder | المالك / المؤسّس | Role chip |
| S3.option_sales | Sales | المبيعات | Role chip |
| S3.option_operations | Operations | العمليات | Role chip |
| S3.option_other | Other | أخرى | Role chip |
| S3.helper | Pick the closest match. You can update this later. | اختر الأقرب إلى دورك. يمكنك تعديله لاحقًا. | Helper text |
| S3.error_empty | Select or enter your role. | اختر دورك أو أدخله. | Error, nothing selected or typed |
| S3.back | Back | رجوع | Secondary button |
| S3.continue | Continue | متابعة | Primary button |

---

## SUPPLIER — S4 can you sign for the company

| Key | EN | AR | Usage note |
|---|---|---|---|
| S4.progress | Step 4 of 7 | الخطوة 4 من 7 | Progress label |
| S4.eyebrow | Authority to sign | صلاحية التوقيع | Eyebrow |
| S4.heading | Can you sign for the company? | هل يمكنك التوقيع باسم الشركة؟ | Main heading |
| S4.body | We ask this so we know who can confirm details on behalf of your business. | نسأل هذا لنعرف من يمكنه تأكيد البيانات نيابة عن شركتك. | Body copy |
| S4.yes | Yes, I can sign | نعم، يمكنني التوقيع | Choice button, Yes path → S5 |
| S4.no | No, someone else signs | لا، شخص آخر يوقّع | Choice button, No path → S4N |
| S4.helper | Choose the option that matches your role today. | اختر الخيار الذي يناسب دورك الحالي. | Helper text |
| S4.error_empty | Choose an option to continue. | اختر خيارًا للمتابعة. | Error, no choice made |
| S4.back | Back | رجوع | Secondary button |

---

## SUPPLIER — S4N No-branch: signer details

| Key | EN | AR | Usage note |
|---|---|---|---|
| S4N.progress | Step 4 of 7 | الخطوة 4 من 7 | Progress label; still step 4 |
| S4N.eyebrow | Authorised signatory | الموقّع المخوّل | Eyebrow |
| S4N.heading | Who can sign for the company? | من يمكنه التوقيع باسم الشركة؟ | Main heading |
| S4N.body | Add the person who will confirm company details. We will only use these details for this signup. | أضف الشخص الذي سيؤكد بيانات الشركة. لن نستخدم هذه البيانات إلا في هذا التسجيل. | Body copy |
| S4N.name_label | Full name | الاسم الكامل | Field label |
| S4N.name_placeholder | Example: Layla Haddad | مثال: ليلى حداد | Input placeholder |
| S4N.name_helper | Enter the name as shown on their ID. | أدخل الاسم كما يظهر في بطاقة الهوية. | Helper text |
| S4N.name_error | Enter a full name. | أدخل الاسم الكامل. | Error, empty name |
| S4N.mobile_label | Mobile number | رقم الهاتف المحمول | Field label |
| S4N.mobile_placeholder | Example: +00 000 000 000 | مثال: +00 000 000 000 | Input placeholder (format example) |
| S4N.mobile_helper | Include the country code. | أدرج رمز الدولة. | Helper text |
| S4N.mobile_error | Enter a valid mobile number, including the country code. | أدخل رقم هاتف محمول صحيحًا مع رمز الدولة. | Error, invalid number |
| S4N.consent | I confirm this person has agreed to be contacted for this signup. | أؤكد أن هذا الشخص وافق على التواصل معه فيما يخص هذا التسجيل. | Checkbox label |
| S4N.consent_error | Confirm before continuing. | أكّد قبل المتابعة. | Error, checkbox unchecked |
| S4N.back | Back | رجوع | Secondary button → S4 |
| S4N.continue | Continue | متابعة | Primary button → S5 |

---

## HOTEL — H1 hook

| Key | EN | AR | Usage note |
|---|---|---|---|
| H1.progress | Step 1 of 7 | الخطوة 1 من 7 | Progress label |
| H1.eyebrow | For hotels and groups · Powered by the solver | للفنادق والمجموعات · بدعم من محرك الحلول | Eyebrow; names the solver first |
| H1.heading | Build your basket once. The solver splits it. You approve in one tap. | ابنِ سلتك مرة واحدة. يوزّعها المحرك. وافق بنقرة واحدة. | Main heading |
| H1.body | Add what you need. The solver splits it across suppliers and looks for the best combined total for you to review. | أضف ما تحتاجه. يوزّع المحرك طلبك على الموردين ويبحث عن أفضل إجمالي مشترك لتراجعه. | Body copy; describes solver function, not a result |
| H1.control | You stay in control of spend. Compare your options before you approve. | أنت من يتحكم في النفقات. قارن خياراتك قبل الموافقة. | Body copy; control and comparison intent |
| H1.value_control | Control every approval | تحكّم في كل موافقة | Short value line / chip |
| H1.value_compare | Compare before you commit | قارن قبل أن تعتمد | Short value line / chip |
| H1.cta | Get started | ابدأ الآن | Primary button |
| H1.trackSwitch | Signing up as a supplier? | هل تسجّل كمورد؟ | Cross-track link label, paired with S1 |
| H1.trackSwitchCta | Go to supplier signup | الانتقال إلى تسجيل المورد | Cross-track link button |

---

## HOTEL — H2 hotel or group name

| Key | EN | AR | Usage note |
|---|---|---|---|
| H2.progress | Step 2 of 7 | الخطوة 2 من 7 | Progress label |
| H2.eyebrow | Your property | منشأتك | Eyebrow |
| H2.heading | What is your hotel or group called? | ما اسم فندقك أو مجموعتك؟ | Main heading |
| H2.body | Use the name your team recognises. We will show it on your sourcing workspace. | استخدم الاسم الذي يعرفه فريقك. سيظهر في مساحة التوريد الخاصة بك. | Body copy |
| H2.field_label | Hotel or group name | اسم الفندق أو المجموعة | Field label |
| H2.placeholder | Example: Sea View Hotels | مثال: فنادق إطلالة البحر | Input placeholder |
| H2.helper | Enter the name used on your official documents. | أدخل الاسم المستخدم في مستنداتك الرسمية. | Helper text |
| H2.error_empty | Enter your hotel or group name. | أدخل اسم الفندق أو المجموعة. | Error, empty field |
| H2.error_short | Name must be at least 2 characters. | يجب أن يتكون الاسم من حرفين على الأقل. | Error, value too short |
| H2.back | Back | رجوع | Secondary button |
| H2.continue | Continue | متابعة | Primary button |

---

## HOTEL — H3 your role

| Key | EN | AR | Usage note |
|---|---|---|---|
| H3.progress | Step 3 of 7 | الخطوة 3 من 7 | Progress label |
| H3.eyebrow | About you | عنك | Eyebrow |
| H3.heading | What is your role at the hotel? | ما دورك في الفندق؟ | Main heading |
| H3.body | This helps us send approvals to the right person. | يساعد هذا في إرسال طلبات الموافقة إلى الشخص المناسب. | Body copy |
| H3.field_label | Your role | دورك | Field label |
| H3.placeholder | Example: Procurement manager | مثال: مدير المشتريات | Input placeholder |
| H3.options_label | Or choose a role | أو اختر دورًا | Label above role chips |
| H3.option_owner | Owner / general manager | المالك / المدير العام | Role chip |
| H3.option_procurement | Procurement | المشتريات | Role chip |
| H3.option_finance | Finance | المالية | Role chip |
| H3.option_other | Other | أخرى | Role chip |
| H3.helper | Pick the closest match. You can update this later. | اختر الأقرب إلى دورك. يمكنك تعديله لاحقًا. | Helper text |
| H3.error_empty | Select or enter your role. | اختر دورك أو أدخله. | Error, nothing selected or typed |
| H3.back | Back | رجوع | Secondary button |
| H3.continue | Continue | متابعة | Primary button |

---

## HOTEL — H4 can you approve spend

| Key | EN | AR | Usage note |
|---|---|---|---|
| H4.progress | Step 4 of 7 | الخطوة 4 من 7 | Progress label |
| H4.eyebrow | Approval authority | صلاحية الاعتماد | Eyebrow |
| H4.heading | Can you approve spend for the hotel? | هل يمكنك اعتماد النفقات للفندق؟ | Main heading |
| H4.body | We ask this so approvals reach someone who can sign off on purchasing. | نسأل هذا لتصل طلبات الموافقة إلى من يمكنه اعتماد المشتريات. | Body copy |
| H4.yes | Yes, I can approve spend | نعم، يمكنني اعتماد النفقات | Choice button, Yes path → S5 |
| H4.no | No, someone else approves | لا، شخص آخر يعتمد | Choice button, No path → H4N |
| H4.helper | Choose the option that matches how your team works. | اختر الخيار الذي يناسب طريقة عمل فريقك. | Helper text |
| H4.error_empty | Choose an option to continue. | اختر خيارًا للمتابعة. | Error, no choice made |
| H4.back | Back | رجوع | Secondary button |

---

## HOTEL — H4N No-branch: approver details

| Key | EN | AR | Usage note |
|---|---|---|---|
| H4N.progress | Step 4 of 7 | الخطوة 4 من 7 | Progress label; still step 4 |
| H4N.eyebrow | Approver details | بيانات صاحب صلاحية الموافقة | Eyebrow |
| H4N.heading | Who approves spend for the hotel? | من يعتمد النفقات للفندق؟ | Main heading |
| H4N.body | Add the person who will review and approve purchasing. We will only use these details for this signup. | أضف الشخص الذي سيراجع المشتريات ويعتمدها. لن نستخدم هذه البيانات إلا في هذا التسجيل. | Body copy |
| H4N.name_label | Full name | الاسم الكامل | Field label |
| H4N.name_placeholder | Example: Karim Nassar | مثال: كريم نصّار | Input placeholder |
| H4N.name_helper | Enter the name as shown on their ID. | أدخل الاسم كما يظهر في بطاقة الهوية. | Helper text |
| H4N.name_error | Enter a full name. | أدخل الاسم الكامل. | Error, empty name |
| H4N.mobile_label | Mobile number | رقم الهاتف المحمول | Field label |
| H4N.mobile_placeholder | Example: +00 000 000 000 | مثال: +00 000 000 000 | Input placeholder (format example) |
| H4N.mobile_helper | Include the country code. | أدرج رمز الدولة. | Helper text |
| H4N.mobile_error | Enter a valid mobile number, including the country code. | أدخل رقم هاتف محمول صحيحًا مع رمز الدولة. | Error, invalid number |
| H4N.consent | I confirm this person has agreed to be contacted for this signup. | أؤكد أن هذا الشخص وافق على التواصل معه فيما يخص هذا التسجيل. | Checkbox label |
| H4N.consent_error | Confirm before continuing. | أكّد قبل المتابعة. | Error, checkbox unchecked |
| H4N.back | Back | رجوع | Secondary button → H4 |
| H4N.continue | Continue | متابعة | Primary button → S5 |

---

## SHARED — S5 create account (both tracks)

| Key | EN | AR | Usage note |
|---|---|---|---|
| S5.progress | Step 5 of 7 | الخطوة 5 من 7 | Progress label |
| S5.eyebrow | Your login | بيانات الدخول | Eyebrow |
| S5.heading | Create your account | أنشئ حسابك | Main heading |
| S5.demo_note | Just your mobile number and a password. Your name fills in automatically. | رقم هاتفك المحمول وكلمة المرور فقط. يُملأ اسمك تلقائيًا. | Exact required demo line; render verbatim |
| S5.body | We use your mobile number to verify your account. Your name comes from your device autofill. | نستخدم رقم هاتفك المحمول للتحقق من حسابك. ويُملأ اسمك من التعبئة التلقائية في جهازك. | Body copy; explains autofill |
| S5.mobile_label | Mobile number | رقم الهاتف المحمول | Field label |
| S5.mobile_placeholder | Example: +00 000 000 000 | مثال: +00 000 000 000 | Input placeholder (format example) |
| S5.mobile_helper | Include the country code. We will send a verification code here. | أدرج رمز الدولة. سنرسل رمز تحقق إلى هذا الرقم. | Helper text |
| S5.mobile_error | Enter a valid mobile number, including the country code. | أدخل رقم هاتف محمول صحيحًا مع رمز الدولة. | Error, invalid number |
| S5.password_label | Password | كلمة المرور | Field label |
| S5.password_placeholder | Enter a password | أدخل كلمة المرور | Input placeholder |
| S5.password_helper | Choose a strong password. | اختر كلمة مرور قوية. | Helper text |
| S5.password_error | Password is too short. Try a longer one. | كلمة المرور قصيرة جدًا. جرّب كلمة أطول. | Error, weak password |
| S5.confirm_label | Confirm password | تأكيد كلمة المرور | Second password field label |
| S5.confirm_placeholder | Enter the password again | أعد إدخال كلمة المرور | Second password field placeholder |
| S5.confirm_helper | Type the same password a second time. | اكتب كلمة المرور نفسها مرة ثانية. | Helper text |
| S5.confirm_error | Passwords do not match. | كلمتا المرور غير متطابقتين. | Error, mismatch |
| S5.terms | By continuing, you agree to the Terms of Service and Privacy Policy. | بالمتابعة، أنت توافق على شروط الخدمة وسياسة الخصوصية. | Terms line beside checkbox |
| S5.terms_error | Accept the terms to continue. | اقبل الشروط للمتابعة. | Error, terms not accepted |
| S5.back | Back | رجوع | Secondary button |
| S5.continue | Create account | إنشاء الحساب | Primary button → S6 |

---

## SHARED — S6 SMS code (both tracks)

| Key | EN | AR | Usage note |
|---|---|---|---|
| S6.progress | Step 6 of 7 | الخطوة 6 من 7 | Progress label |
| S6.eyebrow | Verify your number | تحقق من رقمك | Eyebrow |
| S6.heading | Check your messages | تحقق من رسائلك | Main heading |
| S6.body | We sent a verification code to your mobile number. Enter it below to confirm it is you. | أرسلنا رمز تحقق إلى رقم هاتفك المحمول. أدخله أدناه للتأكد من أنك أنت. | Body copy |
| S6.code_label | Verification code | رمز التحقق | Field label |
| S6.code_placeholder | Enter the code | أدخل الرمز | Input placeholder |
| S6.code_helper | The code was sent by SMS. | أُرسل الرمز عبر رسالة قصيرة. | Helper text |
| S6.code_error | That code is not correct. Check it and try again. | الرمز غير صحيح. تحقق منه وحاول مرة أخرى. | Error, invalid code |
| S6.resend | Resend code | إعادة إرسال الرمز | Tertiary button |
| S6.resend_helper | Did not get it? Send a new code. | لم يصلك؟ أرسل رمزًا جديدًا. | Helper text above resend |
| S6.wrong_number | Use a different number | استخدام رقم آخر | Link label → S6N |
| S6.verify | Verify and continue | تحقق ومتابعة | Primary button → S7 |
| S6.back | Back | رجوع | Secondary button |

---

## SHARED — S6N wrong-number correction (both tracks)

| Key | EN | AR | Usage note |
|---|---|---|---|
| S6N.progress | Step 6 of 7 | الخطوة 6 من 7 | Progress label; still step 6 |
| S6N.eyebrow | Correct your number | تصحيح رقمك | Eyebrow |
| S6N.heading | Enter the right mobile number | أدخل رقم الهاتف الصحيح | Main heading |
| S6N.body | We will send a new verification code to this number. Your password stays the same. | سنرسل رمز تحقق جديدًا إلى هذا الرقم. تبقى كلمة المرور كما هي. | Body copy |
| S6N.mobile_label | Mobile number | رقم الهاتف المحمول | Field label |
| S6N.mobile_placeholder | Example: +00 000 000 000 | مثال: +00 000 000 000 | Input placeholder (format example) |
| S6N.mobile_helper | Include the country code. | أدرج رمز الدولة. | Helper text |
| S6N.mobile_error | Enter a valid mobile number, including the country code. | أدخل رقم هاتف محمول صحيحًا مع رمز الدولة. | Error, invalid number |
| S6N.save | Save and resend code | حفظ وإعادة إرسال الرمز | Primary button → S6 |
| S6N.cancel | Back to code | العودة إلى الرمز | Secondary button → S6 |

---

## SHARED — S7 verified / post-submit success (both tracks)

| Key | EN | AR | Usage note |
|---|---|---|---|
| S7.progress | Setup complete | اكتمل الإعداد | Progress label; replaces step counter |
| S7.eyebrow | All set | تم | Eyebrow |
| S7.heading | Your number is verified. | تم التحقق من رقمك. | Success heading |
| S7.body | Your signup is complete. You can now continue to your workspace. | اكتمل تسجيلك. يمكنك الآن المتابعة إلى مساحة العمل الخاصة بك. | Success copy |
| S7.status | Verified | تم التحقق | Status badge |
| S7.ref_label | Example reference | مرجع توضيحي | Label above the demo reference |
| S7.ref_value | CHV000 — illustrative example, not a live record. | CHV000 — مثال توضيحي، وليس سجلًا فعليًا. | Demo reference, explicitly labelled illustrative; only screen where this token appears |
| S7.ref_helper | Shown for demo purposes only. | معروض لأغراض العرض التوضيحي فقط. | Helper text under reference |
| S7.cta | Go to workspace | الانتقال إلى مساحة العمل | Primary button |
| S7.secondary | Start another signup | بدء تسجيل آخر | Secondary button |

---

## Banned words / claims

Never use these, or any Arabic equivalent, in any screen string:

- Fee and commercial-term wording: `free`, `no fees`, `commission`, `pricing`.
- Outcome promises: `guaranteed`, `will save`, `get approved`, or any fixed savings/approval figure presented as a result.
- Financing, credit or loan wording, especially on the hotel track.
- The retired CFO-approval headline from earlier drafts.
- Savings percentages or amounts unless explicitly labelled illustrative. This sheet uses none.
- The demo reference token outside the S7 success screen.
- Vendor names, source links, stock levels or binding offers in buyer-facing discovery copy.

---

## Correction compliance

| Correction | Exact keys that satisfy it | Status |
|---|---|---|
| 1 — account asks only for mobile and password twice, no name field | `S5.mobile_label`, `S5.password_label`, `S5.password_placeholder`, `S5.confirm_label`, `S5.confirm_placeholder`, `S5.demo_note`, `S5.body`, `S5.terms` | PASS — no name-field key exists on S5; required demo line is verbatim at `S5.demo_note` with AR at the same key |
| 2 — role question, then signing/approval question, on both tracks; No-branch collects full name and mobile | Supplier: `S3.heading`, `S4.heading`, `S4.no`, `S4N.name_label`, `S4N.mobile_label`; Hotel: `H3.heading`, `H4.heading`, `H4.no`, `H4N.name_label`, `H4N.mobile_label` | PASS — order is role → authority → alternate-path contact capture |
| 3 — hotel hook leads with solver, control and savings intent, no financing, no promised figures | `H1.eyebrow`, `H1.heading`, `H1.body`, `H1.control`, `H1.value_control`, `H1.value_compare` | PASS — solver named in eyebrow and heading; "looks for the best combined total" describes function, not a result; no financing wording and no savings figures |
| 4 — demo reference only on post-submit success, clearly illustrative | `S7.ref_label`, `S7.ref_value`, `S7.ref_helper` | PASS — token appears only in `S7.ref_value`, labelled as an illustrative example; `S1` and `H1` contain no reference token |
