/**
 * Legacy alias — product surface is Cost Control Plane.
 * Route segment config must be declared in-file (Next.js forbids re-exporting `dynamic`).
 */
export const dynamic = "force-dynamic";

export { GET } from "@/app/api/v2/cost-control/concept/route";
