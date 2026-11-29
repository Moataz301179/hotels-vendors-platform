import { handleErpRequest } from "@/lib/erp/handler";

export async function POST(request: Request) {
  return handleErpRequest(request, "PUSH_STOCK_LEVELS");
}
