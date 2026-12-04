"use client";

import { useLanguage } from "@/lib/i18n/language-context";

/** States plainly whether a store link has been published. Never implies an installable app without one. */
export function HovinAvailabilityNote({ available }: { available: boolean }) {
  const { t } = useLanguage();
  return (
    <span className="mobile-release-status hovin-store-note">
      {available
        ? t("hovin.storeLinks")
        : t("hovin.noStoreLink")}
    </span>
  );
}
