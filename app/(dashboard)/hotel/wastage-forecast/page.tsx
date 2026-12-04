"use client";
import { ModulePage } from "@/components/dashboard/module-page";
export default function Page() {
  return <ModulePage title="Wastage & Forecast" description="Forecast consumption, wastage risk, and reorder signals." empty="This module is wired into the dashboard shell and ready for tenant-scoped data. Connect API data or use demo fixtures to populate it." />;
}
