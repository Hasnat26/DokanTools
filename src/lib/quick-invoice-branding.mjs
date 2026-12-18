export const DEFAULT_INVOICE_CREDIT_DESTINATION = "https://github.com/Hasnat26/DokanTools#readme";
export function getInvoiceCreditDestination(configured = "") {
  const candidate = String(configured || DEFAULT_INVOICE_CREDIT_DESTINATION).trim();
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" ? url.toString() : DEFAULT_INVOICE_CREDIT_DESTINATION;
  } catch {
    return DEFAULT_INVOICE_CREDIT_DESTINATION;
  }
}
