/**
 * Funder referral handoff (dormant integration shim).
 *
 * This module used to generate a live "checkout" URL and call the funder API
 * with a credential. That is a funder-execution / money-movement path and is
 * prohibited in this phase. It now resolves only a neutral, referral-only
 * destination through the single server-side boundary. No amount, no order or
 * hotel identity, no line item and no credential is carried in the URL, and no
 * request is made to any funder API.
 */

import { referralHandoffUrl } from "@/lib/funding/funder-handoff";

export interface OlivCheckoutParams {
  orderId: string;
  amount: number;
  currency: string;
  supplierId?: string;
  hotelId: string;
  hotelName?: string;
  returnUrl?: string;
  items?: Array<{ name: string; quantity: number; price: number }>;
}

export interface OlivCheckoutResult {
  /** Neutral funder referral destination — not a payment or payout endpoint. */
  referralUrl: string;
  reference: string;
  moneyMoved: false;
}

/**
 * Produce a referral-only handoff for a financing-backed order. The payload is
 * accepted for interface compatibility but is deliberately never serialized
 * into the destination and never sent to an external API.
 */
export async function generateOlivCheckoutUrl(
  params: OlivCheckoutParams
): Promise<OlivCheckoutResult> {
  const referralUrl = referralHandoffUrl({
    route: "PURCHASE_FINANCING",
    referenceId: params.orderId,
  });
  return {
    referralUrl,
    reference: new URL(referralUrl).searchParams.get("ref") ?? "funder-referral",
    moneyMoved: false,
  };
}
