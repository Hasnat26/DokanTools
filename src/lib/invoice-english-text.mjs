const PRINTABLE_ENGLISH = /^[\x20-\x7e\u00a0-\u00ff]*$/;

export class NonEnglishInvoiceTextError extends Error {
  constructor(field) {
    super(`ENGLISH_TEXT_REQUIRED: Enter an English version for ${field} before generating the PDF. Your saved draft has not been changed.`);
    this.name = "NonEnglishInvoiceTextError";
    this.code = "ENGLISH_TEXT_REQUIRED";
    this.field = field;
  }
}

export function isPrintableInvoiceEnglish(value) {
  return PRINTABLE_ENGLISH.test(String(value ?? "").trim());
}

export function requireInvoiceEnglish(value, field) {
  const text = String(value ?? "").trim();
  if (!isPrintableInvoiceEnglish(text)) throw new NonEnglishInvoiceTextError(field);
  return text;
}

export function validateDraftMemoEnglish(data = {}) {
  const shop = data.shop || {};
  const customer = data.customer || {};
  const optional = data.optional || {};
  if (!requireInvoiceEnglish(shop.name, "shop name")) throw new Error("SHOP_NAME_REQUIRED: Enter the shop name in English.");
  if (!requireInvoiceEnglish(shop.address, "shop address")) throw new Error("SHOP_ADDRESS_REQUIRED: Enter the written shop address in English.");
  if (!requireInvoiceEnglish(shop.phone, "shop phone number")) throw new Error("SHOP_PHONE_REQUIRED: Enter the shop mobile number using English digits.");
  requireInvoiceEnglish(shop.bin, "BIN");
  requireInvoiceEnglish(shop.footerMessage ?? shop.footer_message, "shop footer message");
  requireInvoiceEnglish(customer.name, "customer name");
  requireInvoiceEnglish(customer.phone, "customer phone number");
  requireInvoiceEnglish(data.draftReference, "draft reference");
  for (const [key, label] of [["orderType", "order / service type"], ["counterReference", "counter / POS reference"], ["referenceNumber", "reference number"], ["businessNote", "business-specific note"], ["paymentMethod", "payment method"]]) {
    requireInvoiceEnglish(optional[key], label);
  }
  for (const [key, value] of Object.entries(optional)) {
    if (![["orderType", "order / service type"], ["counterReference", "counter / POS reference"], ["referenceNumber", "reference number"], ["businessNote", "business-specific note"], ["paymentMethod", "payment method"]].some(([known]) => known === key)) {
      requireInvoiceEnglish(value, `optional ${key}`);
    }
  }
  for (const [key, value] of Object.entries(data.totals || {})) requireInvoiceEnglish(value, `invoice ${key}`);
  for (const [index, line] of (data.lines || []).entries()) {
    requireInvoiceEnglish(line.name, `item ${index + 1} name`);
    requireInvoiceEnglish(line.description, `item ${index + 1} description`);
    requireInvoiceEnglish(line.quantity, `item ${index + 1} quantity`);
    requireInvoiceEnglish(line.unit, `item ${index + 1} unit`);
    requireInvoiceEnglish(line.unitPrice, `item ${index + 1} rate`);
    requireInvoiceEnglish(line.lineTotal, `item ${index + 1} amount`);
  }
  return data;
}
