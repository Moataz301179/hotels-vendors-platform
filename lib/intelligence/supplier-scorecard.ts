/**
 * Private supplier scorecard.
 *
 * Deliberately NOT a public rating: the score is visible to the hotel that
 * orders from the supplier and to the supplier itself, never published as a
 * public star rating. Everything is computed from recorded facts.
 */

export type ScorecardInputs = {
  deliveredOrders: number;
  onTimeOrders: number;
  disputedOrders: number;
  invoicesIssued: number;
  etaRejectedInvoices: number;
};

export type Scorecard = {
  score: number;
  grade: "A" | "B" | "C" | "D";
  components: {
    onTimeRate: number | null;
    disputeRate: number | null;
    etaAcceptanceRate: number | null;
  };
  signals: string[];
  basis: string;
};

const WEIGHTS = { onTime: 0.5, disputes: 0.3, eta: 0.2 } as const;

export function buildSupplierScorecard(inputs: ScorecardInputs): Scorecard {
  const signals: string[] = [];
  const onTimeRate = inputs.deliveredOrders > 0 ? inputs.onTimeOrders / inputs.deliveredOrders : null;
  const disputeRate = inputs.deliveredOrders > 0 ? inputs.disputedOrders / inputs.deliveredOrders : null;
  const etaAcceptanceRate = inputs.invoicesIssued > 0 ? (inputs.invoicesIssued - inputs.etaRejectedInvoices) / inputs.invoicesIssued : null;

  let weighted = 0;
  let weightUsed = 0;
  if (onTimeRate != null) { weighted += onTimeRate * WEIGHTS.onTime; weightUsed += WEIGHTS.onTime; }
  if (disputeRate != null) { weighted += (1 - Math.min(1, disputeRate)) * WEIGHTS.disputes; weightUsed += WEIGHTS.disputes; }
  if (etaAcceptanceRate != null) { weighted += etaAcceptanceRate * WEIGHTS.eta; weightUsed += WEIGHTS.eta; }

  const score = weightUsed > 0 ? Math.round((weighted / weightUsed) * 100) : 0;
  const grade: Scorecard["grade"] = score >= 90 ? "A" : score >= 75 ? "B" : score >= 55 ? "C" : "D";

  if (inputs.deliveredOrders < 3) signals.push("Too few delivered orders to be confident — score is provisional.");
  if (onTimeRate != null && onTimeRate < 0.8) signals.push(`${inputs.deliveredOrders - inputs.onTimeOrders} of the last ${inputs.deliveredOrders} deliveries arrived late.`);
  if (disputeRate != null && disputeRate > 0.1) signals.push(`${inputs.disputedOrders} of ${inputs.deliveredOrders} delivered orders reached dispute.`);
  if (etaAcceptanceRate != null && etaAcceptanceRate < 0.9) signals.push(`${inputs.etaRejectedInvoices} issued invoices failed ETA validation.`);

  return {
    score,
    grade,
    components: { onTimeRate, disputeRate, etaAcceptanceRate },
    signals,
    basis: `Computed from ${inputs.deliveredOrders} delivered orders, ${inputs.disputedOrders} disputes and ${inputs.invoicesIssued} invoices. Private to the ordering hotel and the supplier; never published as a public rating.`,
  };
}
