(function () {
  "use strict";

  var MEMBER_REFERENCE = "CHV000";
  var LOCALE_KEY = "hv_locale";
  var TRACKS = ["supplier", "hotel"];
  var SCREENS = ["hook", "name", "role", "approve", "account", "sms", "verified"];
  var STEP_KEYS = ["name", "role", "approve", "account", "sms"];

  var COPY = {
    en: {
      chrome: {
        wordmark: "HOTELSVENDORS",
        back: "Go back",
        localeLabel: "ع",
        localeAria: "Switch to Arabic",
        asideSupplier: "For suppliers",
        asideHotel: "For hotels",
        skip: "Skip to content",
        verifiedAria: "Verified",
        showPassword: "Show password",
        hidePassword: "Hide password"
      },
      common: {
        continue: "Continue",
        complete: "Complete - 5 of 5",
        chooseRole: "Choose one to continue.",
        chooseSign: "Choose Yes or No to continue.",
        nextPrototype: "The next step is outside this local prototype.",
        signinPrototype: "Sign-in is outside this local prototype."
      },
      tracks: {
        supplier: {
          docTitle: "Create a supplier account · HotelsVendors",
          meta: "Create your supplier account with a mobile number and password. Add your company details next.",
          rail: {
            overline: "FOR SUPPLIERS",
            headline: "Sell to hotels that already know what they need.",
            body: "A vetted supplier network with aggregated hotel demand, a catalogue buyers can specify from, and requests that arrive with quantities, delivery dates, and supporting evidence.",
            beats: ["Aggregated hotel demand", "Vetted supplier network", "Specified requests"],
            notes: {
              name: "Buyers meet your company before they meet your catalogue.",
              role: "The right role turns on the right permissions from the start.",
              approve: "Approval is a human act. Name the human.",
              account: "Mobile and password. Nothing else to remember.",
              sms: "A code proves the number belongs to you.",
              verified: "Verified. The next step is the details buyers use."
            }
          },
          screens: {
            hook: {
              overline: "FOR SUPPLIERS",
              title: "Sell to hotels that already know what they need.",
              body: "Join a vetted supplier network and put your company in front of hotel buyers, with a catalogue they can specify from and requests that arrive with quantities, delivery dates, and supporting evidence.",
              beats: ["Aggregated hotel demand", "Vetted supplier network", "Specified requests"],
              cta: "Create supplier account",
              support: "About a minute. Mobile and password.",
              signin: "Already registered? Sign in"
            },
            name: {
              overline: "SUPPLIER - COMPANY",
              progressName: "Company",
              title: "What's your company called?",
              helper: "This is the name hotels will see.",
              label: "Company name",
              placeholder: "e.g. Gulf Fresh Produce",
              errors: {
                required: "Enter your company name.",
                short: "Use at least 2 characters.",
                long: "Keep it to 120 characters or fewer."
              }
            },
            role: {
              overline: "SUPPLIER - YOUR ROLE",
              progressName: "Your role",
              title: "What's your role?",
              helper: "This sets your permissions. You can change it later.",
              groupAria: "Your role",
              cards: [
                { value: "owner", title: "Owner / founder", helper: "Sets up the company" },
                { value: "sales", title: "Sales", helper: "Owns buyer relationships" },
                { value: "operations", title: "Operations", helper: "Runs catalogue and orders" },
                { value: "other", title: "Other", helper: "Another role" }
              ],
              otherLabel: "Your role",
              otherError: "Tell us your role."
            },
            approve: {
              overline: "SUPPLIER - SIGNING",
              progressName: "Signing",
              title: "Can you sign for the company?",
              helper: "Approval needs a named person. Tell us who signs.",
              groupAria: "Can you sign for the company?",
              yes: { title: "Yes, I can", helper: "I sign for the company." },
              no: { title: "No, someone else signs", helper: "They'll be the signatory." },
              branch: {
                caption: "Signatory details",
                clarity: "The other signer's details, not the account holder's name.",
                nameLabel: "Their full name",
                namePlaceholder: "e.g. Sara Al Mansoori",
                nameErrors: {
                  required: "Enter the signatory's full name.",
                  long: "Keep it to 80 characters or fewer."
                },
                mobileLabel: "Their mobile number",
                mobilePlaceholder: "+971 50 000 0000",
                mobileHelper: "We'll use these details for approval.",
                mobileErrors: {
                  required: "Enter the signatory's mobile number.",
                  invalid: "Enter a valid mobile number with country code."
                }
              }
            },
            account: {
              overline: "SUPPLIER - ACCOUNT",
              progressName: "Account",
              title: "Create your account.",
              line: "Just your mobile number and a password. Your name fills in automatically.",
              mobileLabel: "Mobile number",
              mobilePlaceholder: "+971 50 000 0000",
              passwordLabel: "Password",
              passwordPlaceholder: "••••••••",
              passwordHelper: "At least 8 characters.",
              confirmLabel: "Confirm password",
              confirmPlaceholder: "••••••••",
              cta: "Create account",
              loading: "Creating account...",
              microcopy: "We'll text you a 6-digit code.",
              errors: {
                mobileRequired: "Enter your mobile number.",
                mobileInvalid: "Enter a valid mobile number with country code.",
                passwordRequired: "Enter a password.",
                passwordShort: "Use at least 8 characters.",
                confirmRequired: "Confirm your password.",
                confirmMismatch: "Passwords don't match.",
                confirmHelper: "Enter the same password again."
              }
            },
            sms: {
              overline: "SUPPLIER - VERIFY",
              progressName: "Verify",
              title: "Enter the code.",
              helper: "We sent a 6-digit code to {mobile}.",
              fieldLabel: "6-digit code",
              placeholder: "000000",
              cta: "Verify",
              loading: "Verifying...",
              routeAnnouncement: "Account created. Enter the 6-digit code we sent to {mobile}.",
              resendCooldown: "Didn't get it? Resend in {timer}",
              resendReady: "Didn't get it? Resend code",
              resendAriaCooldown: "Resend code, available in {seconds} seconds",
              resendAriaReady: "Resend code",
              resendConfirmation: "A new code was sent to {mobile}.",
              wrongNumber: "Wrong number?",
              wrongNumberAria: "Wrong number? Change the number",
              panel: {
                caption: "Change number",
                label: "Mobile number",
                placeholder: "+971 50 000 0000",
                helper: "We'll send a new code to this number.",
                send: "Send new code",
                cancel: "Cancel",
                sent: "Code sent to {mobile}."
              },
              errors: {
                empty: "Enter the 6-digit code.",
                digits: "The code is 6 digits.",
                wrong: "That code doesn't match. Check the SMS or resend.",
                expired: "That code has expired. Resend a new one.",
                mobileInvalid: "Enter a valid mobile number with country code."
              }
            },
            verified: {
              overline: "SUPPLIER - COMPLETE",
              title: "Your account is ready",
              subline: "Supplier account verified.",
              announcement: "Account ready. Your member reference is shown below.",
              refLabel: "Member reference",
              nextLabel: "Next",
              nextText: "Add your company details",
              nextHelper: "Buyers use these details to find you.",
              cta: "Add company details"
            }
          }
        },
        hotel: {
          docTitle: "Create a hotel account · HotelsVendors",
          meta: "Create your hotel account with a mobile number and password. Build your first basket next.",
          rail: {
            overline: "FOR HOTELS",
            headline: "One basket. Every supplier. The best total.",
            body: "Build your basket once. The solver splits it across suppliers at the best total. Approve in one tap.",
            beats: ["Build once", "Solver splits at the best total", "Approve in one tap"],
            notes: {
              name: "The property name is the first thing suppliers verify.",
              role: "The right role turns on the right purchasing view.",
              approve: "Spend approval is a human act. Name the human.",
              account: "Mobile and password. Nothing else to remember.",
              sms: "A code proves the number belongs to you.",
              verified: "Verified. The next step is your first basket."
            }
          },
          screens: {
            hook: {
              overline: "FOR HOTELS",
              title: "One basket. Every supplier. The best total.",
              body: "Build your basket once. The solver splits it across suppliers at the best total. Approve in one tap.",
              beats: ["Build once", "Solver splits at the best total", "Approve in one tap"],
              cta: "Create hotel account",
              support: "About a minute. Mobile and password.",
              signin: "Already registered? Sign in"
            },
            name: {
              overline: "HOTEL - NAME",
              progressName: "Hotel",
              title: "What's your hotel or group called?",
              helper: "Use the name your purchasing team uses.",
              label: "Hotel or group name",
              placeholder: "e.g. Al Noor Hospitality Group",
              errors: {
                required: "Enter your hotel or group name.",
                short: "Use at least 2 characters.",
                long: "Keep it to 120 characters or fewer."
              }
            },
            role: {
              overline: "HOTEL - YOUR ROLE",
              progressName: "Your role",
              title: "What's your role?",
              helper: "This sets your permissions. You can change it later.",
              groupAria: "Your role",
              cards: [
                { value: "procurement", title: "Procurement / purchasing", helper: "Buys and compares" },
                { value: "fnb", title: "F&B / kitchen", helper: "Specifies food and beverage" },
                { value: "operations", title: "Operations / GM", helper: "Approves property spend" },
                { value: "other", title: "Other", helper: "Another role" }
              ],
              otherLabel: "Your role",
              otherError: "Tell us your role."
            },
            approve: {
              overline: "HOTEL - APPROVAL",
              progressName: "Approval",
              title: "Can you approve spend?",
              helper: "Approval needs a named person. Tell us who approves.",
              groupAria: "Can you approve spend?",
              yes: { title: "Yes, I can", helper: "I approve spend for the hotel." },
              no: { title: "No, someone else signs", helper: "They'll be the signatory." },
              branch: {
                caption: "Signatory details",
                clarity: "The other signer's details, not the account holder's name.",
                nameLabel: "Their full name",
                namePlaceholder: "e.g. Sara Al Mansoori",
                nameErrors: {
                  required: "Enter the signatory's full name.",
                  long: "Keep it to 80 characters or fewer."
                },
                mobileLabel: "Their mobile number",
                mobilePlaceholder: "+971 50 000 0000",
                mobileHelper: "We'll use these details for approval.",
                mobileErrors: {
                  required: "Enter the signatory's mobile number.",
                  invalid: "Enter a valid mobile number with country code."
                }
              }
            },
            account: {
              overline: "HOTEL - ACCOUNT",
              progressName: "Account",
              title: "Create your account.",
              line: "Just your mobile number and a password. Your name fills in automatically.",
              mobileLabel: "Mobile number",
              mobilePlaceholder: "+971 50 000 0000",
              passwordLabel: "Password",
              passwordPlaceholder: "••••••••",
              passwordHelper: "At least 8 characters.",
              confirmLabel: "Confirm password",
              confirmPlaceholder: "••••••••",
              cta: "Create account",
              loading: "Creating account...",
              microcopy: "We'll text you a 6-digit code.",
              errors: {
                mobileRequired: "Enter your mobile number.",
                mobileInvalid: "Enter a valid mobile number with country code.",
                passwordRequired: "Enter a password.",
                passwordShort: "Use at least 8 characters.",
                confirmRequired: "Confirm your password.",
                confirmMismatch: "Passwords don't match.",
                confirmHelper: "Enter the same password again."
              }
            },
            sms: {
              overline: "HOTEL - VERIFY",
              progressName: "Verify",
              title: "Enter the code.",
              helper: "We sent a 6-digit code to {mobile}.",
              fieldLabel: "6-digit code",
              placeholder: "000000",
              cta: "Verify",
              loading: "Verifying...",
              routeAnnouncement: "Account created. Enter the 6-digit code we sent to {mobile}.",
              resendCooldown: "Didn't get it? Resend in {timer}",
              resendReady: "Didn't get it? Resend code",
              resendAriaCooldown: "Resend code, available in {seconds} seconds",
              resendAriaReady: "Resend code",
              resendConfirmation: "A new code was sent to {mobile}.",
              wrongNumber: "Wrong number?",
              wrongNumberAria: "Wrong number? Change the number",
              panel: {
                caption: "Change number",
                label: "Mobile number",
                placeholder: "+971 50 000 0000",
                helper: "We'll send a new code to this number.",
                send: "Send new code",
                cancel: "Cancel",
                sent: "Code sent to {mobile}."
              },
              errors: {
                empty: "Enter the 6-digit code.",
                digits: "The code is 6 digits.",
                wrong: "That code doesn't match. Check the SMS or resend.",
                expired: "That code has expired. Resend a new one.",
                mobileInvalid: "Enter a valid mobile number with country code."
              }
            },
            verified: {
              overline: "HOTEL - COMPLETE",
              title: "Your account is ready",
              subline: "Hotel account verified.",
              announcement: "Account ready. Your member reference is shown below.",
              refLabel: "Member reference",
              nextLabel: "Next",
              nextText: "Build your first basket and let the solver split it.",
              nextHelper: "Your hotel details can be added any time.",
              cta: "Build your first basket"
            }
          }
        }
      }
    },
    ar: {
      chrome: {
        wordmark: "HOTELSVENDORS",
        back: "رجوع",
        localeLabel: "EN",
        localeAria: "التبديل إلى الإنجليزية",
        asideSupplier: "للموردين",
        asideHotel: "للفنادق",
        skip: "تخطي إلى المحتوى",
        verifiedAria: "تم التحقق",
        showPassword: "إظهار كلمة المرور",
        hidePassword: "إخفاء كلمة المرور"
      },
      common: {
        continue: "متابعة",
        complete: "مكتمل - 5 من 5",
        chooseRole: "اختر واحدًا للمتابعة.",
        chooseSign: "اختر نعم أو لا للمتابعة.",
        nextPrototype: "الخطوة التالية خارج هذا النموذج المحلي.",
        signinPrototype: "تسجيل الدخول خارج هذا النموذج المحلي."
      },
      tracks: {
        supplier: {
          docTitle: "إنشاء حساب مورد · HotelsVendors",
          meta: "أنشئ حساب المورد برقم الجوال وكلمة المرور. أضف بيانات شركتك بعد ذلك.",
          rail: {
            overline: "للموردين",
            headline: "بِع للفنادق التي تعرف ما تحتاجه بالفعل.",
            body: "شبكة موردين موثوقة، وطلبات فنادق مجمّعة، وكتالوج يمكنهم تحديد أصنافهم منه، وطلبات تصل بالكميات وتواريخ التسليم والمستندات الداعمة.",
            beats: ["طلبات فنادق مجمّعة", "شبكة موردين موثوقة", "طلبات محددة"],
            notes: {
              name: "يتعرّف المشترون إلى شركتك قبل الكتالوج.",
              role: "الدور الصحيح يمنحك الصلاحيات الصحيحة من البداية.",
              approve: "الاعتماد فعل بشري. حدّد الشخص.",
              account: "الجوال وكلمة المرور. لا شيء آخر تتذكره.",
              sms: "الرمز يثبت أن الرقم لك.",
              verified: "تم التحقق. الخطوة التالية هي البيانات التي يستخدمها المشترون."
            }
          },
          screens: {
            hook: {
              overline: "للموردين",
              title: "بِع للفنادق التي تعرف ما تحتاجه بالفعل.",
              body: "انضم إلى شبكة موردين موثوقة، وضع شركتك أمام مشتري الفنادق، بكتالوج يمكنهم تحديد أصنافهم منه، وطلبات تصل بالكميات وتواريخ التسليم والمستندات الداعمة.",
              beats: ["طلبات فنادق مجمّعة", "شبكة موردين موثوقة", "طلبات محددة"],
              cta: "إنشاء حساب مورد",
              support: "حوالي دقيقة. الجوال وكلمة المرور.",
              signin: "لديك حساب؟ تسجيل الدخول"
            },
            name: {
              overline: "المورد - الشركة",
              progressName: "الشركة",
              title: "ما اسم شركتك؟",
              helper: "هذا هو الاسم الذي ستراه الفنادق.",
              label: "اسم الشركة",
              placeholder: "مثال: الخليج للخضار الطازجة",
              errors: {
                required: "أدخل اسم شركتك.",
                short: "استخدم حرفين على الأقل.",
                long: "اجعل الاسم 120 حرفًا أو أقل."
              }
            },
            role: {
              overline: "المورد - دورك",
              progressName: "دورك",
              title: "ما دورك؟",
              helper: "يحدد هذا صلاحياتك. يمكنك تغييره لاحقًا.",
              groupAria: "دورك",
              cards: [
                { value: "owner", title: "مالك / مؤسس", helper: "يدير إعداد الشركة" },
                { value: "sales", title: "مبيعات", helper: "يدير علاقات المشترين" },
                { value: "operations", title: "عمليات", helper: "يدير الكتالوج والطلبات" },
                { value: "other", title: "أخرى", helper: "دور آخر" }
              ],
              otherLabel: "دورك",
              otherError: "أخبرنا بدورك."
            },
            approve: {
              overline: "المورد - التوقيع",
              progressName: "التوقيع",
              title: "هل يمكنك التوقيع عن الشركة؟",
              helper: "الاعتماد يحتاج شخصًا محددًا. أخبرنا من يوقّع.",
              groupAria: "هل يمكنك التوقيع عن الشركة؟",
              yes: { title: "نعم، أستطيع", helper: "أوقّع عن الشركة." },
              no: { title: "لا، شخص آخر يوقّع", helper: "سيكون هو الموقّع." },
              branch: {
                caption: "بيانات الموقّع",
                clarity: "بيانات الموقّع الآخر، وليس اسم صاحب الحساب.",
                nameLabel: "الاسم الكامل للموقّع",
                namePlaceholder: "مثال: سارة المنصوري",
                nameErrors: {
                  required: "أدخل الاسم الكامل للموقّع.",
                  long: "اجعل الاسم 80 حرفًا أو أقل."
                },
                mobileLabel: "رقم جوال الموقّع",
                mobilePlaceholder: "+971 50 000 0000",
                mobileHelper: "سنستخدم هذه البيانات للاعتماد.",
                mobileErrors: {
                  required: "أدخل رقم جوال الموقّع.",
                  invalid: "أدخل رقم جوال صحيحًا مع رمز الدولة."
                }
              }
            },
            account: {
              overline: "المورد - الحساب",
              progressName: "الحساب",
              title: "أنشئ حسابك.",
              line: "رقم جوالك وكلمة مرور فقط. يُملأ اسمك تلقائيًا.",
              mobileLabel: "رقم الجوال",
              mobilePlaceholder: "+971 50 000 0000",
              passwordLabel: "كلمة المرور",
              passwordPlaceholder: "••••••••",
              passwordHelper: "8 أحرف على الأقل.",
              confirmLabel: "تأكيد كلمة المرور",
              confirmPlaceholder: "••••••••",
              cta: "إنشاء الحساب",
              loading: "جارٍ إنشاء الحساب...",
              microcopy: "سنرسل رمزًا من 6 أرقام إلى جوالك.",
              errors: {
                mobileRequired: "أدخل رقم جوالك.",
                mobileInvalid: "أدخل رقم جوال صحيحًا مع رمز الدولة.",
                passwordRequired: "أدخل كلمة المرور.",
                passwordShort: "استخدم 8 أحرف على الأقل.",
                confirmRequired: "أكّد كلمة المرور.",
                confirmMismatch: "كلمتا المرور غير متطابقتين.",
                confirmHelper: "أعد إدخال كلمة المرور نفسها."
              }
            },
            sms: {
              overline: "المورد - التحقق",
              progressName: "التحقق",
              title: "أدخل الرمز.",
              helper: "أرسلنا رمزًا من 6 أرقام إلى {mobile}.",
              fieldLabel: "رمز من 6 أرقام",
              placeholder: "000000",
              cta: "تحقق",
              loading: "جارٍ التحقق...",
              routeAnnouncement: "تم إنشاء الحساب. أدخل الرمز المكوّن من 6 أرقام المرسل إلى {mobile}.",
              resendCooldown: "لم يصلك؟ إعادة الإرسال خلال {timer}",
              resendReady: "لم يصلك؟ إعادة إرسال الرمز",
              resendAriaCooldown: "إعادة إرسال الرمز، متاح خلال {seconds} ثانية",
              resendAriaReady: "إعادة إرسال الرمز",
              resendConfirmation: "أُرسل رمز جديد إلى {mobile}.",
              wrongNumber: "رقم خاطئ؟",
              wrongNumberAria: "رقم خاطئ؟ غيّر الرقم",
              panel: {
                caption: "تغيير الرقم",
                label: "رقم الجوال",
                placeholder: "+971 50 000 0000",
                helper: "سنرسل رمزًا جديدًا إلى هذا الرقم.",
                send: "إرسال رمز جديد",
                cancel: "إلغاء",
                sent: "أُرسل الرمز إلى {mobile}."
              },
              errors: {
                empty: "أدخل الرمز المكوّن من 6 أرقام.",
                digits: "الرمز مكوّن من 6 أرقام.",
                wrong: "الرمز غير مطابق. راجع الرسالة أو أعد الإرسال.",
                expired: "انتهت صلاحية الرمز. أعد إرسال رمز جديد.",
                mobileInvalid: "أدخل رقم جوال صحيحًا مع رمز الدولة."
              }
            },
            verified: {
              overline: "المورد - مكتمل",
              title: "حسابك جاهز",
              subline: "تم التحقق من حساب المورد.",
              announcement: "الحساب جاهز. مرجع العضوية معروض أدناه.",
              refLabel: "مرجع العضوية",
              nextLabel: "التالي",
              nextText: "أضف بيانات شركتك",
              nextHelper: "يستخدم المشترون هذه البيانات للعثور عليك.",
              cta: "إضافة بيانات الشركة"
            }
          }
        },
        hotel: {
          docTitle: "إنشاء حساب فندق · HotelsVendors",
          meta: "أنشئ حساب الفندق برقم الجوال وكلمة المرور. ابنِ سلتك الأولى بعد ذلك.",
          rail: {
            overline: "للفنادق",
            headline: "سلة واحدة. كل الموردين. أفضل إجمالي.",
            body: "ابنِ سلتك مرة واحدة. يوزّعها {solver} على الموردين بأفضل إجمالي. وافق بلمسة واحدة.",
            beats: ["ابنِ مرة واحدة", "يوزّع {solver} بأفضل إجمالي", "وافق بلمسة واحدة"],
            notes: {
              name: "اسم العقار أول ما يتحقق منه الموردون.",
              role: "الدور الصحيح يفتح واجهة الشراء المناسبة.",
              approve: "اعتماد المصروف فعل بشري. حدّد الشخص.",
              account: "الجوال وكلمة المرور. لا شيء آخر تتذكره.",
              sms: "الرمز يثبت أن الرقم لك.",
              verified: "تم التحقق. الخطوة التالية هي سلتك الأولى."
            }
          },
          screens: {
            hook: {
              overline: "للفنادق",
              title: "سلة واحدة. كل الموردين. أفضل إجمالي.",
              body: "ابنِ سلتك مرة واحدة. يوزّعها {solver} على الموردين بأفضل إجمالي. وافق بلمسة واحدة.",
              beats: ["ابنِ مرة واحدة", "يوزّع {solver} بأفضل إجمالي", "وافق بلمسة واحدة"],
              cta: "إنشاء حساب فندق",
              support: "حوالي دقيقة. الجوال وكلمة المرور.",
              signin: "لديك حساب؟ تسجيل الدخول"
            },
            name: {
              overline: "الفندق - الاسم",
              progressName: "الفندق",
              title: "ما اسم فندقك أو مجموعتك؟",
              helper: "استخدم الاسم الذي يستخدمه فريق المشتريات.",
              label: "اسم الفندق أو المجموعة",
              placeholder: "مثال: مجموعة النور للضيافة",
              errors: {
                required: "أدخل اسم فندقك أو مجموعتك.",
                short: "استخدم حرفين على الأقل.",
                long: "اجعل الاسم 120 حرفًا أو أقل."
              }
            },
            role: {
              overline: "الفندق - دورك",
              progressName: "دورك",
              title: "ما دورك؟",
              helper: "يحدد هذا صلاحياتك. يمكنك تغييره لاحقًا.",
              groupAria: "دورك",
              cards: [
                { value: "procurement", title: "المشتريات", helper: "يشتري ويقارن" },
                { value: "fnb", title: "الأغذية والمشروبات / المطبخ", helper: "يحدد الأغذية والمشروبات" },
                { value: "operations", title: "العمليات / المدير العام", helper: "يعتمد مصروفات الفندق" },
                { value: "other", title: "أخرى", helper: "دور آخر" }
              ],
              otherLabel: "دورك",
              otherError: "أخبرنا بدورك."
            },
            approve: {
              overline: "الفندق - الاعتماد",
              progressName: "الاعتماد",
              title: "هل يمكنك اعتماد المصروفات؟",
              helper: "الاعتماد يحتاج شخصًا محددًا. أخبرنا من يعتمد.",
              groupAria: "هل يمكنك اعتماد المصروفات؟",
              yes: { title: "نعم، أستطيع", helper: "أعتمد مصروفات الفندق." },
              no: { title: "لا، شخص آخر يوقّع", helper: "سيكون هو الموقّع." },
              branch: {
                caption: "بيانات الموقّع",
                clarity: "بيانات الموقّع الآخر، وليس اسم صاحب الحساب.",
                nameLabel: "الاسم الكامل للموقّع",
                namePlaceholder: "مثال: سارة المنصوري",
                nameErrors: {
                  required: "أدخل الاسم الكامل للموقّع.",
                  long: "اجعل الاسم 80 حرفًا أو أقل."
                },
                mobileLabel: "رقم جوال الموقّع",
                mobilePlaceholder: "+971 50 000 0000",
                mobileHelper: "سنستخدم هذه البيانات للاعتماد.",
                mobileErrors: {
                  required: "أدخل رقم جوال الموقّع.",
                  invalid: "أدخل رقم جوال صحيحًا مع رمز الدولة."
                }
              }
            },
            account: {
              overline: "الفندق - الحساب",
              progressName: "الحساب",
              title: "أنشئ حسابك.",
              line: "رقم جوالك وكلمة مرور فقط. يُملأ اسمك تلقائيًا.",
              mobileLabel: "رقم الجوال",
              mobilePlaceholder: "+971 50 000 0000",
              passwordLabel: "كلمة المرور",
              passwordPlaceholder: "••••••••",
              passwordHelper: "8 أحرف على الأقل.",
              confirmLabel: "تأكيد كلمة المرور",
              confirmPlaceholder: "••••••••",
              cta: "إنشاء الحساب",
              loading: "جارٍ إنشاء الحساب...",
              microcopy: "سنرسل رمزًا من 6 أرقام إلى جوالك.",
              errors: {
                mobileRequired: "أدخل رقم جوالك.",
                mobileInvalid: "أدخل رقم جوال صحيحًا مع رمز الدولة.",
                passwordRequired: "أدخل كلمة المرور.",
                passwordShort: "استخدم 8 أحرف على الأقل.",
                confirmRequired: "أكّد كلمة المرور.",
                confirmMismatch: "كلمتا المرور غير متطابقتين.",
                confirmHelper: "أعد إدخال كلمة المرور نفسها."
              }
            },
            sms: {
              overline: "الفندق - التحقق",
              progressName: "التحقق",
              title: "أدخل الرمز.",
              helper: "أرسلنا رمزًا من 6 أرقام إلى {mobile}.",
              fieldLabel: "رمز من 6 أرقام",
              placeholder: "000000",
              cta: "تحقق",
              loading: "جارٍ التحقق...",
              routeAnnouncement: "تم إنشاء الحساب. أدخل الرمز المكوّن من 6 أرقام المرسل إلى {mobile}.",
              resendCooldown: "لم يصلك؟ إعادة الإرسال خلال {timer}",
              resendReady: "لم يصلك؟ إعادة إرسال الرمز",
              resendAriaCooldown: "إعادة إرسال الرمز، متاح خلال {seconds} ثانية",
              resendAriaReady: "إعادة إرسال الرمز",
              resendConfirmation: "أُرسل رمز جديد إلى {mobile}.",
              wrongNumber: "رقم خاطئ؟",
              wrongNumberAria: "رقم خاطئ؟ غيّر الرقم",
              panel: {
                caption: "تغيير الرقم",
                label: "رقم الجوال",
                placeholder: "+971 50 000 0000",
                helper: "سنرسل رمزًا جديدًا إلى هذا الرقم.",
                send: "إرسال رمز جديد",
                cancel: "إلغاء",
                sent: "أُرسل الرمز إلى {mobile}."
              },
              errors: {
                empty: "أدخل الرمز المكوّن من 6 أرقام.",
                digits: "الرمز مكوّن من 6 أرقام.",
                wrong: "الرمز غير مطابق. راجع الرسالة أو أعد الإرسال.",
                expired: "انتهت صلاحية الرمز. أعد إرسال رمز جديد.",
                mobileInvalid: "أدخل رقم جوال صحيحًا مع رمز الدولة."
              }
            },
            verified: {
              overline: "الفندق - مكتمل",
              title: "حسابك جاهز",
              subline: "تم التحقق من حساب الفندق.",
              announcement: "الحساب جاهز. مرجع العضوية معروض أدناه.",
              refLabel: "مرجع العضوية",
              nextLabel: "التالي",
              nextText: "ابنِ سلتك الأولى ودع {solver} يوزّعها.",
              nextHelper: "يمكنك إضافة بيانات فندقك في أي وقت.",
              cta: "ابنِ سلتك الأولى"
            }
          }
        }
      }
    }
  };

  var els = {};
  var requestTimer = null;
  var countdownTimer = null;
  var enterTimer = null;

  function freshTrackData() {
    return {
      name: "",
      role: "",
      otherRole: "",
      approve: "",
      signName: "",
      signMobile: "",
      mobile: "",
      password: "",
      confirm: "",
      code: "",
      changeMobile: "",
      showChange: false,
      resend: 30
    };
  }

  var state = {
    track: "supplier",
    screen: "hook",
    locale: "en",
    loading: false,
    errors: {},
    data: {
      supplier: freshTrackData(),
      hotel: freshTrackData()
    }
  };

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $all(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function copy() {
    return COPY[state.locale];
  }

  function trackCopy() {
    return copy().tracks[state.track];
  }

  function screenCopy() {
    return trackCopy().screens[state.screen];
  }

  function data() {
    return state.data[state.track];
  }

  function isRtl() {
    return state.locale === "ar";
  }

  function ltr(value, className) {
    return '<span class="ltr' + (className ? " " + className : "") + '" dir="ltr">' + esc(value) + "</span>";
  }

  function format(text, values) {
    return String(text).replace(/\{(mobile|timer|seconds|solver)\}/g, function (match, key) {
      if (key === "solver") {
        return ltr("Solver");
      }
      if (key === "timer") {
        return ltr(values[key]);
      }
      if (key === "mobile") {
        return ltr(values[key]);
      }
      return esc(values[key]);
    });
  }

  function formatPlain(text, values) {
    return String(text).replace(/\{(mobile|timer|seconds|solver)\}/g, function (match, key) {
      return String(values[key]);
    });
  }

  function normalizeTrack(value) {
    return value === "hotel" ? "hotel" : "supplier";
  }

  function routeScreen(track, screen) {
    if (screen === "name") {
      return track === "supplier" ? "company" : "name";
    }
    if (screen === "approve") {
      return track === "supplier" ? "sign" : "approve";
    }
    return screen;
  }

  function normalizeScreen(track, value) {
    var route = String(value || "").toLowerCase();
    if (route === "hook" || route === "role" || route === "account" || route === "sms" || route === "verified") {
      return route;
    }
    if (route === "company" || route === "name") {
      return "name";
    }
    if (route === "sign" || route === "approve") {
      return "approve";
    }
    return "hook";
  }

  function stepNumber(screen) {
    return STEP_KEYS.indexOf(screen) + 1;
  }

  function currentScreenName() {
    return screenCopy().progressName || "";
  }

  function routeUrl() {
    var params = new URLSearchParams();
    params.set("track", state.track);
    params.set("screen", routeScreen(state.track, state.screen));
    params.set("locale", state.locale);
    var hash = location.hash && /^#\/(supplier|hotel)\//.test(location.hash)
      ? "#/" + state.track + "/" + routeScreen(state.track, state.screen)
      : "";
    return location.pathname + "?" + params.toString() + hash;
  }

  function writeRoute() {
    try {
      history.replaceState(null, "", routeUrl());
    } catch (error) {
      // file:// can reject history updates; routing still works in-page.
    }
  }

  function readRoute() {
    var params = new URLSearchParams(location.search);
    var hashParts = location.hash.replace(/^#\/?/, "").split("/");
    var queryTrack = params.get("track");
    var queryScreen = params.get("screen");
    var hashTrack = hashParts[0];
    var hashScreen = hashParts[1];
    var queryLocale = params.get("locale");
    var stored = "";
    try {
      stored = localStorage.getItem(LOCALE_KEY) || "";
    } catch (error) {
      stored = "";
    }
    state.track = normalizeTrack(queryTrack || hashTrack);
    state.screen = normalizeScreen(state.track, queryScreen || hashScreen || "hook");
    state.locale = queryLocale === "ar" || queryLocale === "en"
      ? queryLocale
      : (stored === "ar" || stored === "en" ? stored : "en");
  }

  function announce(message) {
    var live = els.live;
    if (!live) {
      return;
    }
    live.textContent = "";
    window.setTimeout(function () {
      live.textContent = message;
    }, 20);
  }

  function clearTimer() {
    if (countdownTimer) {
      window.clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  function clearRequest() {
    if (requestTimer) {
      window.clearTimeout(requestTimer);
      requestTimer = null;
    }
  }

  function startCountdown() {
    clearTimer();
    if (state.screen !== "sms") {
      return;
    }
    paintResend();
    countdownTimer = window.setInterval(function () {
      var item = data();
      if (item.resend > 0) {
        item.resend -= 1;
        paintResend();
      }
      if (item.resend <= 0) {
        clearTimer();
      }
    }, 1000);
  }

  function validMobile(value) {
    var trimmed = String(value || "").trim();
    if (!/^\+?[\d\s().-]+$/.test(trimmed)) {
      return false;
    }
    var digits = trimmed.replace(/\D/g, "");
    return digits.length >= 8 && digits.length <= 15;
  }

  function mobileError(value) {
    var trimmed = String(value || "").trim();
    if (!trimmed) {
      return "required";
    }
    return validMobile(trimmed) ? "" : "invalid";
  }

  function validateField(field) {
    var item = data();
    var screen = screenCopy();
    if (field === "name") {
      var value = String(item.name || "").trim();
      if (!value) {
        return screen.errors.required;
      }
      if (value.length < 2) {
        return screen.errors.short;
      }
      if (value.length > 120) {
        return screen.errors.long;
      }
      return "";
    }
    if (field === "otherRole") {
      return String(item.otherRole || "").trim() ? "" : screen.otherError;
    }
    if (field === "signName") {
      var signName = String(item.signName || "").trim();
      if (!signName) {
        return screen.branch.nameErrors.required;
      }
      if (signName.length > 80) {
        return screen.branch.nameErrors.long;
      }
      return "";
    }
    if (field === "signMobile") {
      var signMobileError = mobileError(item.signMobile);
      if (signMobileError === "required") {
        return screen.branch.mobileErrors.required;
      }
      if (signMobileError === "invalid") {
        return screen.branch.mobileErrors.invalid;
      }
      return "";
    }
    if (field === "mobile") {
      var mobileResult = mobileError(item.mobile);
      if (mobileResult === "required") {
        return screen.errors.mobileRequired;
      }
      if (mobileResult === "invalid") {
        return screen.errors.mobileInvalid;
      }
      return "";
    }
    if (field === "password") {
      if (!item.password) {
        return screen.errors.passwordRequired;
      }
      return item.password.length < 8 ? screen.errors.passwordShort : "";
    }
    if (field === "confirm") {
      if (!item.confirm) {
        return screen.errors.confirmRequired;
      }
      return item.confirm === item.password ? "" : screen.errors.confirmMismatch;
    }
    if (field === "code") {
      var code = String(item.code || "");
      if (!code) {
        return screen.errors.empty;
      }
      if (!/^\d{6}$/.test(code)) {
        return screen.errors.digits;
      }
      if (code === "999999") {
        return screen.errors.expired;
      }
      if (code !== "000000" && code !== "123456") {
        return screen.errors.wrong;
      }
      return "";
    }
    if (field === "changeMobile") {
      return validMobile(item.changeMobile) ? "" : screen.errors.mobileInvalid;
    }
    return "";
  }

  function validateScreen() {
    var errors = {};
    var item = data();
    var screen = screenCopy();
    if (state.screen === "name") {
      var nameError = validateField("name");
      if (nameError) {
        errors.name = nameError;
      }
    } else if (state.screen === "role") {
      if (!item.role) {
        errors.roleGroup = copy().common.chooseRole;
      } else if (item.role === "other") {
        var otherError = validateField("otherRole");
        if (otherError) {
          errors.otherRole = otherError;
        }
      }
    } else if (state.screen === "approve") {
      if (!item.approve) {
        errors.approveGroup = copy().common.chooseSign;
      } else if (item.approve === "no") {
        var signNameError = validateField("signName");
        var signMobileError = validateField("signMobile");
        if (signNameError) {
          errors.signName = signNameError;
        }
        if (signMobileError) {
          errors.signMobile = signMobileError;
        }
      }
    } else if (state.screen === "account") {
      ["mobile", "password", "confirm"].forEach(function (field) {
        var message = validateField(field);
        if (message) {
          errors[field] = message;
        }
      });
    } else if (state.screen === "sms") {
      var codeError = validateField("code");
      if (codeError) {
        errors.code = codeError;
      }
      if (item.showChange && !validMobile(item.changeMobile)) {
        errors.changeMobile = screen.errors.mobileInvalid;
      }
    }
    return errors;
  }

  function applyErrors(errors) {
    state.errors = errors || {};
    $all("[data-error-for]").forEach(function (node) {
      var key = node.getAttribute("data-error-for");
      var message = state.errors[key];
      var text = $("[data-error-text]", node);
      if (text) {
        text.textContent = message || "";
      }
      node.hidden = !message;
    });
    $all("[data-field]").forEach(function (node) {
      var key = node.getAttribute("data-field");
      var invalid = Boolean(state.errors[key]);
      if (node.tagName === "FIELDSET") {
        node.setAttribute("aria-invalid", invalid ? "true" : "false");
      } else {
        node.classList.toggle("is-invalid", invalid);
      }
      var control = $("input, textarea, select", node);
      if (control) {
        control.setAttribute("aria-invalid", invalid ? "true" : "false");
      }
    });
    var confirmHelper = $('[data-helper-for="confirm"]');
    if (confirmHelper) {
      confirmHelper.hidden = state.errors.confirm !== screenCopy().errors.confirmMismatch;
    }
  }

  function focusFirstError(errors) {
    var order = state.screen === "approve"
      ? ["approveGroup", "signName", "signMobile"]
      : ["name", "roleGroup", "otherRole", "mobile", "password", "confirm", "code", "changeMobile"];
    var keys = Object.keys(errors || {});
    keys.sort(function (a, b) {
      return order.indexOf(a) - order.indexOf(b);
    });
    var key = keys[0];
    if (!key) {
      return false;
    }
    var field = $('[data-field="' + key + '"]');
    var control = field ? $("input, textarea, select", field) : null;
    if (!control && field && field.tabIndex >= 0) {
      control = field;
    }
    if (control) {
      control.focus();
      return true;
    }
    return false;
  }

  function go(track, screen, options) {
    var nextTrack = normalizeTrack(track);
    var nextScreen = normalizeScreen(nextTrack, screen);
    var previousScreen = state.screen;
    clearRequest();
    clearTimer();
    state.loading = false;
    state.errors = {};
    state.track = nextTrack;
    state.screen = nextScreen;
    if (nextScreen === "sms") {
      var item = data();
      item.showChange = false;
      item.resend = 30;
      if (previousScreen !== "sms") {
        item.code = "";
      }
    }
    writeRoute();
    render(!(options && options.silentFocus));
    if (nextScreen === "sms") {
      startCountdown();
    }
    if (options && options.announce) {
      announce(options.announce);
    }
  }

  function goBack() {
    var order = ["hook", "name", "role", "approve", "account", "sms", "verified"];
    var index = order.indexOf(state.screen);
    if (index > 0 && state.screen !== "verified") {
      go(state.track, order[index - 1]);
    }
  }

  function backIcon() {
    return '<svg class="icon-back" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  }

  function eyeIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  }

  function eyeOffIcon() {
    return '<svg class="eye-slash" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 6.2A10.6 10.6 0 0 1 12 6c6.5 0 10 6 10 6a18.8 18.8 0 0 1-3.1 3.8"/><path d="M6.7 6.7C3.8 8.6 2 12 2 12s3.5 6 10 6c1.8 0 3.4-.5 4.8-1.3"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  }

  function renderHeader() {
    var chrome = copy().chrome;
    var showBack = state.screen !== "hook" && state.screen !== "verified";
    els.header.className = "app-header" + (state.screen === "hook" ? " app-header--hook" : "");
    els.header.innerHTML =
      (showBack
        ? '<button type="button" class="icon-button" data-action="back" aria-label="' + esc(chrome.back) + '">' + backIcon() + "</button>"
        : "") +
      '<span class="wordmark ltr" dir="ltr">' + esc(chrome.wordmark) + "</span>" +
      '<button type="button" class="locale-button ltr" dir="ltr" data-action="locale" aria-label="' + esc(chrome.localeAria) + '">' + esc(chrome.localeLabel) + "</button>";
  }

  function renderProgress() {
    if (state.screen === "hook") {
      els.progress.innerHTML = "";
      return;
    }
    var n = state.screen === "verified" ? 5 : stepNumber(state.screen);
    var name = currentScreenName();
    var label;
    var aria;
    if (state.screen === "verified") {
      label = copy().common.complete;
      aria = label;
    } else if (state.locale === "ar") {
      label = "الخطوة " + n + " من 5 - " + name;
      aria = "الخطوة " + n + " من 5: " + name;
    } else {
      label = "Step " + n + " of 5 - " + name;
      aria = "Step " + n + " of 5: " + name;
    }
    var segments = "";
    for (var i = 1; i <= 5; i += 1) {
      segments += '<span class="progress-segment' + (i <= n ? " progress-segment--filled" : "") + '" aria-hidden="true"></span>';
    }
    els.progress.innerHTML =
      '<div class="progress-block">' +
        '<p class="progress-label">' + esc(label) + "</p>" +
        '<div class="progress-track" role="progressbar" aria-valuemin="1" aria-valuemax="5" aria-valuenow="' + n + '" aria-valuetext="' + esc(aria) + '">' +
          segments +
        "</div>" +
      "</div>";
  }

  function renderEditorial() {
    var rail = trackCopy().rail;
    var beats = rail.beats.map(function (beat) {
      return "<li>" + format(beat, { solver: "Solver" }) + "</li>";
    }).join("");
    var note = state.screen === "hook" ? "" : rail.notes[state.screen];
    els.editorial.innerHTML =
      '<div class="editorial__rule" aria-hidden="true"></div>' +
      '<p class="editorial__overline">' + esc(rail.overline) + "</p>" +
      '<p class="editorial__headline">' + format(rail.headline, { solver: "Solver" }) + "</p>" +
      '<p class="editorial__body">' + format(rail.body, { solver: "Solver" }) + "</p>" +
      '<ul class="rail-beats">' + beats + "</ul>" +
      (note ? '<p class="editorial__note">' + format(note, { solver: "Solver" }) + "</p>" : "");
  }

  function errorBlock(key, className) {
    var message = state.errors[key] || "";
    return '<p class="' + (className || "field__error") + '" id="' + key + '-error" data-error-for="' + key + '" role="alert"' + (message ? "" : " hidden") + ">" +
      '<span class="field__error-marker" aria-hidden="true">!</span><span data-error-text>' + esc(message) + "</span></p>";
  }

  function helpText(id, text) {
    return '<p class="field__help" id="' + id + '">' + text + "</p>";
  }

  function passwordField(id, label, placeholder, helper, autocomplete) {
    var chrome = copy().chrome;
    var value = data()[id] || "";
    var invalid = Boolean(state.errors[id]);
    return '<div class="field field--password' + (invalid ? " is-invalid" : "") + '" data-field="' + id + '">' +
      '<label class="field__label" for="' + id + '">' + esc(label) + "</label>" +
      '<div class="field__control">' +
        '<input class="field__input" id="' + id + '" name="' + id + '" type="password" value="' + esc(value) + '" placeholder="' + esc(placeholder) + '" autocomplete="' + autocomplete + '" aria-required="true" aria-describedby="' + id + '-help ' + id + '-error" aria-invalid="' + (invalid ? "true" : "false") + '"' + (state.loading ? " disabled" : "") + ">" +
        '<button type="button" class="field__eye" data-action="toggle-password" data-target="' + id + '" aria-label="' + esc(chrome.showPassword) + '" aria-pressed="false">' + eyeIcon() + eyeOffIcon() + "</button>" +
      "</div>" +
      helpText(id + "-help", helper) +
      errorBlock(id) +
    "</div>";
  }

  function textField(options) {
    var invalid = Boolean(state.errors[options.id]);
    var describedBy = Array.isArray(options.describedBy) ? options.describedBy.slice() : [];
    if (options.helper) {
      describedBy.unshift(options.id + "-help");
    }
    describedBy.push(options.id + "-error");
    var attrs = [
      'class="field__input' + (options.code ? " sms-code" : "") + '"',
      'id="' + options.id + '"',
      'name="' + options.id + '"',
      'type="' + (options.type || "text") + '"',
      'value="' + esc(data()[options.id] || "") + '"',
      'placeholder="' + esc(options.placeholder || "") + '"'
    ];
    if (options.autocomplete) {
      attrs.push('autocomplete="' + options.autocomplete + '"');
    }
    if (options.inputmode) {
      attrs.push('inputmode="' + options.inputmode + '"');
    }
    if (options.dir) {
      attrs.push('dir="' + options.dir + '"');
    }
    if (options.maxlength) {
      attrs.push('maxlength="' + options.maxlength + '"');
    }
    if (options.pattern) {
      attrs.push('pattern="' + options.pattern + '"');
    }
    attrs.push('aria-required="true"');
    attrs.push('aria-describedby="' + describedBy.join(" ") + '"');
    attrs.push('aria-invalid="' + (invalid ? "true" : "false") + '"');
    if (state.loading) {
      attrs.push("disabled");
    }
    return '<div class="field' + (invalid ? " is-invalid" : "") + '" data-field="' + options.id + '">' +
      '<label class="field__label" for="' + options.id + '">' + esc(options.label) + "</label>" +
      "<input " + attrs.join(" ") + ">" +
      (options.helper ? helpText(options.id + "-help", options.helper) : "") +
      errorBlock(options.id) +
    "</div>";
  }

  function hookView() {
    var screen = screenCopy();
    var beats = screen.beats.map(function (beat) {
      return "<li>" + format(beat, { solver: "Solver" }) + "</li>";
    }).join("");
    return '<section class="screen-view screen-view--hook" aria-labelledby="screen-title">' +
      '<p class="step-overline">' + esc(screen.overline) + "</p>" +
      '<h1 class="display display--hook" id="screen-title" tabindex="-1">' + esc(screen.title) + "</h1>" +
      '<p class="hook-body">' + format(screen.body, { solver: "Solver" }) + "</p>" +
      '<ul class="hook-beats">' + beats + "</ul>" +
    "</section>";
  }

  function nameView() {
    var screen = screenCopy();
    return '<section class="screen-view" aria-labelledby="screen-title">' +
      '<p class="step-overline">' + esc(screen.overline) + "</p>" +
      '<h1 class="display display--step" id="screen-title" tabindex="-1">' + esc(screen.title) + "</h1>" +
      '<p class="helper" id="name-help">' + esc(screen.helper) + "</p>" +
      '<form class="step-form" id="screen-form" novalidate>' +
        textField({
          id: "name",
          label: screen.label,
          placeholder: screen.placeholder,
          autocomplete: "organization",
          maxlength: 120,
          describedBy: ["name-help"]
        }) +
      "</form>" +
    "</section>";
  }

  function roleView() {
    var screen = screenCopy();
    var item = data();
    var cards = screen.cards.map(function (card) {
      var checked = item.role === card.value;
      return '<label class="choice-card">' +
        '<input class="choice-card__input" type="radio" name="role" value="' + card.value + '"' + (checked ? " checked" : "") + (state.loading ? " disabled" : "") + ">" +
        '<span class="choice-card__surface">' +
          '<span class="choice-card__title">' + esc(card.title) + "</span>" +
          '<span class="choice-card__helper">' + esc(card.helper) + "</span>" +
          '<span class="choice-card__check" aria-hidden="true">✓</span>' +
        "</span>" +
      "</label>";
    }).join("");
    var showOther = item.role === "other";
    return '<section class="screen-view" aria-labelledby="screen-title">' +
      '<p class="step-overline">' + esc(screen.overline) + "</p>" +
      '<h1 class="display display--step" id="screen-title" tabindex="-1">' + esc(screen.title) + "</h1>" +
      '<p class="helper" id="role-help">' + esc(screen.helper) + "</p>" +
      '<form class="step-form" id="screen-form" novalidate>' +
        '<fieldset class="choice-group" role="radiogroup" aria-labelledby="role-label" aria-describedby="role-help roleGroup-error" data-field="roleGroup" aria-required="true" aria-invalid="' + (state.errors.roleGroup ? "true" : "false") + '">' +
          '<legend class="sr-only" id="role-label">' + esc(screen.groupAria) + "</legend>" +
          '<div class="choice-grid">' + cards + "</div>" +
          errorBlock("roleGroup", "group-error") +
          '<div class="field inline-field" data-field="otherRole"' + (showOther ? "" : " hidden") + ">" +
            '<label class="field__label" for="otherRole">' + esc(screen.otherLabel) + "</label>" +
            '<input class="field__input" id="otherRole" name="otherRole" type="text" value="' + esc(item.otherRole) + '" autocomplete="organization-title" aria-required="true" aria-describedby="otherRole-error" aria-invalid="' + (state.errors.otherRole ? "true" : "false") + '"' + (state.loading ? " disabled" : "") + ">" +
            errorBlock("otherRole") +
          "</div>" +
        "</fieldset>" +
      "</form>" +
    "</section>";
  }

  function approveView() {
    var screen = screenCopy();
    var item = data();
    var noChecked = item.approve === "no";
    var showBranch = noChecked;
    return '<section class="screen-view" aria-labelledby="screen-title">' +
      '<p class="step-overline">' + esc(screen.overline) + "</p>" +
      '<h1 class="display display--step" id="screen-title" tabindex="-1">' + esc(screen.title) + "</h1>" +
      '<p class="helper" id="approve-help">' + esc(screen.helper) + "</p>" +
      '<form class="step-form" id="screen-form" novalidate>' +
        '<fieldset class="choice-group" role="radiogroup" aria-labelledby="approve-label" aria-describedby="approve-help approveGroup-error" data-field="approveGroup" aria-required="true" aria-invalid="' + (state.errors.approveGroup ? "true" : "false") + '">' +
          '<legend class="sr-only" id="approve-label">' + esc(screen.groupAria) + "</legend>" +
          '<div class="choice-grid choice-grid--sign">' +
            '<label class="choice-card">' +
              '<input class="choice-card__input" type="radio" name="approve" value="yes"' + (item.approve === "yes" ? " checked" : "") + (state.loading ? " disabled" : "") + ">" +
              '<span class="choice-card__surface">' +
                '<span class="choice-card__title">' + esc(screen.yes.title) + "</span>" +
                '<span class="choice-card__helper">' + esc(screen.yes.helper) + "</span>" +
                '<span class="choice-card__check" aria-hidden="true">✓</span>' +
              "</span>" +
            "</label>" +
            '<label class="choice-card">' +
              '<input class="choice-card__input" type="radio" name="approve" value="no"' + (noChecked ? " checked" : "") + (state.loading ? " disabled" : "") + ">" +
              '<span class="choice-card__surface">' +
                '<span class="choice-card__title">' + esc(screen.no.title) + "</span>" +
                '<span class="choice-card__helper">' + esc(screen.no.helper) + "</span>" +
                '<span class="choice-card__check" aria-hidden="true">✓</span>' +
              "</span>" +
            "</label>" +
          "</div>" +
          errorBlock("approveGroup", "group-error") +
          '<div class="inline-branch" id="signatory-branch"' + (showBranch ? "" : " hidden") + ">" +
            '<p class="inline-branch__caption">' + esc(screen.branch.caption) + "</p>" +
            '<p class="inline-branch__clarity">' + esc(screen.branch.clarity) + "</p>" +
            '<div class="field' + (state.errors.signName ? " is-invalid" : "") + '" data-field="signName">' +
              '<label class="field__label" for="signName">' + esc(screen.branch.nameLabel) + "</label>" +
              '<input class="field__input" id="signName" name="signName" type="text" value="' + esc(item.signName) + '" placeholder="' + esc(screen.branch.namePlaceholder) + '" autocomplete="name" maxlength="80" aria-required="true" aria-describedby="signName-error" aria-invalid="' + (state.errors.signName ? "true" : "false") + '"' + (state.loading ? " disabled" : "") + ">" +
              errorBlock("signName") +
            "</div>" +
            '<div class="field' + (state.errors.signMobile ? " is-invalid" : "") + '" data-field="signMobile">' +
              '<label class="field__label" for="signMobile">' + esc(screen.branch.mobileLabel) + "</label>" +
              '<input class="field__input" id="signMobile" name="signMobile" type="tel" inputmode="tel" dir="ltr" value="' + esc(item.signMobile) + '" placeholder="' + esc(screen.branch.mobilePlaceholder) + '" autocomplete="tel" aria-required="true" aria-describedby="signMobile-help signMobile-error" aria-invalid="' + (state.errors.signMobile ? "true" : "false") + '"' + (state.loading ? " disabled" : "") + ">" +
              helpText("signMobile-help", esc(screen.branch.mobileHelper)) +
              errorBlock("signMobile") +
            "</div>" +
          "</div>" +
        "</fieldset>" +
      "</form>" +
    "</section>";
  }

  function accountView() {
    var screen = screenCopy();
    var confirmHelper = state.errors.confirm
      ? '<p class="field__help" id="confirm-help" data-helper-for="confirm">' + esc(screen.errors.confirmHelper) + "</p>"
      : '<p class="field__help" id="confirm-help" data-helper-for="confirm" hidden>' + esc(screen.errors.confirmHelper) + "</p>";
    return '<section class="screen-view" aria-labelledby="screen-title">' +
      '<p class="step-overline">' + esc(screen.overline) + "</p>" +
      '<h1 class="display display--step" id="screen-title" tabindex="-1">' + esc(screen.title) + "</h1>" +
      '<p class="copyline">' + esc(screen.line) + "</p>" +
      '<form class="step-form" id="screen-form" novalidate>' +
        textField({
          id: "mobile",
          label: screen.mobileLabel,
          placeholder: screen.mobilePlaceholder,
          type: "tel",
          inputmode: "tel",
          autocomplete: "tel",
          dir: "ltr",
          maxlength: 24,
          helper: ""
        }) +
        passwordField("password", screen.passwordLabel, screen.passwordPlaceholder, esc(screen.passwordHelper), "new-password") +
        '<div class="field field--password' + (state.errors.confirm ? " is-invalid" : "") + '" data-field="confirm">' +
          '<label class="field__label" for="confirm">' + esc(screen.confirmLabel) + "</label>" +
          '<div class="field__control">' +
            '<input class="field__input" id="confirm" name="confirm" type="password" value="' + esc(data().confirm) + '" placeholder="' + esc(screen.confirmPlaceholder) + '" autocomplete="new-password" aria-required="true" aria-describedby="confirm-help confirm-error" aria-invalid="' + (state.errors.confirm ? "true" : "false") + '"' + (state.loading ? " disabled" : "") + ">" +
            '<button type="button" class="field__eye" data-action="toggle-password" data-target="confirm" aria-label="' + esc(copy().chrome.showPassword) + '" aria-pressed="false">' + eyeIcon() + eyeOffIcon() + "</button>" +
          "</div>" +
          confirmHelper +
          errorBlock("confirm") +
        "</div>" +
        '<p class="microcopy">' + esc(screen.microcopy) + "</p>" +
      "</form>" +
    "</section>";
  }

  function resendLabel(screen, item) {
    if (item.resend > 0) {
      var seconds = String(item.resend);
      var timer = "0:" + (item.resend < 10 ? "0" : "") + seconds;
      return format(screen.resendCooldown, { timer: timer });
    }
    return esc(screen.resendReady);
  }

  function resendAria(screen, item) {
    if (item.resend > 0) {
      return formatPlain(screen.resendAriaCooldown, { seconds: String(item.resend) });
    }
    return screen.resendAriaReady;
  }

  function smsView() {
    var screen = screenCopy();
    var item = data();
    var mobile = item.mobile;
    var isCooling = item.resend > 0;
    return '<section class="screen-view" aria-labelledby="screen-title">' +
      '<p class="step-overline">' + esc(screen.overline) + "</p>" +
      '<h1 class="display display--step" id="screen-title" tabindex="-1">' + esc(screen.title) + "</h1>" +
      '<p class="helper" id="sms-help">' + format(screen.helper, { mobile: mobile }) + "</p>" +
      '<form class="step-form" id="screen-form" novalidate>' +
        textField({
          id: "code",
          label: screen.fieldLabel,
          placeholder: screen.placeholder,
          inputmode: "numeric",
          autocomplete: "one-time-code",
          dir: "ltr",
          maxlength: 6,
          pattern: "[0-9]*",
          code: true,
          describedBy: ["sms-help"]
        }) +
        '<div class="sms-actions">' +
          '<button type="button" class="link-button" data-action="resend" data-resend aria-label="' + esc(resendAria(screen, item)) + '"' + (isCooling ? " disabled" : "") + ">" + resendLabel(screen, item) + "</button>" +
          '<button type="button" class="link-button link-button--strong" data-action="wrong-number" aria-expanded="' + (item.showChange ? "true" : "false") + '" aria-controls="change-panel" aria-label="' + esc(screen.wrongNumberAria) + '">' + esc(screen.wrongNumber) + "</button>" +
        "</div>" +
        '<div class="change-panel" id="change-panel"' + (item.showChange ? "" : " hidden") + ">" +
          '<p class="change-panel__caption">' + esc(screen.panel.caption) + "</p>" +
          '<div class="field' + (state.errors.changeMobile ? " is-invalid" : "") + '" data-field="changeMobile">' +
            '<label class="field__label" for="changeMobile">' + esc(screen.panel.label) + "</label>" +
            '<input class="field__input" id="changeMobile" name="changeMobile" type="tel" inputmode="tel" dir="ltr" value="' + esc(item.changeMobile) + '" placeholder="' + esc(screen.panel.placeholder) + '" autocomplete="tel" aria-required="true" aria-describedby="changeMobile-help changeMobile-error" aria-invalid="' + (state.errors.changeMobile ? "true" : "false") + '"' + (state.loading ? " disabled" : "") + ">" +
            helpText("changeMobile-help", esc(screen.panel.helper)) +
            errorBlock("changeMobile") +
          "</div>" +
          '<div class="change-panel__actions">' +
            '<button type="button" class="btn btn--secondary" data-action="send-change"' + (state.loading ? " disabled" : "") + ">" + esc(screen.panel.send) + "</button>" +
            '<button type="button" class="btn btn--secondary" data-action="cancel-change"' + (state.loading ? " disabled" : "") + ">" + esc(screen.panel.cancel) + "</button>" +
          "</div>" +
        "</div>" +
      "</form>" +
    "</section>";
  }

  function verifiedView() {
    var screen = screenCopy();
    return '<section class="screen-view verified" aria-labelledby="screen-title">' +
      '<p class="step-overline">' + esc(screen.overline) + "</p>" +
      '<img class="verified-check" src="assets/check.svg" width="64" height="64" alt="" aria-hidden="true">' +
      '<span class="sr-only">' + esc(copy().chrome.verifiedAria) + "</span>" +
      '<h1 class="display display--step" id="screen-title" tabindex="-1">' + esc(screen.title) + "</h1>" +
      '<p class="verified-subline">' + esc(screen.subline) + "</p>" +
      '<div class="ref-block">' +
        '<p class="ref-label">' + esc(screen.refLabel) + "</p>" +
        '<p class="ref-value">' + esc(MEMBER_REFERENCE) + "</p>" +
      "</div>" +
      '<div class="next-block">' +
        '<p class="next-label">' + esc(screen.nextLabel) + "</p>" +
        '<p class="next-text">' + format(screen.nextText, { solver: "Solver" }) + "</p>" +
        '<p class="next-helper">' + esc(screen.nextHelper) + "</p>" +
      "</div>" +
    "</section>";
  }

  function renderScreen() {
    if (state.screen === "hook") {
      els.view.innerHTML = hookView();
    } else if (state.screen === "name") {
      els.view.innerHTML = nameView();
    } else if (state.screen === "role") {
      els.view.innerHTML = roleView();
    } else if (state.screen === "approve") {
      els.view.innerHTML = approveView();
    } else if (state.screen === "account") {
      els.view.innerHTML = accountView();
    } else if (state.screen === "sms") {
      els.view.innerHTML = smsView();
    } else {
      els.view.innerHTML = verifiedView();
    }
    els.view.className = "screen-view" + (state.screen === "hook" ? " screen-view--hook" : "") + " screen-view--entering";
    window.clearTimeout(enterTimer);
    enterTimer = window.setTimeout(function () {
      els.view.classList.remove("screen-view--entering");
    }, 220);
  }

  function primaryButton(label, options) {
    var loading = options && options.loading;
    var form = options && options.form;
    var action = options && options.action;
    return '<button class="btn btn--primary" type="' + (form ? "submit" : "button") + '"' +
      (form ? ' form="screen-form"' : "") +
      (action ? ' data-action="' + action + '"' : "") +
      (loading ? ' aria-busy="true" disabled' : "") + ">" +
      (loading ? '<span class="btn__spinner" aria-hidden="true"></span>' : "") +
      '<span data-button-label>' + esc(label) + "</span>" +
    "</button>";
  }

  function renderFooter() {
    if (state.screen === "hook") {
      var hook = screenCopy();
      els.footer.innerHTML = '<div class="footer-actions">' +
        primaryButton(hook.cta, { action: "start" }) +
        '<p class="footer-support">' + esc(hook.support) + "</p>" +
        '<button type="button" class="link-button footer-signin" data-action="signin">' + esc(hook.signin) + "</button>" +
      "</div>";
      return;
    }
    if (state.screen === "verified") {
      els.footer.innerHTML = '<div class="footer-actions">' +
        primaryButton(screenCopy().cta, { action: "finish" }) +
      "</div>";
      return;
    }
    var screen = screenCopy();
    var loadingLabel = state.screen === "account" ? screen.loading : (state.screen === "sms" ? screen.loading : "");
    var label = state.loading && loadingLabel ? loadingLabel : (state.screen === "account" || state.screen === "sms" ? screen.cta : copy().common.continue);
    els.footer.innerHTML = '<div class="footer-actions">' +
      primaryButton(label, { form: true, loading: state.loading }) +
    "</div>";
  }

  function render(focusHeading) {
    var chrome = copy().chrome;
    var body = document.body;
    document.documentElement.lang = state.locale;
    document.documentElement.dir = isRtl() ? "rtl" : "ltr";
    document.title = trackCopy().docTitle;
    var meta = $('meta[name="description"]');
    if (meta) {
      meta.setAttribute("content", trackCopy().meta);
    }
    body.setAttribute("data-track", state.track);
    body.setAttribute("data-screen", state.screen);
    body.setAttribute("data-locale", state.locale);
    if (els.skip) {
      els.skip.textContent = chrome.skip;
    }
    els.editorial.setAttribute("aria-label", state.track === "supplier" ? chrome.asideSupplier : chrome.asideHotel);
    renderHeader();
    renderEditorial();
    renderProgress();
    renderScreen();
    renderFooter();
    applyErrors(state.errors);
    if (focusHeading) {
      var title = $("#screen-title");
      if (title) {
        title.focus();
      }
    }
  }

  function paintResend() {
    if (state.screen !== "sms") {
      return;
    }
    var button = $("[data-resend]");
    if (!button) {
      return;
    }
    var screen = screenCopy();
    var item = data();
    button.innerHTML = resendLabel(screen, item);
    button.setAttribute("aria-label", resendAria(screen, item));
    button.disabled = item.resend > 0;
  }

  function setLocale(locale) {
    state.locale = locale === "ar" ? "ar" : "en";
    try {
      localStorage.setItem(LOCALE_KEY, state.locale);
    } catch (error) {
      // Storage may be unavailable; the current page still reflects the locale.
    }
    writeRoute();
    render(false);
  }

  function focusElement(selector) {
    window.setTimeout(function () {
      var node = $(selector);
      if (node) {
        node.focus();
      }
    }, 0);
  }

  function handleClick(event) {
    var trigger = event.target.closest("[data-action]");
    if (!trigger) {
      return;
    }
    var action = trigger.getAttribute("data-action");
    if (action === "back") {
      goBack();
    } else if (action === "locale") {
      setLocale(state.locale === "en" ? "ar" : "en");
    } else if (action === "start") {
      go(state.track, "name");
    } else if (action === "signin") {
      announce(copy().common.signinPrototype);
    } else if (action === "finish") {
      announce(copy().common.nextPrototype);
    } else if (action === "toggle-password") {
      var targetId = trigger.getAttribute("data-target");
      var input = document.getElementById(targetId);
      if (!input) {
        return;
      }
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      trigger.setAttribute("aria-pressed", show ? "true" : "false");
      trigger.setAttribute("aria-label", show ? copy().chrome.hidePassword : copy().chrome.showPassword);
    } else if (action === "resend") {
      var sms = data();
      if (sms.resend > 0) {
        return;
      }
      sms.resend = 30;
      startCountdown();
      paintResend();
      announce(format(screenCopy().resendConfirmation, { mobile: sms.mobile }));
    } else if (action === "wrong-number") {
      var smsItem = data();
      if (smsItem.showChange) {
        smsItem.showChange = false;
        state.errors = {};
        render(false);
        focusElement('[data-action="wrong-number"]');
      } else {
        smsItem.showChange = true;
        smsItem.changeMobile = smsItem.mobile;
        state.errors = {};
        render(false);
        focusElement("#changeMobile");
      }
    } else if (action === "cancel-change") {
      setChangePanel(false, true);
    } else if (action === "send-change") {
      var changeError = validateField("changeMobile");
      if (changeError) {
        state.errors = { changeMobile: changeError };
        applyErrors(state.errors);
        focusFirstError(state.errors);
        return;
      }
      var changed = data();
      changed.mobile = String(changed.changeMobile || "").trim();
      changed.showChange = false;
      changed.resend = 30;
      changed.code = "";
      state.errors = {};
      render(false);
      startCountdown();
      announce(format(screenCopy().panel.sent, { mobile: changed.mobile }));
      focusElement("#code");
    }
  }

  function setChangePanel(open, returnFocus) {
    var item = data();
    item.showChange = open;
    if (open) {
      item.changeMobile = item.mobile;
    }
    state.errors = {};
    render(false);
    if (returnFocus) {
      focusElement('[data-action="wrong-number"]');
    } else {
      focusElement("#changeMobile");
    }
  }

  function handleChange(event) {
    var target = event.target;
    if (!target || !target.name) {
      return;
    }
    var item = data();
    if (target.name === "role") {
      item.role = target.value;
      delete state.errors.roleGroup;
      if (item.role !== "other") {
        delete state.errors.otherRole;
      }
      var otherField = $('[data-field="otherRole"]');
      if (otherField) {
        otherField.hidden = item.role !== "other";
      }
      applyErrors(state.errors);
    } else if (target.name === "approve") {
      item.approve = target.value;
      delete state.errors.approveGroup;
      if (item.approve === "yes") {
        item.signName = "";
        item.signMobile = "";
        delete state.errors.signName;
        delete state.errors.signMobile;
        var nameInput = $("#signName");
        var mobileInput = $("#signMobile");
        if (nameInput) {
          nameInput.value = "";
        }
        if (mobileInput) {
          mobileInput.value = "";
        }
      }
      var branch = $("#signatory-branch");
      if (branch) {
        branch.hidden = item.approve !== "no";
      }
      applyErrors(state.errors);
    }
  }

  function handleInput(event) {
    var target = event.target;
    if (!target || !target.name) {
      return;
    }
    var item = data();
    if (target.name === "code") {
      var cleaned = String(target.value || "").replace(/\D/g, "").slice(0, 6);
      if (target.value !== cleaned) {
        target.value = cleaned;
      }
      item.code = cleaned;
    } else if (Object.prototype.hasOwnProperty.call(item, target.name)) {
      item[target.name] = target.value;
    } else {
      return;
    }
    if (target.name === "password" && state.errors.confirm) {
      var confirmMessage = validateField("confirm");
      if (confirmMessage) {
        state.errors.confirm = confirmMessage;
      } else {
        delete state.errors.confirm;
      }
    }
    if (state.errors[target.name]) {
      var message = validateField(target.name);
      if (message) {
        state.errors[target.name] = message;
      } else {
        delete state.errors[target.name];
      }
    }
    applyErrors(state.errors);
  }

  function handleBlur(event) {
    var target = event.target;
    if (!target || !target.name) {
      return;
    }
    if (!["name", "otherRole", "signName", "signMobile", "mobile", "password", "confirm", "code", "changeMobile"].includes(target.name)) {
      return;
    }
    var message = validateField(target.name);
    if (message) {
      state.errors[target.name] = message;
    } else {
      delete state.errors[target.name];
    }
    applyErrors(state.errors);
  }

  function simulateRequest(callback) {
    clearRequest();
    requestTimer = window.setTimeout(function () {
      requestTimer = null;
      if (!state.loading) {
        return;
      }
      callback();
    }, 800);
  }

  function handleSubmit(event) {
    if (!event.target || event.target.id !== "screen-form") {
      return;
    }
    event.preventDefault();
    if (state.loading) {
      return;
    }
    var errors = validateScreen();
    if (Object.keys(errors).length) {
      state.errors = errors;
      applyErrors(errors);
      focusFirstError(errors);
      return;
    }
    state.errors = {};
    if (state.screen === "name") {
      go(state.track, "role");
    } else if (state.screen === "role") {
      go(state.track, "approve");
    } else if (state.screen === "approve") {
      go(state.track, "account");
    } else if (state.screen === "account") {
      state.loading = true;
      render(false);
      simulateRequest(function () {
        var mobile = data().mobile;
        var next = trackCopy().screens.sms.routeAnnouncement;
        state.loading = false;
        go(state.track, "sms", {
          announce: formatPlain(next, { mobile: mobile })
        });
      });
    } else if (state.screen === "sms") {
      state.loading = true;
      render(false);
      simulateRequest(function () {
        var message = trackCopy().screens.verified.announcement;
        state.loading = false;
        go(state.track, "verified", { announce: message });
      });
    }
  }

  function handleKeydown(event) {
    if (event.key !== "Escape") {
      return;
    }
    var item = data();
    if (item.showChange) {
      event.preventDefault();
      setChangePanel(false, true);
    }
  }

  function handleRouteChange() {
    clearRequest();
    clearTimer();
    state.loading = false;
    state.errors = {};
    readRoute();
    render(false);
    if (state.screen === "sms") {
      startCountdown();
    }
  }

  function cacheElements() {
    els.header = $("#app-header");
    els.progress = $("#progress-slot");
    els.scroll = $("#screen-scroll");
    els.view = $("#screen-view");
    els.footer = $("#app-footer");
    els.editorial = $("#editorial");
    els.live = $("#live");
    els.skip = $(".skip-link");
  }

  function init() {
    cacheElements();
    readRoute();
    writeRoute();
    render(false);
    if (state.screen === "sms") {
      startCountdown();
    }
    document.addEventListener("click", handleClick);
    document.addEventListener("change", handleChange);
    document.addEventListener("input", handleInput);
    document.addEventListener("blur", handleBlur, true);
    document.addEventListener("submit", handleSubmit);
    document.addEventListener("keydown", handleKeydown);
    window.addEventListener("popstate", handleRouteChange);
    window.addEventListener("hashchange", handleRouteChange);

    window.__hvWizard = {
      go: function (track, screen) {
        go(track, screen);
      },
      setLocale: function (locale) {
        setLocale(locale);
      },
      state: function () {
        var item = data();
        return {
          track: state.track,
          screen: state.screen,
          routeScreen: routeScreen(state.track, state.screen),
          locale: state.locale,
          step: state.screen === "verified" ? 5 : stepNumber(state.screen),
          loading: state.loading,
          values: {
            name: item.name,
            role: item.role,
            otherRole: item.otherRole,
            approve: item.approve,
            signName: item.signName,
            signMobile: item.signMobile,
            mobile: item.mobile,
            password: item.password,
            confirm: item.confirm,
            code: item.code
          }
        };
      }
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
