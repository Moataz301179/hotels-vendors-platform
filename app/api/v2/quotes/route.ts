import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { appendNetworkTransactionEvent } from "@/lib/procurement/network-transaction-ledger";
import { costBreakdown } from "@/lib/procurement/pre-spend";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { FinancialAccessDeniedError, requireFinancialAccess } from "@/lib/auth/financial-access";
import { hasResolvedProductEvidence } from "@/lib/catalog/resolved-product-evidence";
import { toAnonymousQuoteComparison } from "@/lib/procurement/anonymous-commercial-disclosure";
import { resolveDualPrice, DualPriceEngineError } from "@/lib/fintech/dual-price-engine";
import { getDualPriceBufferSettings } from "@/lib/fintech/buffer-settings";
import { z } from "zod";

const quoteInput=z.object({rfqId:z.string().min(1),unitPrice:z.number().finite().positive().max(10_000_000),quantity:z.number().int().positive().max(1_000_000),deliveryFee:z.number().finite().min(0).max(1_000_000),taxAmount:z.number().finite().min(0).max(1_000_000),leadTimeDays:z.number().int().positive().max(365).optional(),validUntil:z.coerce.date().optional(),notes:z.string().trim().max(2000).optional(),creditPrice:z.number().finite().positive().max(10_000_000).optional(),cashPrice:z.number().finite().positive().max(10_000_000).optional(),supplierConfirmedConversion:z.boolean().optional()});

async function requireProcurementPermission(user:{id:string;tenantId:string;platformRole:string},code:string,errorCode:string){
 try{await requirePermission({userId:user.id,tenantId:user.tenantId,platformRole:user.platformRole},code);return null;}
 catch(error){if(error instanceof PermissionDeniedError)return NextResponse.json({error:errorCode},{status:403});throw error;}
}

async function quoteSubmissionBlock(user: NonNullable<Awaited<ReturnType<typeof getActor>>>) {
  try {
    await requirePermission({ userId: user.id, tenantId: user.tenantId, platformRole: user.platformRole }, 'quote:submit');
    await requireFinancialAccess(user);
    return null;
  } catch (error) {
    if (error instanceof PermissionDeniedError) return 'QUOTE_SUBMIT_PERMISSION_REQUIRED';
    if (error instanceof FinancialAccessDeniedError) return error.code;
    throw error;
  }
}

export async function GET(){
 const user=await getActor();if(!user)return NextResponse.json({error:"UNAUTHENTICATED"},{status:401});
 if(user.platformRole!=="SUPPLIER"&&!['HOTEL','ADMIN'].includes(user.platformRole))return NextResponse.json({error:"COMMERCIAL_COMPARISON_ACCESS_REQUIRED"},{status:403});
 const permissionError=await requireProcurementPermission(user,'order:read','ORDER_READ_PERMISSION_REQUIRED');if(permissionError)return permissionError;
 if(user.platformRole==='SUPPLIER'){
  if(!user.supplierId)return NextResponse.json({error:'VERIFIED_SUPPLIER_CONTEXT_REQUIRED'},{status:403});
  const supplier=await prisma.supplier.findFirst({where:{id:user.supplierId,tenantId:user.tenantId,status:'ACTIVE',isVerified:true,deletedAt:null},select:{id:true}});
  if(!supplier)return NextResponse.json({error:'Supplier verification is required before viewing quotes'},{status:403});
 }
 const grants=user.platformRole==='SUPPLIER'&&user.supplierId
  ?await prisma.rfqSupplierAccess.findMany({where:{supplierId:user.supplierId,supplierTenantId:user.tenantId,revokedAt:null},select:{rfqId:true}})
  :null;
 const where=grants?{supplierId:user.supplierId!,rfqId:{in:grants.map(grant=>grant.rfqId)},deletedAt:null}:{tenantId:user.tenantId,deletedAt:null};
 const quotes=await prisma.procurementQuote.findMany({where,include:{rfq:{select:{id:true,productId:true,requestedQty:true,status:true,tenantId:true,responseDeadline:true}}},orderBy:{submittedAt:"desc"},take:100});
 const productIds=[...new Set(quotes.flatMap(quote=>quote.rfq.productId?[quote.rfq.productId]:[]))];
 const supplierIds=[...new Set(quotes.map(quote=>quote.supplierId))];
 const products=productIds.length?await prisma.product.findMany({where:{id:{in:productIds},supplierId:{in:supplierIds},deletedAt:null},select:{id:true,name:true,sku:true,unitOfMeasure:true}}):[];
 const productById=new Map(products.map(product=>[product.id,product]));
 const grantCounts=await prisma.rfqSupplierAccess.groupBy({by:['rfqId'],where:{rfqId:{in:quotes.map(quote=>quote.rfqId)},revokedAt:null},_count:{_all:true}});
 const grantCountByRfq=new Map(grantCounts.map(entry=>[entry.rfqId,entry._count._all]));
 const contextualized=quotes.map(quote=>({...quote,rfq:{...quote.rfq,supplierGrantCount:grantCountByRfq.get(quote.rfqId)??0,product:productById.get(quote.rfq.productId??'')??null}}));
 if(user.platformRole==='SUPPLIER')return NextResponse.json({quotes:contextualized, submissionBlock:await quoteSubmissionBlock(user)});
 return NextResponse.json({quotes:contextualized.map((quote,index)=>toAnonymousQuoteComparison(quote,index,costBreakdown(quote)))});
}
export async function POST(req:Request){
 const user=await getActor();if(!user)return NextResponse.json({error:"UNAUTHENTICATED"},{status:401});
 if(user.platformRole!=="SUPPLIER"||!user.supplierId)return NextResponse.json({error:"VERIFIED_SUPPLIER_CONTEXT_REQUIRED"},{status:403});
 const submissionBlock = await quoteSubmissionBlock(user);
 if (submissionBlock) return NextResponse.json({error:submissionBlock},{status:403});
 const supplier=await prisma.supplier.findFirst({where:{id:user.supplierId,tenantId:user.tenantId,status:"ACTIVE",isVerified:true,deletedAt:null},select:{id:true}});if(!supplier)return NextResponse.json({error:"Supplier verification is required before submitting quotes"},{status:403});
 const parsed=quoteInput.safeParse(await req.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"rfqId, unitPrice and quantity are required"},{status:400});const b=parsed.data;const {rfqId,unitPrice,quantity}=b;
 if(unitPrice*quantity>9000000000)return NextResponse.json({error:"The stated product amount is too large"},{status:400});
 const grant=await prisma.rfqSupplierAccess.findFirst({where:{rfqId,supplierId:supplier.id,supplierTenantId:user.tenantId,revokedAt:null},select:{rfqId:true,hotelTenantId:true,productId:true}});
 if(!grant)return NextResponse.json({error:"RFQ is not assigned to your supplier tenant"},{status:404});
 const rfq=await prisma.rfqRequest.findFirst({where:{id:grant.rfqId,tenantId:grant.hotelTenantId,deletedAt:null},select:{id:true,productId:true,buyerId:true,requestedQty:true,tenantId:true,status:true,responseDeadline:true}});
 if(!rfq)return NextResponse.json({error:"RFQ is not assigned to your supplier account"},{status:404});
 if(!['PENDING','QUOTED'].includes(rfq.status))return NextResponse.json({error:"RFQ is no longer accepting a commercial response"},{status:409});
 if(rfq.responseDeadline&&rfq.responseDeadline<=new Date())return NextResponse.json({error:'RFQ_RESPONSE_WINDOW_CLOSED'},{status:409});
 if(quantity!==rfq.requestedQty)return NextResponse.json({error:"QUOTE_QUANTITY_MISMATCH"},{status:409});
 const productId=grant.productId??rfq.productId;
 if(!productId)return NextResponse.json({error:"This requirement must be matched to a verified product before it can receive a commercial response"},{status:409});
 const product=await prisma.product.findFirst({where:{id:productId,supplierId:supplier.id,status:"ACTIVE",deletedAt:null,source:{not:'FIXTURE'}},select:{id:true,sourceKey:true}});
 if(!product)return NextResponse.json({error:"The RFQ product is no longer active"},{status:409});
 if(!await hasResolvedProductEvidence(prisma,product))return NextResponse.json({error:'RESOLVED_PRODUCT_EVIDENCE_REQUIRED'},{status:409});
 try{const quote=await prisma.$transaction(async tx=>{
  const claimedAccess=await tx.rfqSupplierAccess.updateMany({where:{rfqId,supplierId:supplier.id,supplierTenantId:user.tenantId,revokedAt:null,respondedAt:null},data:{respondedAt:new Date()}});
  if(claimedAccess.count!==1)throw new Error('RFQ_RESPONSE_ALREADY_SUBMITTED');
  const claimed=await tx.rfqRequest.updateMany({where:{id:rfq.id,tenantId:grant.hotelTenantId,status:{in:['PENDING','QUOTED']},deletedAt:null},data:{status:"QUOTED"}});
  if(claimed.count!==1)throw new Error('RFQ_ALREADY_CLOSED');
  // Dual-price resolution: the supplier may submit credit only, cash only, or
  // both. The engine records the scenario + buffer; the 48h automation later
  // negotiates on the cash price only. A credit-only price is recorded
  // unconverted — conversion + supplier confirmation happen at factoring.
  const bufferSettings = await getDualPriceBufferSettings();
  let dualPrice: { creditPrice: number | null; cashPrice: number | null; bufferRateBps: number; resolvedBufferBps: number | null; scenario: string; factorable: boolean; blockingGate: string | null; } = { creditPrice: null, cashPrice: null, bufferRateBps: bufferSettings.conversionBufferBps, resolvedBufferBps: null, scenario: "NONE", factorable: false, blockingGate: null };
  if (b.creditPrice != null || b.cashPrice != null) {
    try {
      const r = resolveDualPrice({
        supplierCreditPrice: b.creditPrice ?? null,
        supplierCashPrice: b.cashPrice ?? null,
        supplierConfirmedConversion: b.supplierConfirmedConversion === true,
        bufferSettings,
      });
      dualPrice = { creditPrice: r.creditPrice, cashPrice: r.cashPrice, bufferRateBps: bufferSettings.conversionBufferBps, resolvedBufferBps: r.resolvedBufferBps, scenario: r.scenario, factorable: r.factorable, blockingGate: r.blockingGate === "NONE" ? null : r.blockingGate };
    } catch (e) {
      if (e instanceof DualPriceEngineError) throw new Error(`DUAL_PRICE_${e.message}`);
      throw e;
    }
  }
  const created=await tx.procurementQuote.create({data:{rfqId,tenantId:rfq.tenantId,supplierId:supplier.id,buyerId:rfq.buyerId,productId,unitPrice,quantity,currency:"EGP",leadTimeDays:b?.leadTimeDays?Number(b.leadTimeDays):undefined,deliveryFee:Number(b.deliveryFee),taxAmount:Number(b.taxAmount),validUntil:b?.validUntil?new Date(b.validUntil):undefined,notes:b?.notes||undefined,creditPrice:dualPrice.creditPrice,cashPrice:dualPrice.cashPrice,bufferRateBps:dualPrice.bufferRateBps,supplierConfirmedConversion:b.supplierConfirmedConversion===true,factoringDecision:dualPrice.scenario==="NONE"?"NOT_FACTORABLE":dualPrice.scenario==="CASH_ONLY"?"BLOCKED_CASH_ONLY":dualPrice.scenario==="CREDIT_ONLY"?"PENDING_CONVERSION":dualPrice.factorable?"ALLOWED":"BLOCKED_BUFFER_LOW",factoringDecisionReason:"Dual-price engine resolved at quote submission",factoringBlockedGate:dualPrice.blockingGate}});
  const auditLogId=await appendAuditEntry({entityName:"PROCUREMENT_QUOTE",entityId:created.id,actionType:"SUBMITTED",tenantId:rfq.tenantId,actorId:user.id,actorRole:user.platformRole,changes:{rfqId,productId,unitPrice,quantity,supplierId:user.supplierId,creditPrice:dualPrice.creditPrice,cashPrice:dualPrice.cashPrice,bufferRateBps:dualPrice.bufferRateBps,scenario:dualPrice.scenario}},tx);
  await appendNetworkTransactionEvent(tx,{tenantId:rfq.tenantId,rootRfqId:rfq.id,sourceEntityName:'PROCUREMENT_QUOTE',sourceEntityId:created.id,eventType:'SUBMITTED',actorId:user.id,actorRole:user.platformRole,verificationMethod:'VERIFIED_VENDOR_RESPONSE',payload:{quantity,unitPrice,deliveryFee:Number(b.deliveryFee),taxAmount:Number(b.taxAmount),validUntil:b.validUntil?.toISOString()??null,creditPrice:dualPrice.creditPrice,cashPrice:dualPrice.cashPrice,scenario:dualPrice.scenario},auditLogId});
  return created;
 });
 return NextResponse.json({quote,cost:costBreakdown(quote)},{status:201});
 }catch(error){
  if(error instanceof Error&&error.message.startsWith('DUAL_PRICE_'))return NextResponse.json({error:'The submitted credit/cash price pair is not usable.',detail:error.message.slice('DUAL_PRICE_'.length)},{status:400});
  if(error instanceof Error&&['RFQ_RESPONSE_ALREADY_SUBMITTED','RFQ_ALREADY_CLOSED'].includes(error.message))return NextResponse.json({error:'This request is no longer accepting a response from your vendor account.'},{status:409});throw error;}
}

const quoteActionInput = z.object({ quoteId: z.string().min(1) });

/** Supplier lifecycle actions on its own submitted quote: WITHDRAWN. */
export async function DELETE(req: Request) {
  const user = await getActor();
  if (!user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (user.platformRole !== "SUPPLIER" || !user.supplierId) {
    return NextResponse.json({ error: "VERIFIED_SUPPLIER_CONTEXT_REQUIRED" }, { status: 403 });
  }
  const permissionError = await requireProcurementPermission(user, 'quote:submit', 'QUOTE_SUBMIT_PERMISSION_REQUIRED');
  if (permissionError) return permissionError;

  const parsed = quoteActionInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "quoteId is required" }, { status: 400 });

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Conditional write: only the same supplier, only its own tenant row,
      // only while the quote is still SUBMITTED and the RFQ is still accepting
      // responses. A converted, accepted, expired or already-withdrawn quote
      // cannot be withdrawn by a second call.
      const withdrawn = await tx.procurementQuote.updateMany({
        where: {
          id: parsed.data.quoteId,
          supplierId: user.supplierId!,
          supplier: { id: user.supplierId!, tenantId: user.tenantId, status: "ACTIVE", isVerified: true, deletedAt: null },
          status: "SUBMITTED",
          deletedAt: null,
          rfq: { deletedAt: null, status: { in: ["PENDING", "QUOTED"] } },
        },
        data: { status: "WITHDRAWN" },
      });
      if (withdrawn.count !== 1) throw new Error("QUOTE_NOT_WITHDRAWABLE");
      const quote = await tx.procurementQuote.findFirst({
        where: { id: parsed.data.quoteId, supplierId: user.supplierId!, deletedAt: null },
        select: { id: true, rfqId: true, tenantId: true, status: true },
      });
      if (!quote) throw new Error("QUOTE_NOT_FOUND");
      const auditLogId = await appendAuditEntry({
        entityName: "PROCUREMENT_QUOTE", entityId: quote.id, actionType: "WITHDRAWN",
        tenantId: quote.tenantId, actorId: user.id, actorRole: user.platformRole,
        changes: { rfqId: quote.rfqId, from: "SUBMITTED", to: "WITHDRAWN" },
      }, tx);
      await appendNetworkTransactionEvent(tx, {
        tenantId: quote.tenantId, rootRfqId: quote.rfqId,
        sourceEntityName: "PROCUREMENT_QUOTE", sourceEntityId: quote.id, eventType: "WITHDRAWN",
        actorId: user.id, actorRole: user.platformRole, verificationMethod: "AUTHORISED_SUPPLIER_ACTION",
        payload: { rfqId: quote.rfqId }, auditLogId,
      });
      return quote;
    });
    return NextResponse.json({ quote: { id: result.id, status: result.status } });
  } catch (error) {
    if (error instanceof Error && error.message === "QUOTE_NOT_WITHDRAWABLE") {
      return NextResponse.json({ error: "QUOTE_NOT_WITHDRAWABLE", message: "Only a still-open submitted quote can be withdrawn. Accepted, expired or already-closed quotes cannot change state here." }, { status: 409 });
    }
    throw error;
  }
}
