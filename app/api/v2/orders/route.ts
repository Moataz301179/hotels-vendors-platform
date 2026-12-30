import { NextResponse } from "next/server";
import { notifyOrderTransition } from "@/lib/orders/notify";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { evaluateV2Authority } from "@/lib/auth/v2-authority";
import { orderActions } from "@/lib/v2-order-actions";
import { gateOrderTransition, orderStatusWriteGuard, recordApprovalDelegation } from "@/lib/orders/order-state-service";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { appendNetworkTransactionEvent } from "@/lib/procurement/network-transaction-ledger";
import { getUserPermissions, PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { FinancialAccessDeniedError, requireFinancialAccess } from "@/lib/auth/financial-access";
import { managedHotelTenants } from "@/lib/admin/managed-hotel-tenants";
import { classifyEtaCompliance } from "@/lib/logistics/eta-compliance";
import { persistReleaseIntent, dispatchReleaseIntent } from "@/lib/procurement/release-outbox";

const permissionByAction:Record<string,string>={APPROVED:'order:approve',REJECTED:'order:reject',SUPPLIER_ACCEPTED:'order:confirm',CONFIRMED:'order:confirm',IN_TRANSIT:'order:update',RECEIVE:'order:update'};

export async function GET(request:Request){
 const user=await getActor(); if(!user)return NextResponse.json({error:"UNAUTHENTICATED"},{status:401});
 try{await requirePermission({userId:user.id,tenantId:user.tenantId,platformRole:user.platformRole},'order:read');}catch(error){if(error instanceof PermissionDeniedError)return NextResponse.json({error:'ORDER_READ_PERMISSION_REQUIRED'},{status:403});throw error;}
 let tenants: {id:string;name:string}[]|undefined;
 let where:{supplierId?:string;supplier?:{tenantId:string;deletedAt:null};tenantId?:string;deletedAt:null;hotelId?:string};
 // Supplier IDs are not a substitute for tenant scope: a compromised or
 // misconfigured identity must never widen this read across organizations.
 if(user.platformRole==='SUPPLIER') {
  if (!user.supplierId) return NextResponse.json({orders:[]});
  where={supplierId:user.supplierId,supplier:{tenantId:user.tenantId,deletedAt:null},deletedAt:null};
 } // an order belongs to the hotel's tenant; a supplier is scoped by its own supplier id
 else if(user.platformRole==='ADMIN'){
  const manageable=await managedHotelTenants(user.tenantId);
  if(!manageable)return NextResponse.json({error:'PLATFORM_TENANT_REQUIRED'},{status:403});
  tenants=manageable;
  const tenantId=new URL(request.url).searchParams.get('tenantId');
  if(!tenantId)return NextResponse.json({orders:[],tenants});
  if(!tenants.some(tenant=>tenant.id===tenantId))return NextResponse.json({error:'HOTEL_TENANT_NOT_FOUND'},{status:404});
  where={tenantId,deletedAt:null};
 }else where={tenantId:user.tenantId,deletedAt:null};
 const requestedHotelId=request?.url?new URL(request.url).searchParams.get('hotelId'):null;
 if(user.platformRole==='HOTEL'&&requestedHotelId){
  const ownsHotel=await prisma.hotel.findFirst({where:{id:requestedHotelId,tenantId:user.tenantId,deletedAt:null},select:{id:true}});
  if(!ownsHotel)return NextResponse.json({error:'PROPERTY_NOT_FOUND'},{status:404});
  // A portfolio actor with a scoped hotelId narrows its read to that property;
  // the hotel must belong to the same tenant, so this is never a cross-tenant read.
  where={tenantId:user.tenantId,deletedAt:null,hotelId:requestedHotelId};
 }
 const orderId = request?.url ? new URL(request.url).searchParams.get("order") : null;
 const orders=await prisma.order.findMany({where:{...where,...(orderId ? {id:orderId} : {})},include:{supplier:{select:{name:true}},hotel:{select:{name:true}},invoices:{where:{deletedAt:null},select:{id:true,invoiceNumber:true,status:true}},funderAssignments:{orderBy:{selectedAt:'desc'},take:1,include:{factoringCompany:{select:{name:true}}}},items:{where:{deletedAt:null},include:{product:{select:{name:true,sku:true}}}}},orderBy:{createdAt:"desc"},take:100});
 const supplierPermissions = user.platformRole === 'SUPPLIER' && orders.length
   ? new Set(await getUserPermissions({ userId:user.id, tenantId:user.tenantId, platformRole:user.platformRole }))
   : null;
 return NextResponse.json({orders:orders.map(order=>{
  const actions = user.platformRole === 'ADMIN' ? [] : orderActions(user,order);
  const allowedActions = supplierPermissions ? actions.filter(action => supplierPermissions.has(permissionByAction[action])) : actions;
  const actionGuidance = allowedActions.length < actions.length
    ? (actions.includes('SUPPLIER_ACCEPTED') ? 'A colleague with order confirmation permission can accept this order.' : 'A colleague with order update permission can record dispatch.')
    : undefined;
  const invoiceIssued=(order.invoices?.length??0)>0;
  const {supplierId,supplier,invoices=[],funderAssignments=[],feeBase,appliedFeeRate,feeAmount,...safeOrder}=order;
  const feeFields=user.platformRole==='SUPPLIER'||user.platformRole==='ADMIN'?{feeBase,appliedFeeRate,feeAmount}:{};
  const guarantee={paymentGuaranteed:order.paymentGuaranteed,paymentGuaranteeReference:order.paymentGuaranteeReference};
  const latestAssignment=funderAssignments[0];
  const assignmentView=user.platformRole==='SUPPLIER'?{}:{funderAssignment:latestAssignment?{id:latestAssignment.id,name:latestAssignment.factoringCompany.name,status:latestAssignment.status,selectedAt:latestAssignment.selectedAt,decidedAt:latestAssignment.decidedAt,reference:latestAssignment.funderReference}:null};
  // Keep the private foreign key out of every order DTO. The explicit void
  // marks the omission as intentional for lint without weakening that boundary.
  void supplierId;
  return {...safeOrder,...feeFields,...guarantee,...assignmentView,invoices,invoiceIssued,...(user.platformRole==='HOTEL'&&!invoiceIssued?{}:{supplier}),etaCompliance:classifyEtaCompliance(order),allowedActions,actionGuidance};
 }),tenants});
}

export async function POST(req:Request){
 const user=await getActor(); if(!user)return NextResponse.json({error:"UNAUTHENTICATED"},{status:401});
 if(!["HOTEL","ADMIN"].includes(user.platformRole))return NextResponse.json({error:"HOTEL_ROLE_REQUIRED"},{status:403});
 // Orders must originate from a tenant-scoped accepted supplier quote.  Keeping
 // this legacy endpoint closed prevents bypassing RFQ assignment, quote terms,
 // authority policy, payment guarantees, and the associated audit trail.
 void req;
 return NextResponse.json({error:"RFQ_QUOTE_ACCEPT_REQUIRED",message:"Create an RFQ and accept a verified supplier quote before creating an order."},{status:409});
}

function requiredApproverIdsFromSnapshot(order: { approvalPolicySnapshot: unknown } & Record<string, unknown>): string[] {
  const snapshot = order.approvalPolicySnapshot as { requiredApproverIds?: string[] } | null;
  return (snapshot?.requiredApproverIds ?? []).filter(Boolean);
}

export async function PATCH(req:Request){
 const user=await getActor();if(!user)return NextResponse.json({error:'UNAUTHENTICATED'},{status:401});
 const b=await req.json().catch(()=>null);if(typeof b?.id!=='string'||typeof b?.status!=='string')return NextResponse.json({error:'Order ID and status are required'},{status:400});
 const estimatedDelivery=b.status==='IN_TRANSIT'&&typeof b.estimatedDelivery==='string'?new Date(b.estimatedDelivery):null;
 if(b.status==='IN_TRANSIT'&&(!estimatedDelivery||!Number.isFinite(estimatedDelivery.getTime())||estimatedDelivery<=new Date()))return NextResponse.json({error:'A future delivery commitment is required before dispatch.'},{status:400});
 if(user.platformRole==='SUPPLIER'&&!user.supplierId)return NextResponse.json({error:'Supplier profile required'},{status:403});
 const order=await prisma.order.findFirst({where:{id:b.id,deletedAt:null,...(user.platformRole==='SUPPLIER'?{supplierId:user.supplierId!,supplier:{tenantId:user.tenantId,deletedAt:null}}:{tenantId:user.tenantId})},include:{approvals:{where:{deletedAt:null},select:{approverId:true,action:true}}}});
 if(!order)return NextResponse.json({error:'Order not found'},{status:404});
 if(!orderActions(user,order).includes(b.status))return NextResponse.json({error:'Your role cannot perform this order action'},{status:403});
 const permission=permissionByAction[b.status];
 if(!permission)return NextResponse.json({error:'Unsupported order action'},{status:400});
 if(b.status==='RECEIVE')return NextResponse.json({error:'GRN_RECEIPT_REQUIRED'},{status:409});
 try{await requirePermission({userId:user.id,tenantId:user.tenantId,platformRole:user.platformRole},permission);}catch(error){if(error instanceof PermissionDeniedError)return NextResponse.json({error:'ORDER_ACTION_PERMISSION_REQUIRED'},{status:403});throw error;}
 // Purchase-order eligibility: hotel approval requires tax-ID verification plus the
 // completed profile identifier (commercial registration).
 if(user.platformRole==='HOTEL'&&b.status==='APPROVED'){
  try{await requireFinancialAccess(user);}catch(error){if(error instanceof FinancialAccessDeniedError)return NextResponse.json({error:error.code},{status:403});throw error;}
 }
 if(b.status==='APPROVED'){
  const snapshot = order.approvalPolicySnapshot as { requiredApproverIds?: string[] } | null;
  const requiredApproverIds = snapshot?.requiredApproverIds?.filter(Boolean) ?? [];
  if (requiredApproverIds.length > 0) {
   if (!requiredApproverIds.includes(user.id)) return NextResponse.json({error:'APPROVAL_DELEGATE_REQUIRED'},{status:403});
   const existingApproverIds = new Set(order.approvals.filter(a=>a.action==='APPROVED').map(a=>a.approverId));
   if (!existingApproverIds.has(user.id)) {
    await prisma.$transaction(async tx=>{await recordApprovalDelegation(tx,{orderId:order.id,tenantId:order.tenantId,approverId:user.id,beforeState:order.status,actorRole:user.platformRole});});
    existingApproverIds.add(user.id);
   }
   const remainingApproverIds=requiredApproverIds.filter(id=>!existingApproverIds.has(id));
   if (remainingApproverIds.length>0) return NextResponse.json({updated:false,approvalRecorded:true,awaitingApproval:true,remainingApproverIds});
  }
  const authority=await evaluateV2Authority(order.id,{role:user.role,tenantId:user.tenantId});
  if(!authority.allowed)return NextResponse.json({error:authority.reason},{status:409});
 }
 // Audit fix #7/W3: release-on-reject is idempotent per transition — the credit
 // release only runs when the status write still matches this pre-state, so a
 // request that repeats or races the same REJECTED action can never fire twice.
 let creditReleased: { released: boolean } | null = null;
 // The binding release (APPROVED → CONFIRMED) persists the notification/outbox
 // intent in the SAME transaction as the status change, audit entry and
 // network-ledger entry. Dispatch runs only after commit.
 let releaseIntentId: string | null = null;
 const result=await prisma.$transaction(async tx=>{
  // Package 1 + audit W1: the gate (ETA, guarantee, credit reservation via
  // reserveCredit and multi-approver handling) runs INSIDE this caller's
  // transaction, so the reservation write and the Order.status write commit
  // atomically — a gate failure rolls back everything.
  const gate = await gateOrderTransition(tx, {
   orderId: order.id, tenantId: order.tenantId, hotelId: order.hotelId,
   currentStatus: order.status, targetStatus: b.status,
   paymentGuaranteed: order.paymentGuaranteed, subtotal: order.subtotal == null ? null : String(order.subtotal),
   actor: { id: user.id, platformRole: user.platformRole, role: user.role },
   requiredApproverIds: requiredApproverIdsFromSnapshot({ approvalPolicySnapshot: order.approvalPolicySnapshot }),
   approvals: order.approvals,
   estimatedDelivery: estimatedDelivery,
  });
  if(!gate.ok){
   return { gateFailure: { code: gate.code, reason: gate.reason } } as const;
  }
  const acceptanceData=b.status==='SUPPLIER_ACCEPTED'?{supplierAcceptedById:user.id,supplierAcceptedAt:new Date()}:{};
  // The guarantee guard is part of the conditional write, so a concurrent
  // revocation cannot let this transition commit on stale read state.
  const guaranteeGuard=orderStatusWriteGuard(order.status,b.status,order.paymentGuaranteed) as Record<string,unknown>;
  const changed=await tx.order.updateMany({where:{id:order.id,status:order.status,deletedAt:null,...guaranteeGuard},data:{status:b.status,...(estimatedDelivery?{estimatedDelivery}:{}),...acceptanceData}});
  if(changed.count===1){const auditLogId=await appendAuditEntry({entityName:'ORDER',entityId:order.id,actionType:'STATUS_CHANGED',tenantId:order.tenantId,actorId:user.id,actorRole:user.platformRole,changes:{from:order.status,to:b.status,...(estimatedDelivery?{estimatedDelivery:estimatedDelivery.toISOString()}:{}),...(b.status==='SUPPLIER_ACCEPTED'?{supplierAcceptedById:user.id}:{})}},tx);await appendNetworkTransactionEvent(tx,{tenantId:order.tenantId,orderId:order.id,sourceEntityName:'ORDER',sourceEntityId:order.id,eventType:'STATUS_CHANGED',actorId:user.id,actorRole:user.platformRole,verificationMethod:'AUTHORISED_WORKSPACE_WRITE',payload:{from:order.status,to:b.status,estimatedDelivery:estimatedDelivery?.toISOString()??null},auditLogId});
   // The fee is the supplier's: 1% of the merchandise subtotal, recorded on the
   // order at placement (feeBase, appliedFeeRate, feeAmount) and invoiced to the
   // supplier separately. The hotel pays nothing. No fee is charged from this
   // transition path, and no new PlatformCommission row is created here.
   if(b.status==='CONFIRMED'){const intent=await persistReleaseIntent(tx,{tenantId:order.tenantId,userId:order.requesterId,orderId:order.id,orderReference:order.id.slice(-8),releasedById:user.id,releasedByRole:user.platformRole,channel:'IN_APP'});releaseIntentId=intent.id;}
   // Audit fix #7 + W3: release reserved credit on REJECTED in the SAME
   // transaction as the status write. The conditional write above is the
   // idempotency guard (W3): if the status already changed (count=0), no
   // credit release runs, so one OrderId transition releases at most once.
   // Only release a commitment that exists. The reservation service is
   // intentionally a no-op for an order that was rejected before approval.
   if(["REJECTED","CANCELLED"].includes(b.status) && order.hotelId){
    const { releaseCredit } = await import("@/lib/accounting/credit-line");
    const release = await releaseCredit(tx, {
      tenantId: order.tenantId, hotelId: order.hotelId, orderId: order.id,
      actorId: user.id, actorRole: user.platformRole, reason: b.status,
    });
    if (release.released) creditReleased = { released: true };
   }
  }
  return { changed } as const;
 });
 if('gateFailure' in result && result.gateFailure)return NextResponse.json({error:result.gateFailure.code,detail:result.gateFailure.reason},{status:409});
 if(result.changed.count!==1)return NextResponse.json({error:'The order changed. Refresh before acting.'},{status:409});
 void creditReleased;
 // Dispatch AFTER the transaction committed. A dispatch failure leaves the
 // intent pending (sentAt still null) and retryable; it never fails the release.
 if(releaseIntentId){try{await dispatchReleaseIntent(prisma,releaseIntentId);}catch{}}
 // Unified notification: durable, tenant-scoped, preference-aware. Runs AFTER
 // commit so a notification failure cannot roll back the commercial state.
 // Supplier external delivery stays suppressed until final release.
 try{
  await notifyOrderTransition({orderId:order.id,tenantId:order.tenantId,requesterId:order.requesterId,supplierId:order.supplierId,orderNumber:order.orderNumber,from:order.status,to:b.status,actorId:user.id,actorRole:user.platformRole,allowExternal:false});
 }catch(notificationError){console.error('[notifications] order transition notification failed',notificationError);}
 return NextResponse.json({updated:true});
}
