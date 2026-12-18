import { EtaConnectPage } from "@/components/marketing/company-pages/eta-connect-page";
import { publicPageMetadata } from "@/lib/seo";
import "../company-pages.css";

export const metadata = publicPageMetadata(
  "Connect ETA E-Invoices | HOTELSVENDORS",
  "Prepare an organisation-authorised Egyptian Tax Authority e-invoicing connection and retain clear control over invoice evidence.",
  "/eta-connect",
);

export default function EtaConnect() {
  return <EtaConnectPage />;
}
