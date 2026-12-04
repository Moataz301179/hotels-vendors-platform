/**
 * Role Assistants — four lightweight role-specific next-action guides layered
 * over the PO Journey Orchestrator.
 *
 * Each assistant answers one question for its role: "What must I do next on this
 * purchase order?" It never makes commercial decisions and never reads another
 * pillar's data — it reads the correlated journey and returns signals.
 *
 * Backends reused from lib/agents/agents.ts:
 *   procurement-navigator → integration-lead + business-strategist
 *   fulfillment-coach     → fintech-architect + integration-lead
 *   logistics-pilot       → integration-lead + security-expert
 *   capital-advisor       → fintech-architect + security-expert
 */

import { poJourneyOrchestrator, type RoleSignal, type Pillar } from "./po-journey-orchestrator";

export const LIABILITY_DISCLAIMER =
  "HOTELSVENDORS records procurement workflow evidence. External parties retain their own decision, contracting and settlement obligations.";

export interface RoleAssistantResult {
  role: string;
  correlationId: string;
  currentPillar: Pillar | null;
  currentPhase: string | null;
  signals: RoleSignal[];
  disclaimer: string;
}

async function build(role: string, correlationId: string): Promise<RoleAssistantResult> {
  const journey = await poJourneyOrchestrator.getJourney(correlationId);
  const signals = await poJourneyOrchestrator.getRoleNextActions(correlationId, role);
  return {
    role,
    correlationId,
    currentPillar: journey.currentPillar ?? null,
    currentPhase: journey.currentPhase ?? null,
    signals,
    disclaimer: LIABILITY_DISCLAIMER,
  };
}

/** Hotel Buyer: requisition → RFQ → quote acceptance → receiving checklist. */
export const procurementNavigator = {
  id: "procurement-navigator",
  backendAgents: ["integration-lead", "business-strategist"],
  async getSignals(correlationId: string) {
    return build("HOTEL", correlationId);
  },
};

/** Supplier: quote → confirm → invoice → ETA → factoring referral. */
export const fulfillmentCoach = {
  id: "fulfillment-coach",
  backendAgents: ["fintech-architect", "integration-lead"],
  async getSignals(correlationId: string) {
    return build("SUPPLIER", correlationId);
  },
};

/** Carrier: assignment → shipment → evidence → proof of delivery. */
export const logisticsPilot = {
  id: "logistics-pilot",
  backendAgents: ["integration-lead", "security-expert"],
  async getSignals(correlationId: string) {
    return build("SHIPPING", correlationId);
  },
};

/** Funder: referral → underwrite → disburse → settle. */
export const capitalAdvisor = {
  id: "capital-advisor",
  backendAgents: ["fintech-architect", "security-expert"],
  async getSignals(correlationId: string) {
    return build("FACTORING", correlationId);
  },
};

export const ROLE_ASSISTANTS = {
  HOTEL: procurementNavigator,
  SUPPLIER: fulfillmentCoach,
  SHIPPING: logisticsPilot,
  FACTORING: capitalAdvisor,
} as const;

export type RoleAssistantRole = keyof typeof ROLE_ASSISTANTS;
