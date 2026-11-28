import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { resolvedProductEvidenceIds } from "@/lib/catalog/resolved-product-evidence";
import { buyerSafeCatalogImageUrls } from "@/lib/catalog/buyer-safe-media";
import { toAnonymousCatalogProduct } from "@/lib/procurement/anonymous-commercial-disclosure";
import { isGenuineSupplier, isSyntheticProductName } from "@/lib/catalog/synthetic-supplier";

export async function GET(req: Request) {
  const user = await getActor();
  if (!user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (user.platformRole !== 'HOTEL') return NextResponse.json({ error: 'BUYER_CATALOG_ACCESS_REQUIRED' }, { status: 403 });
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim();
  const products = await prisma.product.findMany({
    where: {
      supplier: { status:"ACTIVE", isVerified:true, deletedAt:null },
      status: "ACTIVE", deletedAt: null, source:{not:"FIXTURE"},
      ...(q ? { OR: [
        { name:{contains:q,mode:"insensitive"} },
        { sku:{contains:q,mode:"insensitive"} },
        { description:{contains:q,mode:"insensitive"} },
      ] } : {})
    },
    select: { id:true,uuid:true,sku:true,name:true,description:true,category:true,subcategory:true,unitOfMeasure:true,images:true,sourceKey:true,unitPrice:true,currency:true,pricingMode:true,rfqThresholdQty:true,minOrderQty:true,supplier:{select:{website:true,name:true}} },
    orderBy:{createdAt:"desc"}, take:100
  });
  const eligibleProductIds = await resolvedProductEvidenceIds(prisma, products as any);
  return NextResponse.json({products:(products as any[]).filter(product => eligibleProductIds.has(product.id)).filter(product => isGenuineSupplier(product.supplier) && !isSyntheticProductName(product.name)).map((product)=>({
    ...toAnonymousCatalogProduct(product),
    category: product.category,
    subcategory: product.subcategory ?? null,
    images: buyerSafeCatalogImageUrls({productId:product.id,images:product.images,imageSourceUrl:product.sourceKey,supplierWebsite:product.supplier.website}),
  }))});
}
