import { NextRequest } from "next/server";
import { apiRoute, authenticate, requirePermission, success } from "@/lib/api-utils";
import { listFunderConnectors, funderFeatureEnabled } from "@/lib/funder/registry";
export const GET = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "financing:manage");
  return success({ featureEnabled: funderFeatureEnabled(), connectors: listFunderConnectors() });
}, { rateLimit: "api" });
