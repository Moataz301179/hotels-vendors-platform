export type CommercialHandoff = {
  role: string;
  action: string;
  href: string;
  control: string;
};

/**
 * The commercial path is a sequence of separate authorities.
 * A hotel list is not an order. A 48-hour supplier payment is not a hotel checkout
 * and is not a payment this platform can make.
 */
export const commercialHandoffs: CommercialHandoff[] = [
  { role: "Hotel", action: "Select quantities", href: "/marketplace", control: "The list stores a specification and a quantity. It has no price, vendor, or payment." },
  { role: "Hotel", action: "Send sealed requests", href: "/workspace/marketplace/basket", control: "Each line becomes its own request. Vendors do not see each other or the hotel’s other demand." },
  { role: "Vendor", action: "Answer an allocated request", href: "/suppliers", control: "A vendor can respond only to a request allocated to that vendor." },
  { role: "Hotel approver", action: "Approve the order", href: "/orders?view=approval", control: "A named hotel approver records approval. A department user cannot approve." },
  { role: "Assigned vendor", action: "Accept the approved order", href: "/orders", control: "Only the assigned vendor can record supplier acceptance, with who accepted and when." },
  { role: "Hotel approver", action: "Select a network funder", href: "/funding", control: "Selection is limited to funders with verified FRA evidence and HV controls. Administrators cannot select a funder." },
  { role: "Funder", action: "Accept or decline the order", href: "/funding", control: "The assigned funder records its own reference. Acceptance is the guarantee; a decline returns the order to supplier accepted." },
  { role: "Receiving clerk", action: "Record the receipt", href: "/orders?view=receiving", control: "The receipt records what arrived. It does not create a payment." },
  { role: "Vendor", action: "Request a 48-hour funder payment", href: "/funding", control: "A funder may pay the vendor after delivery, an accepted receipt, a payment guarantee, and an ETA-accepted signed invoice. The hotel’s own payment term does not change." },
  { role: "Funder", action: "Record later settlement", href: "/funding/evidence", control: "The funder controls the later advance or settlement. HotelsVendors records the report and does not move the money." },
];

export function supplierEarlyPaymentAllowed(order: { status: string; paymentGuaranteed: boolean; receiptAccepted: boolean; invoiceAccepted: boolean }): boolean {
  return order.status === "DELIVERED" && order.paymentGuaranteed && order.receiptAccepted && order.invoiceAccepted;
}
