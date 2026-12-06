import { restoreStockForOrder } from '@/lib/procurement/stock-link';
import { NextResponse } from "next/server";
import { notifyOrderTransition } from "@/lib/orders/notify";
import { prisma } from "@/lib/prisma";
import { etaClearanceBypassActive } from '@/lib/eta/clearance';
import { ordersMovedWithoutClearance, stampEtaClearanceBypass } from '@/lib/eta/clearance-stamp';
import { getActor } from "@/lib/v2-auth";
import { evaluateV2Authority } from "@/lib/auth/v2-authority";
import { orderActions } from "@/lib/v2-order-actions";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { appendNetworkTransactionEvent } from "@/lib/procurement/network-transaction-ledger";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { managedHotelTenants } from "@/lib/admin/managed-hotel-tenants";
import { classifyEtaCompliance } from "@/lib/logistics/eta-compliance";
import { persistReleaseIntent, dispatchReleaseIntent } from "@/lib/procurement/release-outbox";

export async function GET(request:Request){
 const user=await getActor(); if(!user)return NextResponse.json({error:"UNAUTHENTICATED"},{status:401});
 try{await requirePermission({userId:user.id,tenantId:user.tenantId,platformRole:user.platformRole},'order:read');}catch(error){if(error instanceof PermissionDeniedError)return NextResponse.json({error:'ORDER_READ_PERMISSION_REQUIRED'},{status:403});throw error;}
 let tenants: {id:string;name:string}[]|undefined;
 let where:{supplierId?:string;tenantId?:string;deletedAt:null};
 // Supplier IDs are not a substitute for tenant scope: a compromised or
 // misconfigured identity must never widen this read across organizations.
 if(user.platformRole==='SUPPLIER') where={supplierId:user.supplierId||'__unassigned__',deletedAt:null}; // an order belongs to the hotel's tenant; a supplier is scoped by its own supplier id
 else if(user.platformRole==='ADMIN'){
  const manageable=await managedHotelTenants(user.tenantId);
  if(!manageable)return NextResponse.json({error:'PLATFORM_TENANT_REQUIRED'},{status:403});
  tenants=manageable;
  const tenantId=new URL(request.url).searchParams.get('tenantId');
  if(!tenantId)return NextResponse.json({orders:[],tenants});
  if(!tenants.some(tenant=>tenant.id===tenantId))return NextResponse.json({error:'HOTEL_TENANT_NOT_FOUND'},{status:404});
  where={tenantId,deletedAt:null};
 }else where={tenantId:user.tenantId,deletedAt:null};
 const orders=await prisma.order.findMany({where,include:{supplier:{select:{name:true}},hotel:{select:{name:true}},invoices:{where:{deletedAt:null},select:{id:true,invoiceNumber:true,status:true,etaStatus:true,etaUuid:true,digitalSignature:true,issueDate:true,dueDate:true,subtotal:true,vatAmount:true,total:true,netPayable:true,factoringStatus:true}},funderAssignments:{orderBy:{selectedAt:'desc'},take:1,include:{factoringCompany:{select:{name:true}}}},items:{where:{deletedAt:null},include:{product:{select:{name:true,sku:true}}}}},orderBy:{createdAt:"desc"},take:100});
 const clearanceBypassed=await ordersMovedWithoutClearance(prisma,orders.map(order=>order.id));
 return NextResponse.json({orders:orders.map(order=>{
  const invoiceIssued=(order.invoices?.length??0)>0;
  const {supplierId,supplier,invoices=[],funderAssignments=[],paymentGuaranteeFunderId,supplierAcceptedById,feeBase,appliedFeeRate,feeAmount,...safeOrder}=order;
  const feeFields=user.platformRole==='SUPPLIER'||user.platformRole==='ADMIN'?{feeBase,appliedFeeRate,feeAmount}:{};
  const guarantee={paymentGuaranteed:order.paymentGuaranteed,paymentGuaranteeReference:order.paymentGuaranteeReference};
  const latestAssignment=funderAssignments[0];
  const assignmentView=user.platformRole==='SUPPLIER'?{}:{funderAssignment:latestAssignment?{id:latestAssignment.id,name:latestAssignment.factoringCompany.name,status:latestAssignment.status,selectedAt:latestAssignment.selectedAt,decidedAt:latestAssignment.decidedAt,reference:latestAssignment.funderReference}:null};
  // Keep the private foreign key out of every order DTO. The explicit void
  // marks the omission as intentional for lint without weakening that boundary.
  void supplierId;
  return {...safeOrder,...feeFields,...guarantee,...assignmentView,invoices,invoiceIssued,...(user.platformRole==='HOTEL'&&!invoiceIssued?{}:{supplier}),etaCompliance:classifyEtaCompliance(order),etaClearanceBypassed:clearanceBypassed.has(order.id),allowedActions:user.platformRole==='ADMIN'?[]:orderActions(user,order)};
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

export async function PATCH(req:Request){
 const user=await getActor();if(!user)return NextResponse.json({error:'UNAUTHENTICATED'},{status:401});
 const b=await req.json().catch(()=>null);if(typeof b?.id!=='string'||typeof b?.status!=='string')return NextResponse.json({error:'Order ID and status are required'},{status:400});
 const estimatedDelivery=b.status==='IN_TRANSIT'&&typeof b.estimatedDelivery==='string'?new Date(b.estimatedDelivery):null;
 if(b.status==='IN_TRANSIT'&&(!estimatedDelivery||!Number.isFinite(estimatedDelivery.getTime())||estimatedDelivery<=new Date()))return NextResponse.json({error:'A future delivery commitment is required before dispatch.'},{status:400});
 const order=await prisma.order.findFirst({where:{id:b.id,deletedAt:null,...(user.platformRole==='SUPPLIER'?{supplierId:user.supplierId||'__unassigned__'}:{tenantId:user.tenantId})},include:{approvals:{where:{deletedAt:null},select:{approverId:true,action:true}}}});
 if(!order)return NextResponse.json({error:'Order not found'},{status:404});
 if(!orderActions(user,order).includes(b.status))return NextResponse.json({error:'Your role cannot perform this order action'},{status:403});
 const permissionByAction:Record<string,string>={APPROVED:'order:approve',REJECTED:'order:reject',SUPPLIER_ACCEPTED:'order:confirm',CONFIRMED:'order:confirm',IN_TRANSIT:'order:update',RECEIVE:'order:update'};
 const permission=permissionByAction[b.status];
 if(!permission)return NextResponse.json({error:'Unsupported order action'},{status:400});
 if(b.status==='RECEIVE')return NextResponse.json({error:'GRN_RECEIPT_REQUIRED'},{status:409});
 try{await requirePermission({userId:user.id,tenantId:user.tenantId,platformRole:user.platformRole},permission);}catch(error){if(error instanceof PermissionDeniedError)return NextResponse.json({error:'ORDER_ACTION_PERMISSION_REQUIRED'},{status:403});throw error;}
 let approvalComplete=false;
 if(b.status==='APPROVED'){
  const snapshot = order.approvalPolicySnapshot as { requiredApproverIds?: string[] } | null;
  const requiredApproverIds = snapshot?.requiredApproverIds?.filter(Boolean) ?? [];
  if (requiredApproverIds.length > 0) {
   if (!requiredApproverIds.includes(user.id)) return NextResponse.json({error:'APPROVAL_DELEGATE_REQUIRED'},{status:403});
   const existingApproverIds = new Set(order.approvals.filter(a=>a.action==='APPROVED').map(a=>a.approverId));
   if (!existingApproverIds.has(user.id)) {
    await prisma.$transaction(async tx=>{const created=await tx.orderApproval.create({data:{orderId:order.id,approverId:user.id,action:'APPROVED',beforeState:order.status,afterState:existingApproverIds.size+1===requiredApproverIds.length?'APPROVED':'PENDING_APPROVAL'}});const auditLogId=await appendAuditEntry({entityName:'ORDER',entityId:order.id,actionType:'APPROVAL_RECORDED',tenantId:order.tenantId,actorId:user.id,actorRole:user.platformRole,changes:{approvalId:created.id,requiredApproverIds}},tx);await appendNetworkTransactionEvent(tx,{tenantId:order.tenantId,orderId:order.id,sourceEntityName:'ORDER',sourceEntityId:order.id,eventType:'APPROVAL_RECORDED',actorId:user.id,actorRole:user.platformRole,verificationMethod:'RECORDED_APPROVAL',payload:{approvalId:created.id,requiredApproverIds},auditLogId});return created;});
    existingApproverIds.add(user.id);
   }
   const remainingApproverIds=requiredApproverIds.filter(id=>!existingApproverIds.has(id));
   if (remainingApproverIds.length>0) {
    const remainingApprovers = await prisma.user.findMany({ where: { id: { in: remainingApproverIds } }, select: { name: true, email: true } });
    const remainingApproverNames = remainingApprovers.map(approver => approver.name?.trim() || approver.email);
    return NextResponse.json({updated:false,approvalRecorded:true,awaitingApproval:true,remainingApproverIds,remainingApproverNames});
   }
   approvalComplete = true;
  }
  // An approver named on the order's own approval policy is authorised by that
  // policy: the policy is the authority for its own signatures. The rule layer
  // still governs actors who are not named on the policy.
  const policyNamedApprover = requiredApproverIds.length > 0 && requiredApproverIds.includes(user.id);
  if (!policyNamedApprover) {
   const authority=await evaluateV2Authority(order.id,{role:user.role,tenantId:user.tenantId});
   if(!authority.allowed)return NextResponse.json({error:authority.reason},{status:409});
  }
 }
 // ETA gate: dispatch and delivery transitions require an ETA-accepted,
 // digitally signed invoice for this order (state-machine TRANSITION_GATES).
 // This mirrors atomicStatusUpdate so the workspace route cannot bypass it.
 // A declared non-production deployment can switch the requirement off; the
 // order is then stamped as having moved without tax clearance, and the switch
 // throws on a production deployment instead of skipping the gate.
 let etaClearanceBypassed=false;
 if(["IN_TRANSIT","PARTIALLY_DELIVERED","DELIVERED"].includes(b.status)){
  const etaClearance=await prisma.invoice.findFirst({where:{orderId:order.id,tenantId:order.tenantId,deletedAt:null,etaStatus:"ACCEPTED",etaUuid:{not:null},digitalSignature:{not:null}},select:{id:true}});
  if(!etaClearance){
   if(!etaClearanceBypassActive())return NextResponse.json({error:'ETA_CLEARANCE_REQUIRED',message:'An ETA-accepted, digitally signed invoice is required before this transition.',orderId:order.id},{status:409});
   etaClearanceBypassed=true;
  }
 }
 // The binding release (APPROVED → CONFIRMED) persists the notification/outbox
 // intent in the SAME transaction as the status change, audit entry and
 // network-ledger entry. Dispatch runs only after commit.
 let releaseIntentId: string | null = null;
 const result=await prisma.$transaction(async tx=>{
  const acceptanceData=b.status==='SUPPLIER_ACCEPTED'?{supplierAcceptedById:user.id,supplierAcceptedAt:new Date()}:{};
  const changed=await tx.order.updateMany({where:{id:order.id,status:order.status,deletedAt:null},data:{status:b.status,...(estimatedDelivery?{estimatedDelivery}:{}),...acceptanceData}});
  if(changed.count===1){if(etaClearanceBypassed)await stampEtaClearanceBypass(tx,{orderId:order.id,tenantId:order.tenantId,actorId:user.id,actorRole:user.platformRole,from:order.status,to:b.status});if(b.status==='REJECTED')await restoreStockForOrder(tx,{id:order.id,tenantId:order.tenantId,actorId:user.id,actorRole:user.platformRole});const auditLogId=await appendAuditEntry({entityName:'ORDER',entityId:order.id,actionType:'STATUS_CHANGED',tenantId:order.tenantId,actorId:user.id,actorRole:user.platformRole,changes:{from:order.status,to:b.status,...(estimatedDelivery?{estimatedDelivery:estimatedDelivery.toISOString()}:{}),...(b.status==='SUPPLIER_ACCEPTED'?{supplierAcceptedById:user.id}:{})}},tx);await appendNetworkTransactionEvent(tx,{tenantId:order.tenantId,orderId:order.id,sourceEntityName:'ORDER',sourceEntityId:order.id,eventType:'STATUS_CHANGED',actorId:user.id,actorRole:user.platformRole,verificationMethod:'AUTHORISED_WORKSPACE_WRITE',payload:{from:order.status,to:b.status,estimatedDelivery:estimatedDelivery?.toISOString()??null},auditLogId});
   // The fee is the supplier's: 1% of the merchandise subtotal, recorded on the
   // order at placement (feeBase, appliedFeeRate, feeAmount) and invoiced to the
   // supplier separately. The hotel pays nothing. No fee is charged from this
   // transition path, and no new PlatformCommission row is created here.
   if(b.status==='CONFIRMED'){const intent=await persistReleaseIntent(tx,{tenantId:order.tenantId,userId:order.requesterId,orderId:order.id,orderReference:order.id.slice(-8),releasedById:user.id,releasedByRole:user.platformRole,channel:'IN_APP'});releaseIntentId=intent.id;}}
  return changed;
 });
 if(result.count!==1)return NextResponse.json({error:'The order changed. Refresh before acting.'},{status:409});
 // Dispatch AFTER the transaction committed. A dispatch failure leaves the
 // intent pending (sentAt still null) and retryable; it never fails the release.
 if(releaseIntentId){try{await dispatchReleaseIntent(prisma,releaseIntentId);}catch{}}
 // Unified notification: durable, tenant-scoped, preference-aware. Runs AFTER
 // commit so a notification failure cannot roll back the commercial state.
 // Supplier external delivery stays suppressed until final release.
 try{
  await notifyOrderTransition({orderId:order.id,tenantId:order.tenantId,requesterId:order.requesterId,supplierId:order.supplierId,orderNumber:order.orderNumber,from:order.status,to:b.status,actorId:user.id,actorRole:user.platformRole,allowExternal:false});
 }catch(notificationError){console.error('[notifications] order transition notification failed',notificationError);}
 return NextResponse.json({updated:true,...(approvalComplete?{approvalRecorded:true,approvalComplete:true}:{})});
}
