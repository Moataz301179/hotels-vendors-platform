"use client";

import { useLanguage } from "@/lib/i18n/language-context";
import {
  capabilityLabel,
  deskOnlyCapabilities,
  roleCapabilities,
  surfaceLabel,
  surfaceSupportsRole,
  type CapabilityLanguage,
} from "@/lib/capabilities/matrix";

const copy = {
  en: {
    role: "Signed-in role",
    onSurface: (name: string) => `On ${name}`,
    notOnPhone: "This role stays on the web desk. HOVIN is for hotel, supplier and administrator accounts.",
    deskOnly: "Stays on the web desk (not on the phone)",
    empty: "No actions are listed for this role on this surface.",
  },
  ar: {
    role: "الدور المسجّل",
    onSurface: (name: string) => `على ${name}`,
    notOnPhone: "هذا الدور يبقى على مكتب الويب. تطبيق HOVIN مخصص للفنادق والموردين ومسؤولي المنصة.",
    deskOnly: "يبقى على مكتب الويب (غير متاح على الهاتف)",
    empty: "لا توجد إجراءات مدرجة لهذا الدور على هذه الواجهة.",
  },
} as const;

function CapabilityList({ keys, language, empty }: { keys: string[]; language: CapabilityLanguage; empty: string }) {
  if (keys.length === 0) return <p className="ops-lead">{empty}</p>;
  return (
    <ul style={{ margin: 0, paddingInlineStart: 22, display: "grid", gap: 6 }}>
      {keys.map((key) => (
        <li key={key} data-capability={key}>{capabilityLabel(key, language)}</li>
      ))}
    </ul>
  );
}

/**
 * "What this device can do" for the signed-in web role, in the reader's
 * language. The lists come from capabilities/matrix.json, the same file the
 * HOVIN Account screen and the divergence gate read.
 */
export function DeviceCapabilities({ role }: { role: string }) {
  const { locale } = useLanguage();
  const language: CapabilityLanguage = locale === "ar" ? "ar" : "en";
  const c = copy[language];
  const webCapabilities = roleCapabilities("web", role);
  const phoneSupported = surfaceSupportsRole("hovin", role);
  const phoneCapabilities = phoneSupported ? roleCapabilities("hovin", role) : [];
  const deskOnly = phoneSupported ? deskOnlyCapabilities("hovin", role) : [];

  return (
    <div className="ops-form" dir={language === "ar" ? "rtl" : "ltr"} lang={language}>
      <p className="ops-lead"><strong>{c.role}:</strong> {role}</p>
      <section aria-labelledby="device-capabilities-web">
        <h3 id="device-capabilities-web">{c.onSurface(surfaceLabel("web", language))}</h3>
        <CapabilityList keys={webCapabilities} language={language} empty={c.empty} />
      </section>
      <section aria-labelledby="device-capabilities-hovin">
        <h3 id="device-capabilities-hovin">{c.onSurface(surfaceLabel("hovin", language))}</h3>
        {phoneSupported
          ? <CapabilityList keys={phoneCapabilities} language={language} empty={c.empty} />
          : <p className="ops-lead">{c.notOnPhone}</p>}
        {phoneSupported && deskOnly.length > 0 ? (
          <>
            <h4>{c.deskOnly}</h4>
            <CapabilityList keys={deskOnly} language={language} empty={c.empty} />
          </>
        ) : null}
      </section>
    </div>
  );
}
