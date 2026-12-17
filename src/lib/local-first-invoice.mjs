const toMinor = value => {
  const text = String(value ?? "").trim();
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  const minor = Number(whole) * 100 + Number((fraction + "00").slice(0, 2));
  return Number.isSafeInteger(minor) ? minor : null;
};

export function validateLocalUnitPrice(value) {
  const minor = toMinor(value);
  if (minor === null) return { valid: false, reason: "INVALID_PRICE", minor: null };
  if (minor <= 0) return { valid: false, reason: "PRICE_MUST_BE_POSITIVE", minor };
  return { valid: true, reason: null, minor };
}

export function calculateLocalInvoice(lines) {
  if (!Array.isArray(lines) || lines.length === 0) {
    return { valid: false, reason: "EMPTY_INVOICE", lineTotalsMinor: [], totalMinor: 0 };
  }
  const lineTotalsMinor = [];
  let totalMinor = 0;
  for (const line of lines) {
    const name = String(line?.name ?? "").trim();
    const quantityText = String(line?.quantity ?? "").trim();
    if (!name) return { valid: false, reason: "ITEM_NAME_REQUIRED", lineTotalsMinor: [], totalMinor: 0 };
    if (!/^(?:0|[1-9]\d*)(?:\.\d{1,3})?$/.test(quantityText)) {
      return { valid: false, reason: "INVALID_QUANTITY", lineTotalsMinor: [], totalMinor: 0 };
    }
    const quantity = Number(quantityText);
    const price = validateLocalUnitPrice(line?.unitPrice);
    const priceMinor = price.minor;
    if (!Number.isFinite(quantity) || quantity <= 0 || !price.valid) {
      return { valid: false, reason: "INVALID_LINE", lineTotalsMinor: [], totalMinor: 0 };
    }
    const lineMinor = Math.round(quantity * priceMinor);
    if (!Number.isSafeInteger(lineMinor) || lineMinor <= 0) {
      return { valid: false, reason: "INVALID_LINE_AMOUNT", lineTotalsMinor: [], totalMinor: 0 };
    }
    totalMinor += lineMinor;
    if (!Number.isSafeInteger(totalMinor)) {
      return { valid: false, reason: "TOTAL_OVERFLOW", lineTotalsMinor: [], totalMinor: 0 };
    }
    lineTotalsMinor.push(lineMinor);
  }
  return { valid: true, reason: null, lineTotalsMinor, totalMinor };
}

export function formatLocalBDT(minor) {
  if (!Number.isSafeInteger(minor) || minor < 0) return "—";
  return new Intl.NumberFormat("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(minor / 100);
}

export function createLocalInvoiceDraft({ workspaceId, shop, customer, lines, id = globalThis.crypto?.randomUUID?.() }) {
  if (!workspaceId || !id) throw new Error("WORKSPACE_AND_INVOICE_ID_REQUIRED");
  const calculation = calculateLocalInvoice(lines);
  if (!calculation.valid) throw new Error(calculation.reason);
  const now = new Date().toISOString();
  return {
    id,
    workspace_id: workspaceId,
    schema_version: 1,
    status: "draft",
    created_at: now,
    updated_at: now,
    revision: 1,
    shop: {
      name: String(shop?.name ?? "").trim(),
      address: String(shop?.address ?? "").trim(),
      phone: String(shop?.phone ?? "").trim(),
    },
    customer: {
      name: String(customer?.name ?? "").trim(),
      phone: String(customer?.phone ?? "").trim(),
    },
    lines: lines.map(line => ({
      name: String(line.name).trim(),
      quantity: String(line.quantity),
      unit: String(line.unit ?? "").trim(),
      unitPrice: String(line.unitPrice),
    })),
    total_minor: calculation.totalMinor,
    pdf_artifact: null,
  };
}

export function shouldApplyBackupRecord(localRecord, incomingRecord) {
  if (!localRecord) return true;
  const localTime = Date.parse(localRecord.updated_at || localRecord.created_at || "");
  const incomingTime = Date.parse(incomingRecord.updated_at || incomingRecord.created_at || "");
  if (!Number.isFinite(localTime)) return Number.isFinite(incomingTime);
  if (!Number.isFinite(incomingTime)) return false;
  // Local record wins ties; a backup only replaces a record when it is newer.
  return incomingTime > localTime;
}

export function validateLocalBackup(backup) {
  const nonEmpty = value =>
    typeof value === "string" && value.trim().length > 0;

  const object = value =>
    value !== null && typeof value === "object" &&
    !Array.isArray(value);

  if (!object(backup) || backup.schemaVersion !== 1 ||
      !object(backup.workspace) ||
      !nonEmpty(backup.workspace.id) ||
      backup.workspace.id === "active" ||
      !object(backup.data) ||
      !Array.isArray(backup.data.invoices) ||
      !Array.isArray(backup.data.products) ||
      !Array.isArray(backup.data.customers)) {
    throw new Error("INVALID_BACKUP_FORMAT");
  }

  for (const storeName of ["invoices", "products", "customers"]) {
    const ids = new Set();

    for (const record of backup.data[storeName]) {
      if (!object(record) || !nonEmpty(record.id) ||
          record.workspace_id !== backup.workspace.id ||
          ids.has(record.id)) {
        throw new Error("INVALID_BACKUP_RECORD");
      }

      ids.add(record.id);

      if (storeName === "products") {
        if (!nonEmpty(record.name) ||
            !nonEmpty(record.unit) ||
            !validateLocalUnitPrice(record.unitPrice).valid) {
          throw new Error("INVALID_BACKUP_PRODUCT");
        }
      }

      if (storeName === "customers") {
        if (!nonEmpty(record.name) ||
            typeof record.phone !== "string") {
          throw new Error("INVALID_BACKUP_CUSTOMER");
        }
      }

      if (storeName === "invoices") {
        if (record.status !== "draft" ||
            !object(record.shop) ||
            !object(record.customer) ||
            typeof record.shop.name !== "string" ||
            typeof record.shop.address !== "string" ||
            typeof record.shop.phone !== "string" ||
            typeof record.customer.name !== "string" ||
            typeof record.customer.phone !== "string" ||
            !Array.isArray(record.lines) ||
            !record.lines.every(line =>
              object(line) &&
              nonEmpty(line.name) &&
              typeof line.quantity === "string" &&
              typeof line.unit === "string" &&
              typeof line.unitPrice === "string") ||
            !Number.isSafeInteger(record.total_minor)) {
          throw new Error("INVALID_BACKUP_INVOICE");
        }

        const calculation = calculateLocalInvoice(record.lines);

        if (!calculation.valid ||
            calculation.totalMinor !== record.total_minor ||
            record.pdf_artifact != null) {
          throw new Error("INVALID_BACKUP_INVOICE");
        }
      }
    }
  }

  return true;
}

export function invoiceContentFingerprint(invoice) {
  return JSON.stringify({
    shop: invoice.shop,
    customer: invoice.customer,
    lines: invoice.lines,
    total_minor: invoice.total_minor,
  });
}
