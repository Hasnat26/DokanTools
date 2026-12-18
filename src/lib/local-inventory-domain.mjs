const QUANTITY_SCALE = 1000;
const compareText = (a, b) => a < b ? -1 : a > b ? 1 : 0;

export function parseInventoryQuantity(value) {
  const text = String(value ?? "").trim();
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,3})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  const result = Number(whole) * QUANTITY_SCALE + Number((fraction + "000").slice(0, 3));
  return Number.isSafeInteger(result) ? result : null;
}

export function formatInventoryQuantity(milli) {
  if (!Number.isSafeInteger(milli) || milli < 0) return "—";
  return (milli / QUANTITY_SCALE).toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}

function roundHalfUp(numerator, denominator) {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) || denominator <= 0) throw new Error("INVENTORY_AMOUNT_OVERFLOW");
  return Math.floor((numerator + Math.floor(denominator / 2)) / denominator);
}

export function calculateReceiptCostAllocation(lines, directCosts) {
  if (!Array.isArray(lines) || lines.length === 0 || !Array.isArray(directCosts)) throw new Error("INVALID_RECEIPT");
  const normalizedLines = lines.map(line => {
    const quantityMilli = parseInventoryQuantity(line.quantity);
    const unitCostMinor = Number(line.purchaseUnitCostMinor);
    if (typeof line.id !== "string" || !line.id.trim() || typeof line.productId !== "string" || !line.productId.trim() || quantityMilli === null || quantityMilli <= 0 || !Number.isSafeInteger(unitCostMinor) || unitCostMinor <= 0) throw new Error("INVALID_RECEIPT_LINE");
    const purchaseAmountMinor = roundHalfUp(quantityMilli * unitCostMinor, QUANTITY_SCALE);
    if (purchaseAmountMinor <= 0) throw new Error("INVALID_RECEIPT_LINE");
    return { ...line, quantityMilli, purchaseUnitCostMinor: unitCostMinor, purchaseAmountMinor, allocatedDirectCostMinor: 0 };
  });
  const purchaseTotal = normalizedLines.reduce((sum, line) => sum + line.purchaseAmountMinor, 0);
  if (!Number.isSafeInteger(purchaseTotal) || purchaseTotal <= 0) throw new Error("INVALID_RECEIPT_VALUE");
  const costs = directCosts.map(cost => {
    const amountMinor = Number(cost.amountMinor);
    if (typeof cost.id !== "string" || !cost.id.trim() || typeof cost.category !== "string" || !cost.category.trim() || !Number.isSafeInteger(amountMinor) || amountMinor <= 0) throw new Error("INVALID_DIRECT_COST");
    const shares = normalizedLines.map(line => {
      const numerator = amountMinor * line.purchaseAmountMinor;
      if (!Number.isSafeInteger(numerator)) throw new Error("INVENTORY_AMOUNT_OVERFLOW");
      const floor = Math.floor(numerator / purchaseTotal);
      return { line, floor, remainder: numerator % purchaseTotal };
    });
    let remaining = amountMinor - shares.reduce((sum, share) => sum + share.floor, 0);
    const order = [...shares].sort((a, b) => b.remainder - a.remainder || compareText(a.line.productId, b.line.productId) || compareText(a.line.id, b.line.id));
    for (const share of order) {
      if (remaining <= 0) break;
      share.floor += 1;
      remaining -= 1;
    }
    if (remaining !== 0) throw new Error("INVENTORY_ALLOCATION_FAILED");
    for (const share of shares) share.line.allocatedDirectCostMinor += share.floor;
    return { ...cost, category: cost.category.trim(), amountMinor, allocationBasis: "extended_purchase_value" };
  });
  const directCostTotalMinor = costs.reduce((sum, cost) => sum + cost.amountMinor, 0);
  if (!Number.isSafeInteger(directCostTotalMinor)) throw new Error("INVENTORY_AMOUNT_OVERFLOW");
  return {
    purchaseTotalMinor: purchaseTotal,
    directCostTotalMinor,
    lines: normalizedLines.map(line => ({ ...line, landedCostMinor: line.purchaseAmountMinor + line.allocatedDirectCostMinor })),
    directCosts: costs,
  };
}

export function calculateMovingWeightedAverage(movements) {
  let onHandMilli = 0;
  let inventoryValueMinor = 0;
  for (const movement of movements) {
    if (!Number.isSafeInteger(movement.quantityDeltaMilli) || !Number.isSafeInteger(movement.valueDeltaMinor)) throw new Error("INVALID_STOCK_MOVEMENT");
    onHandMilli += movement.quantityDeltaMilli;
    inventoryValueMinor += movement.valueDeltaMinor;
    if (!Number.isSafeInteger(onHandMilli) || !Number.isSafeInteger(inventoryValueMinor)) throw new Error("INVENTORY_BALANCE_INVALID");
  }
  if (onHandMilli < 0 || inventoryValueMinor < 0 || (onHandMilli === 0 && inventoryValueMinor !== 0)) throw new Error("INVENTORY_BALANCE_INVALID");
  return { onHandMilli, inventoryValueMinor, averageUnitCostMinor: onHandMilli ? roundHalfUp(inventoryValueMinor * QUANTITY_SCALE, onHandMilli) : 0 };
}

export function suggestSellingPrice({ landedUnitCostMinor, markupBasisPoints = 3000, roundUpIncrementMinor = 500 }) {
  if (!Number.isSafeInteger(landedUnitCostMinor) || landedUnitCostMinor <= 0 || !Number.isSafeInteger(markupBasisPoints) || markupBasisPoints < 0 || !Number.isSafeInteger(roundUpIncrementMinor) || roundUpIncrementMinor <= 0) throw new Error("INVALID_PRICE_SETTINGS");
  const numerator = landedUnitCostMinor * (10000 + markupBasisPoints);
  if (!Number.isSafeInteger(numerator)) throw new Error("INVENTORY_AMOUNT_OVERFLOW");
  const rawMinor = Math.ceil(numerator / 10000);
  const suggestion = Math.ceil(rawMinor / roundUpIncrementMinor) * roundUpIncrementMinor;
  if (!Number.isSafeInteger(suggestion)) throw new Error("INVENTORY_AMOUNT_OVERFLOW");
  return suggestion;
}

export function calculateLocalProfit(sales, expenses, { from = "", to = "" } = {}) {
  const inRange = date => (!from || date >= from) && (!to || date <= to);
  const selectedSales = (sales || []).filter(sale => inRange(String(sale.completed_at || "").slice(0, 10)));
  const selectedExpenses = (expenses || []).filter(expense => inRange(String(expense.expense_date || "").slice(0, 10)));
  const revenueMinor = selectedSales.reduce((sum, sale) => sum + sale.total_minor, 0);
  const cogsMinor = selectedSales.reduce((sum, sale) => sum + sale.cogs_minor, 0);
  const operatingExpensesMinor = selectedExpenses.reduce((sum, expense) => sum + expense.amount_minor, 0);
  if (![revenueMinor, cogsMinor, operatingExpensesMinor].every(Number.isSafeInteger)) throw new Error("PROFIT_AMOUNT_OVERFLOW");
  return { revenueMinor, cogsMinor, grossProfitMinor: revenueMinor - cogsMinor, operatingExpensesMinor, netProfitMinor: revenueMinor - cogsMinor - operatingExpensesMinor };
}

export function createLocalFirstSchema(db, oldVersion) {
  if (oldVersion < 1) {
    if (!db.objectStoreNames.contains("workspace")) db.createObjectStore("workspace", { keyPath: "id" });
    for (const name of ["invoices", "products", "customers"]) {
      if (!db.objectStoreNames.contains(name)) {
        const store = db.createObjectStore(name, { keyPath: "id" });
        store.createIndex("workspace_id", "workspace_id", { unique: false });
        store.createIndex("workspace_updated", ["workspace_id", "updated_at"], { unique: false });
      }
    }
  }
  if (oldVersion < 2) {
    for (const [name, indexes] of [["purchaseReceipts", ["workspace_id", "product_ids"]], ["stockMovements", ["workspace_id", "product_id", "event_id"]]]) {
      if (!db.objectStoreNames.contains(name)) {
        const store = db.createObjectStore(name, { keyPath: "id" });
        for (const index of indexes) store.createIndex(index, index, { unique: false });
      }
    }
  }
  if (oldVersion < 3) {
    for (const name of ["completedSales", "operatingExpenses"]) {
      if (!db.objectStoreNames.contains(name)) {
        const store = db.createObjectStore(name, { keyPath: "id" });
        store.createIndex("workspace_id", "workspace_id", { unique: false });
        store.createIndex("workspace_date", ["workspace_id", name === "completedSales" ? "completed_at" : "expense_date"], { unique: false });
        if (name === "completedSales") store.createIndex("workspace_source_draft", ["workspace_id", "source_draft_id"], { unique: true });
      }
    }
  }
}
