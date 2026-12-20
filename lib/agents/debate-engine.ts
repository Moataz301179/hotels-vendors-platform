/**
 * Debate Engine — Agents find the BEST outcome to be done.
 * Each agent presents EVIDENCE + % math. A challenge round follows.
 * Compliance can BLOCK. Output: 2 BEST options to human.
 * Human Approves / Changes / Skips. Agents NEVER auto-approve.
 *
 * Extends the existing orchestrator + role-assistants; does not replace them.
 * Reuses dual-price-engine for buffer math, factoring-gate for compliance.
 */

import { resolveDualPrice, type DualPriceBufferSettingsInput } from "@/lib/fintech/dual-price-engine";

export const LIABILITY_DISCLAIMER =
  "Hotels Vendors operates strictly as a technical data orchestrator. Zero liability for counterparty collection defaults.";

export type AgentName = "Demand" | "Procurement" | "Inventory" | "Cashflow" | "Compliance";

export interface AgentPosition {
  agent: AgentName;
  role: string;
  evidence: string;
  percent: number;
  percentLabel: string;
  suggestion: string;
  blocked: boolean;
}

export interface DebateOption {
  id: string;
  label: string;
  creditPrice: number;
  cashPrice: number;
  bufferBps: number;
  hvFeeEgp: number;
  rationale: string;
  percent: string;
  recommended: boolean;
}

export interface DebateResult {
  topic: string;
  positions: AgentPosition[];
  options: DebateOption[];
  blocked: boolean;
  blockReason: string | null;
  disclaimer: string;
}

export interface DebateInput {
  topic: string;
  department: string;
  occupancy: number;
  stockDays: number;
  creditPrice: number;
  cashPrice: number | null;
  supplierConfirmedConversion: boolean;
  etaFresh: boolean;
  etaAccepted: boolean;
  alreadyFactorized: boolean;
  bufferSettings?: DualPriceBufferSettingsInput;
}

/**
 * Run a 5-agent debate and return 2 best options. No auto-approve.
 */
export function runDebate(input: DebateInput): DebateResult {
  const bufferSettings = input.bufferSettings ?? { conversionBufferBps: 1_200, minFactorBufferBps: 800 };
  const price = resolveDualPrice({
    supplierCreditPrice: input.creditPrice,
    supplierCashPrice: input.cashPrice,
    supplierConfirmedConversion: input.supplierConfirmedConversion,
    bufferSettings,
  });
  const bufferBps = price.resolvedBufferBps ?? bufferSettings.conversionBufferBps;

  const positions: AgentPosition[] = [];

  // 1. Demand Agent (Hotel)
  const demandUrgency = input.stockDays <= 3 ? 95 : input.stockDays <= 6 ? 80 : 55;
  positions.push({
    agent: "Demand",
    role: "Hotel",
    evidence: `Stock ${input.stockDays} days · Occupancy ${input.occupancy}%`,
    percent: demandUrgency,
    percentLabel: "urgency",
    suggestion: input.stockDays <= 6 ? "Order now — stock below 6 days" : "Order can wait",
    blocked: false,
  });

  // 2. Procurement Agent (Hotel/Supplier)
  positions.push({
    agent: "Procurement",
    role: "Hotel/Supplier",
    evidence: `Buffer ${bufferBps} bps (${(bufferBps / 100).toFixed(1)}%) vs ${bufferSettings.minFactorBufferBps} bps minimum`,
    percent: bufferBps,
    percentLabel: "buffer",
    suggestion: bufferBps >= bufferSettings.minFactorBufferBps ? "Buffer viable for factoring" : "Buffer below the configured minimum — factoring not profitable",
    blocked: bufferBps < bufferSettings.minFactorBufferBps,
  });

  // 3. Inventory Agent (Hotel/Supplier)
  const coldRequired = input.department === "F&B";
  positions.push({
    agent: "Inventory",
    role: "Hotel/Supplier",
    evidence: coldRequired ? "Cold item — Reefer 2–4 °C required" : "Ambient item — standard route",
    percent: coldRequired ? 100 : 50,
    percentLabel: "cold-chain",
    suggestion: coldRequired ? "Route via reefer, temp log at pickup + arrival" : "Standard dry route",
    blocked: false,
  });

  // 4. Cashflow Agent (Hotel/Funder)
  const effectiveCashPrice = price.cashPrice ?? price.convertedCashPrice ?? input.cashPrice ?? 0;
  const hvFee = Math.round(effectiveCashPrice * 0.02);
  positions.push({
    agent: "Cashflow",
    role: "Hotel/Funder",
    evidence: `Credit ${input.creditPrice} in 90 @ 0% · Extend 180 = ${(input.creditPrice * 1.075).toFixed(2)} · Cash ${price.cashPrice ?? price.convertedCashPrice ?? input.cashPrice} in 48h`,
    percent: 2,
    percentLabel: "HV fee",
    suggestion: `HV fee ${hvFee} EGP (2%) on this factored order`,
    blocked: false,
  });

  // 5. Compliance Agent — can BLOCK
  const complianceBlock = !input.etaAccepted || !input.etaFresh || input.alreadyFactorized || bufferBps < bufferSettings.minFactorBufferBps;
  const complianceReasons: string[] = [];
  if (!input.etaAccepted) complianceReasons.push("ETA not ACCEPTED");
  if (!input.etaFresh) complianceReasons.push("ETA UUID stale");
  if (input.alreadyFactorized) complianceReasons.push("ETA UUID already factored (1 UUID = 1 factoring)");
  if (bufferBps < bufferSettings.minFactorBufferBps) complianceReasons.push(`Buffer ${bufferBps} bps < ${bufferSettings.minFactorBufferBps} bps`);
  positions.push({
    agent: "Compliance",
    role: "Platform",
    evidence: complianceBlock ? complianceReasons.join(" · ") : "ETA fresh + ACCEPTED · not double-factored · buffer ≥ 8%",
    percent: complianceBlock ? 0 : 100,
    percentLabel: "compliance",
    suggestion: complianceBlock ? `BLOCK: ${complianceReasons.join(", ")}` : "All compliance gates pass",
    blocked: complianceBlock,
  });

  // 2 best options (both human-reviewable; never auto-approve)
  const cashPrice = price.cashPrice ?? price.convertedCashPrice ?? input.cashPrice ?? 0;
  const options: DebateOption[] = [
    {
      id: "option-credit-90",
      label: "Credit · 90 days @ 0%",
      creditPrice: input.creditPrice,
      cashPrice,
      bufferBps,
      hvFeeEgp: hvFee,
      rationale: "Pay in 90 days at the full credit price. No funder fee shown to hotel. Supplier is paid in 90 days.",
      percent: "100% (+0%)",
      recommended: !complianceBlock,
    },
    {
      id: "option-factored-48h",
      label: "Factored · supplier 48h",
      creditPrice: input.creditPrice,
      cashPrice,
      bufferBps,
      hvFeeEgp: hvFee,
      rationale: `Supplier receives ${cashPrice} in 48h via licensed funder (${(bufferBps / 100).toFixed(1)}% buffer). Hotel still pays ${input.creditPrice} in 90 @ 0%.`,
      percent: `${(bufferBps / 100).toFixed(1)}% buffer`,
      recommended: !complianceBlock,
    },
  ];

  return {
    topic: input.topic,
    positions,
    options,
    blocked: complianceBlock,
    blockReason: complianceBlock ? complianceReasons.join(" · ") : null,
    disclaimer: LIABILITY_DISCLAIMER,
  };
}