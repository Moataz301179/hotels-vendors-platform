import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';
import { appendAuditEntry } from '@/lib/audit/tamper-proof';
import { appendNetworkTransactionEvent } from '@/lib/procurement/network-transaction-ledger';
import { costBreakdown } from '@/lib/procurement/pre-spend';
import { supplierFeeFromMerchandise } from '@/lib/procurement/order-fee';
import { hotelAcceptedOrder } from '@/lib/procurement/hotel-commercial-response';
import { PermissionDeniedError, requirePermission } from '@/lib/auth/rbac';
import { FinancialAccessDeniedError, requireFinancialAccess } from '@/lib/auth/financial-access';
import { hasResolvedProductEvidence } from '@/lib/catalog/resolved-product-evidence';
import {
  acceptanceCostsUsable,
  acceptanceOrderMarker,
  earlySelectionAllowed,
  exceptionReasonValid,
  idempotencyKeyValid,
  sealedWindowOpen,
} from '@/lib/procurement/quote-acceptance';
import { z } from 'zod';

const acceptQuoteInput = z.object({
  quoteId: z.string().min(1),
  exceptionReason: z.string().trim().min(10).max(500).optional(),
  // Optional for older clients; when supplied it is validated so the client
  // contract is stable before mobile acceptance is ever enabled.
  idempotencyKey: z.string().trim().optional(),
});

async function existingAcceptanceOrder(quoteId: string, tenantId: string, supplierId: string) {
  // Reconciliation must never turn a successful conversion into a 500 if the
  // read model is unavailable; callers fall back to the 409 contract.
  try { return await prisma.order.findFirst({
    where: { tenantId, supplierId, deliveryInstructions: acceptanceOrderMarker(quoteId), deletedAt: null },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  }); } catch { return null; }
}

export async function POST(req:Request){
 const user=await getActor();if(!user)return NextResponse.json({error:'UNAUTHENTICATED'},{status:401});
 if(!['HOTEL','ADMIN'].includes(user.platformRole))return NextResponse.json({error:'HOTEL_ROLE_REQUIRED'},{status:403});
 try{await requirePermission({userId:user.id,tenantId:user.tenantId,platformRole:user.platformRole},'order:create');}catch(error){if(error instanceof PermissionDeniedError)return NextResponse.json({error:'ORDER_CREATE_PERMISSION_REQUIRED'},{status:403});throw error;}
 try{await requireFinancialAccess(user);}catch(error){if(error instanceof FinancialAccessDeniedError)return NextResponse.json({error:error.code},{status:403});throw error;}
  const parsed=acceptQuoteInput.safeParse(await req.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:'quoteId is required'},{status:400});
  if(parsed.data.idempotencyKey!==undefined&&!idempotencyKeyValid(parsed.data.idempotencyKey))return NextResponse.json({error:'QUOTE_ACCEPT_IDEMPOTENCY_KEY_INVALID'},{status:400});
  const quote=await prisma.procurementQuote.findFirst({where:{id:parsed.data.quoteId,tenantId:user.tenantId,deletedAt:null,supplier:{isVerified:true,status:'ACTIVE',deletedAt:null}},include:{rfq:true}});
  if(!quote)return NextResponse.json({error:'An available verified quote was not found'},{status:404});
  // Retry reconciliation: the first attempt may have committed the order while
  // its response was lost. Return the same order instead of a second commitment.
  if(quote.status&&quote.status!=='SUBMITTED'){
   const existing=await existingAcceptanceOrder(quote.id,user.tenantId,quote.supplierId);
   if(existing)return NextResponse.json({order:hotelAcceptedOrder(existing),idempotent:true},{status:200});
   return NextResponse.json({error:'This quote is no longer available for acceptance'},{status:409});
  }
  const costs=costBreakdown(quote);
  if(!acceptanceCostsUsable(quote.quantity,quote.unitPrice,costs))return NextResponse.json({error:'The stored quote must state product, delivery, and tax amounts before it can be selected.'},{status:409});
  const { productCost, deliveryCost, taxCost, totalCost } = costs;
  if(productCost===null||deliveryCost===null||taxCost===null||totalCost===null)return NextResponse.json({error:'The stored quote must state product, delivery, and tax amounts before it can be selected.'},{status:409});
 if(quote.validUntil&&quote.validUntil<new Date())return NextResponse.json({error:'This quote has expired. Request an updated quote.'},{status:409});
 if(!['PENDING','QUOTED'].includes(quote.rfq.status)||quote.rfq.tenantId!==user.tenantId||quote.rfq.deletedAt)return NextResponse.json({error:'This request is no longer available for conversion'},{status:409});
 const fee=supplierFeeFromMerchandise(costs.productCost);
 if(parsed.data.exceptionReason!==undefined&&!exceptionReasonValid(parsed.data.exceptionReason))return NextResponse.json({error:'RFQ_EXCEPTION_REASON_INVALID',message:'Record a procurement exception reason between 10 and 500 characters.'},{status:400});
 if(sealedWindowOpen(quote.rfq.responseDeadline)&&!parsed.data.exceptionReason)return NextResponse.json({error:'RFQ_RESPONSE_WINDOW_OPEN',message:'Wait for the sealed response deadline or record a procurement exception reason.'},{status:409});
 // Early selection is a deliberate, recorded exception and is only allowed where
 if(parsed.data.exceptionReason){
  const assignedSuppliers=await prisma.rfqSupplierAccess.count({where:{rfqId:quote.rfqId,revokedAt:null}});
  if(!earlySelectionAllowed(assignedSuppliers,parsed.data.exceptionReason))return NextResponse.json({error:'RFQ_EARLY_EXCEPTION_NOT_PERMITTED',message:'Early selection is only permitted on a request assigned to a single supplier. This request has '+assignedSuppliers+' assigned suppliers, so its sealed window must close first.'},{status:409});
 }
 const productId=quote.productId??quote.rfq.productId;
 if(!productId)return NextResponse.json({error:'A matched verified product is required before this response can become an order.'},{status:409});
 const [hotel,product]=await Promise.all([prisma.hotel.findFirst({where:{tenantId:user.tenantId,status:'ACTIVE',deletedAt:null},select:{id:true}}),prisma.product.findFirst({where:{id:productId,supplierId:quote.supplierId,status:'ACTIVE',deletedAt:null,source:{not:'FIXTURE'}},select:{id:true,sourceKey:true}})]);
 if(!hotel||!product)return NextResponse.json({error:'An active hotel profile and product are required'},{status:409});
 if(!await hasResolvedProductEvidence(prisma,product))return NextResponse.json({error:'RESOLVED_PRODUCT_EVIDENCE_REQUIRED'},{status:409});
 const policyCandidates=await prisma.procurementApprovalPolicy.findMany({where:{tenantId:user.tenantId,isActive:true,deletedAt:null,OR:user.departmentId?[{departmentId:user.departmentId},{departmentId:null}]:[{departmentId:null}],AND:[{OR:[{minAmount:null},{minAmount:{lte:totalCost}}]},{OR:[{maxAmount:null},{maxAmount:{gte:totalCost}}]}]},orderBy:{createdAt:'asc'},select:{id:true,departmentId:true,minAmount:true,maxAmount:true,primaryApproverId:true,secondaryApproverId:true}});
 const policy=policyCandidates.sort((a,b)=>Number(Boolean(b.departmentId))-Number(Boolean(a.departmentId)))[0];
 if(user.departmentId&&!policy)return NextResponse.json({error:'APPROVAL_POLICY_REQUIRED'},{status:409});
 try{
 const order=await prisma.$transaction(async tx=>{
  const claimed=await tx.rfqRequest.updateMany({where:{id:quote.rfqId,tenantId:user.tenantId,status:{in:['PENDING','QUOTED']}},data:{status:'CONVERTED_TO_ORDER',exceptionReason:parsed.data.exceptionReason??undefined}});
  if(claimed.count!==1)throw new Error('ALREADY_CONVERTED');
  await tx.procurementQuote.update({where:{id:quote.id},data:{status:'ACCEPTED'}});
  const subtotal=productCost,total=totalCost;
  const created=await tx.order.create({data:{orderNumber:'HV-'+crypto.randomUUID().slice(0,12).toUpperCase(),tenantId:user.tenantId,hotelId:hotel.id,supplierId:quote.supplierId,requesterId:user.id,departmentId:user.departmentId||undefined,procurementApprovalPolicyId:policy?.id,approvalPolicySnapshot:policy?{policyId:policy.id,departmentId:policy.departmentId,primaryApproverId:policy.primaryApproverId,secondaryApproverId:policy.secondaryApproverId,requiredApproverIds:[policy.primaryApproverId,...(policy.secondaryApproverId?[policy.secondaryApproverId]:[])]}:undefined,status:'PENDING_APPROVAL',currency:quote.currency,subtotal,shippingCost:deliveryCost,vatAmount:taxCost,total,feeBase:fee.base??undefined,appliedFeeRate:fee.rate,feeAmount:fee.amount,deliveryInstructions:'Supplier quote '+quote.id,items:{create:{productId:product.id,quantity:quote.quantity,unitPrice:quote.unitPrice,total:subtotal,creditPrice:quote.creditPrice,cashPrice:quote.cashPrice,bufferRateBps:quote.bufferRateBps,supplierConfirmedConversion:quote.supplierConfirmedConversion}}}});
  const auditLogId=await appendAuditEntry({entityName:'ORDER',entityId:created.id,actionType:'CREATED',tenantId:user.tenantId,actorId:user.id,actorRole:user.platformRole,changes:{quoteId:quote.id,rfqId:quote.rfqId,orderNumber:created.orderNumber,costs,fee,selectionTiming:parsed.data.exceptionReason?'EARLY_EXCEPTION':'AFTER_RESPONSE_DEADLINE',exceptionReason:parsed.data.exceptionReason??null}},tx);
  await appendNetworkTransactionEvent(tx,{tenantId:user.tenantId,rootRfqId:quote.rfqId,orderId:created.id,sourceEntityName:'ORDER',sourceEntityId:created.id,eventType:'CREATED',actorId:user.id,actorRole:user.platformRole,verificationMethod:'AUTHORISED_QUOTE_SELECTION',payload:{quoteId:quote.id,orderNumber:created.orderNumber,costs,fee,exceptionReason:parsed.data.exceptionReason??null},auditLogId});
  return created;
 });
 const buyerOrder=hotelAcceptedOrder(order);
 return NextResponse.json({order:buyerOrder,idempotent:false},{status:201});
 }catch(e){if(e instanceof Error&&e.message==='ALREADY_CONVERTED'){const existing=await existingAcceptanceOrder(quote.id,user.tenantId,quote.supplierId);if(existing)return NextResponse.json({order:hotelAcceptedOrder(existing),idempotent:true},{status:200});return NextResponse.json({error:'This request already has an order'},{status:409});}throw e;}
}
