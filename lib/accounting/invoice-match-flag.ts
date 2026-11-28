export function isInvoiceMatchShadowEnabled() {
  return process.env.HV_INVOICE_MATCH_SHADOW === "true";
}
