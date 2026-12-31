import { Suspense } from "react";
import { ContactPage } from "@/components/marketing/contact-page/contact-page";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = "Contact HotelsVendors: workspaces, HOVIN installs, partnerships";
const DESCRIPTION =
  "Pick your subject and write to the HotelsVendors team. Hotel and supplier workspaces are self-serve, HOVIN installs are issued per organisation, and a person reads every message.";

export const metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, "/contact"),
  title: { absolute: TITLE },
};

export default function Page() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", background: "var(--pal-ivory)" }} />}>
      <ContactPage />
    </Suspense>
  );
}
