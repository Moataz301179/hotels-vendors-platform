import { SyntheticRecommendationPanel } from "@/components/dashboards/hotel/synthetic-recommendation-panel";
import { canRenderSyntheticRecommendationDemo } from "@/lib/demo/synthetic-panel-boundary";
import { getActor } from "@/lib/v2-auth";

/**
 * Server-only mount point for the static synthetic UI demo. No client role
 * state, hostname check, public route, auth bypass or config change is used.
 */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const actor = await getActor();
  const showSyntheticDemo =
    canRenderSyntheticRecommendationDemo() && actor?.platformRole === "HOTEL";

  return (
    <>
      {children}
      {showSyntheticDemo ? <SyntheticRecommendationPanel /> : null}
    </>
  );
}
