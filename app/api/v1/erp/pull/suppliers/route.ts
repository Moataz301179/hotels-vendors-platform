import { handleErpRequest } from "@/lib/erp/handler";

export async function POST(request: Request) {
  return handleErpRequest(request, "PULL_SUPPLIERS");
}
