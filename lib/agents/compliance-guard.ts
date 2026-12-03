/**
 * ComplianceGuard — Autonomous ETA & Regulatory Sentinel
 * Validates Tax IDs on signup.
 *
 * This agent does not submit documents to the ETA and does not change an
 * order's status. ETA identity (etaUuid) and clearance (etaStatus ACCEPTED,
 * digitalSignature) are written only by the official submission worker and the
 * ETA notification callback, and an order may reach IN_TRANSIT or DELIVERED
 * only through the state machine's gates. An earlier version of this agent
 * minted a local uuid and moved an APPROVED order to IN_TRANSIT, which is
 * exactly the self-declared clearance those gates exist to prevent.
 */
import { prisma } from "@/lib/prisma";
import { AgentContext } from "./swarm-orchestrator";

export const ComplianceGuardAgent = {
  async execute(ctx: AgentContext) {
    const orderId = ctx.payload.orderId as string;
    if (!orderId) return { success: false, output: "Missing orderId" };

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, status: true },
    });

    if (!order) return { success: false, output: "Order not found" };

    return {
      success: false,
      output:
        "ETA_SUBMISSION_NOT_CONFIGURED: this agent cannot submit to the ETA, cannot sign a document, and cannot change an order's status. Dispatch and delivery require an ETA-accepted, digitally signed invoice produced by the official submission path and confirmed by the ETA notification callback.",
    };
  },
};
