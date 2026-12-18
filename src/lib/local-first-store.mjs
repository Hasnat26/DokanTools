import { shouldApplyBackupRecord, validateLocalBackup, validateLocalUnitPrice } from "./local-first-invoice.mjs";
import { calculateMovingWeightedAverage, calculateReceiptCostAllocation, createLocalFirstSchema, parseInventoryQuantity, calculateLocalProfit } from "./local-inventory-domain.mjs";
import { formatCurrencyInput, isLocalCurrency } from "./local-currency.mjs";
import { sanitizeWorkspaceLogo } from "./shop-logo.mjs";

const DB_NAME = "dokantools-local-first";
const DB_VERSION = 3;
const RECORD_STORES = ["invoices", "products", "customers"];
const INVENTORY_STORES = ["purchaseReceipts", "stockMovements"];
const SALE_STORES = ["completedSales", "operatingExpenses"];

export function assertLocalWorkspaceOwnership(record, workspaceId) {
  if (!workspaceId) throw new Error("WORKSPACE_ID_REQUIRED");
  if (!record) throw new Error("LOCAL_RECORD_NOT_FOUND");
  if (record.workspace_id !== workspaceId) throw new Error("WORKSPACE_MISMATCH");
  return true;
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("LOCAL_STORAGE_UNAVAILABLE"));
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = event => createLocalFirstSchema(request.result, event.oldVersion);
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => reject(request.error || new Error("LOCAL_DB_OPEN_FAILED"));
    request.onblocked = () => reject(new Error("LOCAL_DB_UPGRADE_BLOCKED"));
  });
}

function transactionDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(true);
    tx.onerror = tx.onabort = () => reject(tx.error || new Error("LOCAL_DB_TRANSACTION_FAILED"));
  });
}

export async function getOrCreateLocalWorkspace() {
  const db = await openDb();
  const tx = db.transaction("workspace", "readwrite");
  const store = tx.objectStore("workspace");
  const pointer = await new Promise((resolve, reject) => {
    const request = store.get("active");
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error("WORKSPACE_READ_FAILED"));
  });
  let workspace = null;
  if (pointer?.active_workspace_id) {
    workspace = await new Promise((resolve, reject) => {
      const request = store.get(pointer.active_workspace_id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error("WORKSPACE_READ_FAILED"));
    });
  }
  if (!workspace) {
    const id = globalThis.crypto?.randomUUID?.();
    if (!id) { db.close(); throw new Error("SECURE_RANDOM_UNAVAILABLE"); }
    workspace = { id, name: "My shop", address: "", phone: "", currency: "BDT", created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    store.put(workspace);
    store.put({ id: "active", active_workspace_id: id });
  } else if (!workspace.currency) {
    workspace = { ...workspace, currency: "BDT" };
    store.put(workspace);
  }
  if (workspace.logo_data_url && !sanitizeWorkspaceLogo(workspace).logo_data_url) {
    workspace = sanitizeWorkspaceLogo(workspace);
    store.put(workspace);
  }
  await transactionDone(tx);
  db.close();
  return workspace;
}

export async function saveLocalWorkspace(workspace) {
  if (!workspace?.id) throw new Error("WORKSPACE_ID_REQUIRED");
  const currency = workspace.currency || "BDT";
  if (!isLocalCurrency(currency)) throw new Error("UNSUPPORTED_CURRENCY");
  const db = await openDb();
  const tx = db.transaction(["workspace", ...RECORD_STORES, ...INVENTORY_STORES, ...SALE_STORES], "readwrite");
  const store = tx.objectStore("workspace");
  const done = transactionDone(tx);
  const existing = await requestValue(store.get(workspace.id));
  if (existing && (existing.currency || "BDT") !== currency) {
    const hasInvoices = (await requestValue(tx.objectStore("invoices").index("workspace_id").count(workspace.id))) > 0;
    const hasProducts = (await requestValue(tx.objectStore("products").index("workspace_id").count(workspace.id))) > 0;
    const hasReceipts = (await requestValue(tx.objectStore("purchaseReceipts").index("workspace_id").count(workspace.id))) > 0;
    const hasMovements = (await requestValue(tx.objectStore("stockMovements").index("workspace_id").count(workspace.id))) > 0;
    const hasSales = (await requestValue(tx.objectStore("completedSales").index("workspace_id").count(workspace.id))) > 0;
    const hasExpenses = (await requestValue(tx.objectStore("operatingExpenses").index("workspace_id").count(workspace.id))) > 0;
    const customers = await requestValue(tx.objectStore("customers").index("workspace_id").getAll(workspace.id));
    const hasBalances = customers.some(customer => [customer.balance, customer.balance_minor, customer.due, customer.due_minor].some(value => Number(value || 0) !== 0));
    if (hasInvoices || hasProducts || hasReceipts || hasMovements || hasSales || hasExpenses || hasBalances) {
      try { tx.abort(); } catch {}
      await done.catch(() => {});
      db.close();
      throw new Error("WORKSPACE_CURRENCY_LOCKED");
    }
  }
  store.put({ ...workspace, currency, updated_at: new Date().toISOString() });
  store.put({ id: "active", active_workspace_id: workspace.id });
  await done;
  db.close();
  return true;
}

async function getRecord(storeName, id) {
  const db = await openDb();
  const tx = db.transaction(storeName, "readonly");
  const result = await new Promise((resolve, reject) => {
    const request = tx.objectStore(storeName).get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error("LOCAL_RECORD_READ_FAILED"));
  });
  db.close();
  return result;
}

async function listRecords(storeName, workspaceId) {
  if (!workspaceId) throw new Error("WORKSPACE_ID_REQUIRED");
  const db = await openDb();
  const tx = db.transaction(storeName, "readonly");
  const rows = await new Promise((resolve, reject) => {
    const request = tx.objectStore(storeName).index("workspace_id").getAll(workspaceId);
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error || new Error("LOCAL_RECORD_LIST_FAILED"));
  });
  db.close();
  return rows.sort((a, b) => String(b.updated_at || "").localeCompare(String(a.updated_at || "")));
}

async function putRecord(storeName, record, workspaceId, invalidatePdf = false, requireExisting = false) {
  if (!record?.id || !workspaceId) throw new Error("LOCAL_RECORD_ID_REQUIRED");
  if (record.workspace_id && record.workspace_id !== workspaceId) throw new Error("WORKSPACE_MISMATCH");
  if (storeName === "products" && (!record.name?.trim() || !record.unit?.trim())) throw new Error("INVALID_PRODUCT");
  const db = await openDb();
  const tx = db.transaction([...new Set([storeName, "workspace", ...(storeName === "products" ? ["stockMovements"] : [])])], "readwrite");
  const store = tx.objectStore(storeName);
  const completion = transactionDone(tx).then(() => null, error => error);
  try {
    const old = await new Promise((resolve, reject) => {
      const request = store.get(record.id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error("LOCAL_RECORD_READ_FAILED"));
    });
    let ownershipError = null;
    if (old) {
      try { assertLocalWorkspaceOwnership(old, workspaceId); }
      catch (error) { ownershipError = error; }
    } else if (requireExisting) {
      ownershipError = new Error("LOCAL_RECORD_NOT_FOUND");
    }
    if (ownershipError) {
      const transactionError = await completion;
      if (transactionError) throw transactionError;
      throw ownershipError;
    }
    const workspace = await requestValue(tx.objectStore("workspace").get(workspaceId));
    const currency = workspace?.currency || "BDT";
    if ((record.currency || currency) !== currency) throw new Error("WORKSPACE_CURRENCY_MISMATCH");
    if (storeName === "products" && !validateLocalUnitPrice(record.unitPrice, currency).valid) throw new Error("INVALID_PRODUCT");
    if (storeName === "products" && old && old.unit !== record.unit) {
      const movements = await requestValue(tx.objectStore("stockMovements").index("product_id").getAll(record.id));
      if (movements.some(item => item.workspace_id === workspaceId)) throw new Error("PRODUCT_UNIT_HAS_STOCK_HISTORY");
    }
    const now = new Date().toISOString();
    const next = {
      ...old,
      ...record,
      currency,
      workspace_id: workspaceId,
      created_at: old?.created_at || record.created_at || now,
      updated_at: now,
      ...(storeName === "invoices" ? {
        revision: old ? Number(old.revision || 0) + 1 : Number(record.revision || 1),
        pdf_artifact: invalidatePdf ? null : record.pdf_artifact ?? old?.pdf_artifact ?? null,
      } : {}),
    };
    store.put(next);
    const transactionError = await completion;
    if (transactionError) throw transactionError;
    return next;
  } catch (error) {
    try { tx.abort(); } catch {}
    await completion;
    throw error;
  } finally {
    db.close();
  }
}
async function deleteRecord(storeName, id, workspaceId) {
  if (!id || !workspaceId) throw new Error("LOCAL_RECORD_ID_REQUIRED");
  const db = await openDb();
  const stores = storeName === "products" ? [storeName, "stockMovements"] : storeName === "invoices" ? [storeName, "completedSales"] : [storeName];
  const tx = db.transaction(stores, "readwrite");
  const store = tx.objectStore(storeName);
  let mismatch = false;
  let found = false;
  let historyConflict = false;
  let saleConflict = false;
  const request = store.get(id);
  request.onsuccess = () => {
    const current = request.result;
    if (!current) return;
    found = true;
    try { assertLocalWorkspaceOwnership(current, workspaceId); }
    catch (error) {
      mismatch = error instanceof Error && error.message === "WORKSPACE_MISMATCH";
      return;
    }
    if (storeName === "products") {
      const historyRequest = tx.objectStore("stockMovements").index("product_id").getAll(id);
      historyRequest.onsuccess = () => {
        if (historyRequest.result?.some(item => item.workspace_id === workspaceId)) {
          historyConflict = true;
          return;
        }
        store.delete(id);
      };
      historyRequest.onerror = () => tx.abort();
      return;
    }
    if (storeName === "invoices") {
      const saleRequest = tx.objectStore("completedSales").index("workspace_source_draft").get([workspaceId, id]);
      saleRequest.onsuccess = () => {
        if (saleRequest.result) { saleConflict = true; return; }
        store.delete(id);
      };
      saleRequest.onerror = () => tx.abort();
      return;
    }
    store.delete(id);
  };
  request.onerror = () => tx.abort();
  try {
    await transactionDone(tx);
    if (mismatch) throw new Error("WORKSPACE_MISMATCH");
    if (historyConflict) throw new Error("PRODUCT_HAS_STOCK_HISTORY");
    if (saleConflict) throw new Error("DRAFT_HAS_COMPLETED_SALE");
    return found;
  } finally {
    db.close();
  }
}
export const localFirstStore = {
  getInvoice: id => getRecord("invoices", id),
  listInvoices: workspaceId => listRecords("invoices", workspaceId),
  saveInvoice: (invoice, workspaceId) => putRecord("invoices", invoice, workspaceId, true),
  deleteInvoice: (id, workspaceId) => deleteRecord("invoices", id, workspaceId),
  listProducts: workspaceId => listRecords("products", workspaceId),
  saveProduct: (product, workspaceId) => putRecord("products", product, workspaceId),
  updateProduct: (product, workspaceId) => putRecord("products", product, workspaceId, false, true),
  deleteProduct: (id, workspaceId) => deleteRecord("products", id, workspaceId),
  async listInventoryProducts(workspaceId) {
    if (!workspaceId) throw new Error("WORKSPACE_ID_REQUIRED");
    const [catalogue, movements] = await Promise.all([listRecords("products", workspaceId), listRecords("stockMovements", workspaceId)]);
    return catalogue.map(product => {
      const productMovements = movements.filter(movement => movement.product_id === product.id);
      const balance = calculateMovingWeightedAverage(productMovements);
      const lastPurchase = productMovements.filter(movement => movement.event_type === "purchase_receipt").sort((a, b) => String(b.effective_at).localeCompare(String(a.effective_at)) || String(b.recorded_at).localeCompare(String(a.recorded_at)))[0];
      return { ...product, ...balance, lastPurchaseUnitCostMinor: lastPurchase?.unit_cost_minor ?? null, hasStockHistory: productMovements.length > 0 };
    });
  },
  async recordOpeningStock({ id = globalThis.crypto?.randomUUID?.(), workspaceId, productId, quantity, unitCostMinor, currency = "BDT", effectiveAt = new Date().toISOString() }) {
    const quantityMilli = parseInventoryQuantity(quantity);
    if (!id || !workspaceId || !productId || quantityMilli === null || quantityMilli <= 0 || !Number.isSafeInteger(unitCostMinor) || unitCostMinor <= 0) throw new Error("INVALID_OPENING_STOCK");
    const db = await openDb();
    let tx;
    try {
      tx = db.transaction(["products", "stockMovements", "workspace"], "readwrite");
      const done = transactionDone(tx).then(() => null, error => error);
      const product = await requestValue(tx.objectStore("products").get(productId));
      const workspace = await requestValue(tx.objectStore("workspace").get(workspaceId));
      if ((workspace?.currency || "BDT") !== currency || (product.currency || "BDT") !== currency) throw new Error("WORKSPACE_CURRENCY_MISMATCH");
      assertLocalWorkspaceOwnership(product, workspaceId);
      if (product.stock_tracking === false) throw new Error("PRODUCT_STOCK_TRACKING_DISABLED");
      if (!product.unit?.trim()) throw new Error("INVALID_PRODUCT_UNIT");
      const existing = await requestValue(tx.objectStore("stockMovements").index("product_id").getAll(productId));
      if (existing.some(item => item.workspace_id !== workspaceId)) throw new Error("WORKSPACE_MISMATCH");
      if (existing.length) throw new Error("OPENING_STOCK_ALREADY_RECORDED");
      const valueDeltaMinor = Math.round(quantityMilli * unitCostMinor / 1000);
      if (!Number.isSafeInteger(valueDeltaMinor) || valueDeltaMinor <= 0) throw new Error("INVALID_OPENING_STOCK");
      tx.objectStore("stockMovements").add({ id, workspace_id: workspaceId, product_id: productId, currency, quantityDeltaMilli: quantityMilli, valueDeltaMinor, unit: product.unit, event_type: "opening_stock", event_id: id, effective_at: effectiveAt, recorded_at: new Date().toISOString(), unit_cost_minor: unitCostMinor });
      const transactionError = await done;
      if (transactionError) throw transactionError;
      return true;
    } catch (error) { try { tx?.abort(); } catch {} throw error; }
    finally { db.close(); }
  },
  /**
   * @param {Object} options
   * @param {string} [options.id]
   * @param {string} options.workspaceId
   * @param {Array<{id: string, productId: string, quantity: string, purchaseUnitCostMinor: number, unit?: string}>} options.lines
   * @param {Array<{id: string, category: string, amountMinor: number}>} [options.directCosts]
   * @param {string} [options.receivedAt]
   * @param {string} [options.supplierReference]
   * @param {string} [options.currency]
   */
  async recordPurchaseReceipt(options) {
    const { id = globalThis.crypto?.randomUUID?.(), workspaceId, lines, receivedAt = new Date().toISOString(), supplierReference = "" } = options;
    const currency = options.currency || "BDT";
    const directCosts = options.directCosts || [];
    if (!id || !workspaceId) throw new Error("INVALID_RECEIPT");
    const allocation = calculateReceiptCostAllocation(lines, directCosts);
    const db = await openDb();
    let tx;
    try {
      tx = db.transaction(["products", "purchaseReceipts", "stockMovements", "workspace"], "readwrite");
      const done = transactionDone(tx).then(() => null, error => error);
      const productStore = tx.objectStore("products");
      const receiptStore = tx.objectStore("purchaseReceipts");
      const movementStore = tx.objectStore("stockMovements");
      const workspace = await requestValue(tx.objectStore("workspace").get(workspaceId));
      if (!isLocalCurrency(currency) || (workspace?.currency || "BDT") !== currency) throw new Error("WORKSPACE_CURRENCY_MISMATCH");
      const existingReceipt = await requestValue(receiptStore.get(id));
      if (existingReceipt) {
        assertLocalWorkspaceOwnership(existingReceipt, workspaceId);
        throw new Error("RECEIPT_ID_ALREADY_EXISTS");
      }
      const productById = new Map();
      for (const line of allocation.lines) {
        if (productById.has(line.productId)) throw new Error("DUPLICATE_RECEIPT_PRODUCT");
        const product = await requestValue(productStore.get(line.productId));
        assertLocalWorkspaceOwnership(product, workspaceId);
        if (product.stock_tracking === false) throw new Error("PRODUCT_STOCK_TRACKING_DISABLED");
        if ((product.currency || "BDT") !== currency) throw new Error("WORKSPACE_CURRENCY_MISMATCH");
        if (line.unit && line.unit !== product.unit) throw new Error("PRODUCT_UNIT_MISMATCH");
        productById.set(line.productId, product);
      }
      const receiptLines = allocation.lines.map(line => {
        const product = productById.get(line.productId);
        return { id: line.id, productId: line.productId, productName: product.name, unit: product.unit,
          quantityMilli: line.quantityMilli, purchaseUnitCostMinor: line.purchaseUnitCostMinor,
          purchaseAmountMinor: line.purchaseAmountMinor, allocatedDirectCostMinor: line.allocatedDirectCostMinor,
          landedCostMinor: line.landedCostMinor };
      });
      const receipt = { id, workspace_id: workspaceId, received_at: receivedAt, supplierReference: String(supplierReference).trim(), currency, allocationMethod: "extended_purchase_value",
        purchaseTotalMinor: allocation.purchaseTotalMinor, directCostTotalMinor: allocation.directCostTotalMinor,
        directCosts: allocation.directCosts, lines: receiptLines, product_ids: receiptLines.map(line => line.productId), created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
      receiptStore.add(receipt);
      for (const line of allocation.lines) {
        movementStore.add({ id: globalThis.crypto?.randomUUID?.(), workspace_id: workspaceId, product_id: line.productId,
          currency,
          quantityDeltaMilli: line.quantityMilli, valueDeltaMinor: line.landedCostMinor, unit: productById.get(line.productId).unit,
          event_type: "purchase_receipt", event_id: id, effective_at: receivedAt, recorded_at: new Date().toISOString(),
          receipt_line_id: line.id, unit_cost_minor: line.purchaseUnitCostMinor });
      }
      const transactionError = await done;
      if (transactionError) throw transactionError;
      return receipt;
    } catch (error) { try { tx?.abort(); } catch {} throw error; }
    finally { db.close(); }
  },
  async createProductWithOpeningStock({ product, workspaceId, quantity = "", unitCostMinor = 0, currency = "BDT" }) {
    if (!product?.id || !workspaceId || !product.name?.trim() || !product.unit?.trim() || !isLocalCurrency(currency) || !validateLocalUnitPrice(product.unitPrice, currency).valid) throw new Error("INVALID_PRODUCT");
    const hasOpening = String(quantity).trim() !== "";
    const quantityMilli = hasOpening ? parseInventoryQuantity(quantity) : 0;
    if (hasOpening && (quantityMilli === null || quantityMilli <= 0 || !Number.isSafeInteger(unitCostMinor) || unitCostMinor <= 0)) throw new Error("INVALID_OPENING_STOCK");
    const db = await openDb();
    let tx;
    try {
      tx = db.transaction(["products", "stockMovements", "workspace"], "readwrite");
      const done = transactionDone(tx).then(() => null, error => error);
      const now = new Date().toISOString();
      const workspace = await requestValue(tx.objectStore("workspace").get(workspaceId));
      if ((workspace?.currency || "BDT") !== currency) throw new Error("WORKSPACE_CURRENCY_MISMATCH");
      tx.objectStore("products").add({ ...product, currency, workspace_id: workspaceId, created_at: now, updated_at: now });
      if (hasOpening) {
        const valueDeltaMinor = Math.round(quantityMilli * unitCostMinor / 1000);
        if (!Number.isSafeInteger(valueDeltaMinor) || valueDeltaMinor <= 0) throw new Error("INVALID_OPENING_STOCK");
        tx.objectStore("stockMovements").add({ id: globalThis.crypto.randomUUID(), workspace_id: workspaceId, product_id: product.id, currency, quantityDeltaMilli: quantityMilli, valueDeltaMinor, unit: product.unit, event_type: "opening_stock", event_id: product.id, effective_at: now, recorded_at: now, unit_cost_minor: unitCostMinor });
      }
      const failed = await done;
      if (failed) throw failed;
      return true;
    } catch (error) { try { tx?.abort(); } catch {} throw error; }
    finally { db.close(); }
  },
  async recordCompletedSale({ id = globalThis.crypto?.randomUUID?.(), workspaceId, lines, sourceDraftId = "", currency = "BDT", completedAt = new Date().toISOString() }) {
    if (!id || !workspaceId || typeof sourceDraftId !== "string" || !sourceDraftId.trim() || !Array.isArray(lines) || !lines.length) throw new Error("INVALID_COMPLETED_SALE");
    const normalized = lines.map(line => {
      const quantityMilli = parseInventoryQuantity(line.quantity);
      const price = validateLocalUnitPrice(line.unitPrice, currency);
      const catalogPrice = line.catalogUnitPrice ? validateLocalUnitPrice(line.catalogUnitPrice, currency) : null;
      if (!line.productId || !String(line.name || "").trim() || !String(line.unit || "").trim() || quantityMilli === null || quantityMilli <= 0 || !price.valid || (catalogPrice && !catalogPrice.valid) ||
          (catalogPrice && catalogPrice.minor !== price.minor && !String(line.overrideReason || "").trim())) throw new Error("INVALID_COMPLETED_SALE_LINE");
      return { ...line, name: String(line.name).trim(), unit: String(line.unit).trim(), quantityMilli, unitPriceMinor: price.minor };
    });
    const requestFingerprint = JSON.stringify({ sourceDraftId, currency, lines: normalized.map(({ productId, name, unit, quantityMilli, unitPriceMinor, catalogUnitPrice, overrideReason }) => ({ productId, name, unit, quantityMilli, unitPriceMinor, catalogUnitPrice, overrideReason })) });
    const db = await openDb();
    let tx;
    try {
      tx = db.transaction(["products", "stockMovements", "completedSales", "invoices", "workspace"], "readwrite");
      const done = transactionDone(tx).then(() => null, error => error);
      const sales = tx.objectStore("completedSales");
      const workspace = await requestValue(tx.objectStore("workspace").get(workspaceId));
      if (!isLocalCurrency(currency) || (workspace?.currency || "BDT") !== currency) throw new Error("WORKSPACE_CURRENCY_MISMATCH");
      const old = await requestValue(sales.get(id));
      if (old) {
        assertLocalWorkspaceOwnership(old, workspaceId);
        if (old.request_fingerprint !== requestFingerprint) throw new Error("SALE_IDEMPOTENCY_CONFLICT");
        const failed = await done;
        if (failed) throw failed;
        return old;
      }
      if (sourceDraftId) {
        const sourceDraft = await requestValue(tx.objectStore("invoices").get(sourceDraftId));
        assertLocalWorkspaceOwnership(sourceDraft, workspaceId);
        if (sourceDraft.status !== "draft" || !Array.isArray(sourceDraft.lines) || sourceDraft.lines.length !== normalized.length ||
            (sourceDraft.currency || "BDT") !== currency || sourceDraft.lines.some((line, index) => line.productId !== normalized[index].productId || line.name !== normalized[index].name || line.unit !== normalized[index].unit || line.quantity !== String(normalized[index].quantity) || validateLocalUnitPrice(line.unitPrice, currency).minor !== normalized[index].unitPriceMinor || (line.catalogUnitPrice || "") !== (normalized[index].catalogUnitPrice || "") || (line.overrideReason || "") !== (normalized[index].overrideReason || ""))) throw new Error("SALE_DRAFT_MISMATCH");
        const priorDraftSale = await requestValue(sales.index("workspace_source_draft").get([workspaceId, sourceDraftId]));
        if (priorDraftSale) {
          if (priorDraftSale.request_fingerprint !== requestFingerprint) throw new Error("SALE_IDEMPOTENCY_CONFLICT");
          const failed = await done;
          if (failed) throw failed;
          return priorDraftSale;
        }
      }
      const byProduct = new Map();
      for (const line of normalized) {
        const product = await requestValue(tx.objectStore("products").get(line.productId));
        assertLocalWorkspaceOwnership(product, workspaceId);
        if (product.stock_tracking === false) throw new Error("PRODUCT_STOCK_TRACKING_DISABLED");
        if ((product.currency || "BDT") !== currency) throw new Error("WORKSPACE_CURRENCY_MISMATCH");
        if (product.unit !== line.unit) throw new Error("PRODUCT_UNIT_MISMATCH");
        const entry = byProduct.get(line.productId) || { product, quantityMilli: 0, lines: [] };
        entry.quantityMilli += line.quantityMilli;
        if (!Number.isSafeInteger(entry.quantityMilli)) throw new Error("INVENTORY_AMOUNT_OVERFLOW");
        entry.lines.push(line);
        byProduct.set(line.productId, entry);
      }
      const movements = tx.objectStore("stockMovements");
      const saleLines = [];
      let cogsMinor = 0;
      for (const [productId, entry] of byProduct) {
        const history = await requestValue(movements.index("product_id").getAll(productId));
        if (history.some(movement => movement.workspace_id !== workspaceId)) throw new Error("WORKSPACE_MISMATCH");
        const balance = calculateMovingWeightedAverage(history);
        if (entry.quantityMilli > balance.onHandMilli) throw new Error("INSUFFICIENT_STOCK");
        const productCostNumerator = balance.inventoryValueMinor * entry.quantityMilli;
        const roundedProductCostNumerator = productCostNumerator + Math.floor(balance.onHandMilli / 2);
        if (!Number.isSafeInteger(productCostNumerator) || !Number.isSafeInteger(roundedProductCostNumerator)) throw new Error("INVENTORY_AMOUNT_OVERFLOW");
        const productCogs = Math.floor(roundedProductCostNumerator / balance.onHandMilli);
        if (!Number.isSafeInteger(productCogs) || productCogs < 0) throw new Error("INVENTORY_AMOUNT_OVERFLOW");
        const lineShares = entry.lines.map((line, index) => {
          const numerator = productCogs * line.quantityMilli;
          if (!Number.isSafeInteger(numerator)) throw new Error("INVENTORY_AMOUNT_OVERFLOW");
          return { index, amount: Math.floor(numerator / entry.quantityMilli), remainder: numerator % entry.quantityMilli };
        });
        let residual = productCogs - lineShares.reduce((sum, share) => sum + share.amount, 0);
        for (const share of [...lineShares].sort((a, b) => b.remainder - a.remainder || a.index - b.index)) {
          if (residual <= 0) break;
          share.amount++;
          residual--;
        }
        if (residual !== 0) throw new Error("INVENTORY_ALLOCATION_FAILED");
        const lineCogs = lineShares.sort((a, b) => a.index - b.index).map(share => share.amount);
        entry.lines.forEach((line, index) => {
          const lineValueNumerator = line.quantityMilli * line.unitPriceMinor;
          if (!Number.isSafeInteger(lineValueNumerator)) throw new Error("INVENTORY_AMOUNT_OVERFLOW");
          const lineTotalMinor = Math.round(lineValueNumerator / 1000);
          if (!Number.isSafeInteger(lineTotalMinor) || lineTotalMinor <= 0) throw new Error("INVALID_COMPLETED_SALE_LINE");
          saleLines.push({ name: line.name, productId, unit: line.unit, quantityMilli: line.quantityMilli, unitPriceMinor: line.unitPriceMinor, lineTotalMinor, cogsMinor: lineCogs[index], catalogUnitPrice: line.catalogUnitPrice || formatCurrencyInput(line.unitPriceMinor, currency), overrideReason: line.overrideReason || "" });
          cogsMinor += lineCogs[index];
        });
        movements.add({ id: globalThis.crypto.randomUUID(), workspace_id: workspaceId, product_id: productId, currency, quantityDeltaMilli: -entry.quantityMilli, valueDeltaMinor: -productCogs, unit: entry.product.unit, event_type: "completed_sale", event_id: id, effective_at: completedAt, recorded_at: new Date().toISOString(), unit_cost_minor: entry.quantityMilli ? Math.round(productCogs * 1000 / entry.quantityMilli) : 0 });
      }
      const totalMinor = saleLines.reduce((sum, line) => sum + line.lineTotalMinor, 0);
      if (!Number.isSafeInteger(totalMinor) || !Number.isSafeInteger(cogsMinor)) throw new Error("INVENTORY_AMOUNT_OVERFLOW");
      const sale = { id, workspace_id: workspaceId, currency, source_draft_id: sourceDraftId, completed_at: completedAt, status: "completed", invoice_issued: false, lines: saleLines, total_minor: totalMinor, cogs_minor: cogsMinor, request_fingerprint: requestFingerprint, created_at: new Date().toISOString() };
      sales.add(sale);
      const failed = await done;
      if (failed) throw failed;
      return sale;
    } catch (error) { try { tx?.abort(); } catch {} throw error; }
    finally { db.close(); }
  },
  async recordOperatingExpense({ id = globalThis.crypto?.randomUUID?.(), workspaceId, expenseDate, category, description, amountMinor, currency = "BDT" }) {
    const parsedExpenseDate = Date.parse(`${expenseDate}T00:00:00.000Z`);
    if (!id || !workspaceId || !/^\d{4}-\d{2}-\d{2}$/.test(String(expenseDate)) || !Number.isFinite(parsedExpenseDate) || new Date(parsedExpenseDate).toISOString().slice(0, 10) !== expenseDate || !String(category || "").trim() || !String(description || "").trim() || !Number.isSafeInteger(amountMinor) || amountMinor <= 0) throw new Error("INVALID_OPERATING_EXPENSE");
    return putRecord("operatingExpenses", { id, workspace_id: workspaceId, currency, expense_date: expenseDate, category: category.trim(), description: description.trim(), amount_minor: amountMinor }, workspaceId);
  },
  listCompletedSales: workspaceId => listRecords("completedSales", workspaceId),
  listOperatingExpenses: workspaceId => listRecords("operatingExpenses", workspaceId),
  deleteOperatingExpense: (id, workspaceId) => deleteRecord("operatingExpenses", id, workspaceId),
  async listPurchaseReceipts(workspaceId) { return listRecords("purchaseReceipts", workspaceId); },
  async listStockMovements(workspaceId) { return listRecords("stockMovements", workspaceId); },
  listCustomers: workspaceId => listRecords("customers", workspaceId),
  saveCustomer: (customer, workspaceId) => putRecord("customers", customer, workspaceId),
  updateCustomer: (customer, workspaceId) => putRecord("customers", customer, workspaceId, false, true),
  deleteCustomer: (id, workspaceId) => deleteRecord("customers", id, workspaceId),
  async isCurrencyChangeLocked(workspaceId) {
    const db = await openDb();
    const tx = db.transaction([...RECORD_STORES, ...INVENTORY_STORES, ...SALE_STORES], "readonly");
    const completion = transactionDone(tx).then(() => null, error => error);
    try {
      const [invoices, products, receipts, movements, sales, expenses, customers] = await Promise.all([
        requestValue(tx.objectStore("invoices").index("workspace_id").count(workspaceId)),
        requestValue(tx.objectStore("products").index("workspace_id").count(workspaceId)),
        requestValue(tx.objectStore("purchaseReceipts").index("workspace_id").count(workspaceId)),
        requestValue(tx.objectStore("stockMovements").index("workspace_id").count(workspaceId)),
        requestValue(tx.objectStore("completedSales").index("workspace_id").count(workspaceId)),
        requestValue(tx.objectStore("operatingExpenses").index("workspace_id").count(workspaceId)),
        requestValue(tx.objectStore("customers").index("workspace_id").getAll(workspaceId)),
      ]);
      const transactionError = await completion;
      if (transactionError) throw transactionError;
      return Boolean(invoices || products || receipts || movements || sales || expenses || customers.some(customer => [customer.balance, customer.balance_minor, customer.due, customer.due_minor].some(value => Number(value || 0) !== 0)));
    } finally { db.close(); }
  },
  async exportBackup(workspace) {
    if (!workspace?.id) throw new Error("WORKSPACE_ID_REQUIRED");
    const [savedWorkspace, invoices, products, customers, purchaseReceipts, stockMovements, completedSales, operatingExpenses] = await Promise.all([
      getRecord("workspace", workspace.id),
      listRecords("invoices", workspace.id), listRecords("products", workspace.id), listRecords("customers", workspace.id),
      listRecords("purchaseReceipts", workspace.id), listRecords("stockMovements", workspace.id),
      listRecords("completedSales", workspace.id), listRecords("operatingExpenses", workspace.id),
    ]);
    const currency = workspace.currency || "BDT";
    const withCurrency = records => records.map(record => ({ ...record, currency: record.currency || currency }));
    return {
      schemaVersion: 5,
      exportedAt: new Date().toISOString(),
      workspace: { ...(savedWorkspace || workspace), currency },
      data: { invoices: withCurrency(invoices), products: withCurrency(products), customers: withCurrency(customers), purchaseReceipts: withCurrency(purchaseReceipts), stockMovements: withCurrency(stockMovements), completedSales: withCurrency(completedSales), operatingExpenses: withCurrency(operatingExpenses) },
    };
  },
  async restoreBackup(backup, activeWorkspace, mode = "merge") {
    validateLocalBackup(backup);
    const backupCurrency = backup.schemaVersion >= 4 ? backup.workspace.currency : "BDT";
    if ((activeWorkspace?.currency || "BDT") !== backupCurrency) throw new Error("BACKUP_CURRENCY_MISMATCH");

    if (typeof activeWorkspace?.id !== "string" ||
        !activeWorkspace.id.trim() ||
        activeWorkspace.id === "active" ||
        !["merge", "replace"].includes(mode)) {
      throw new Error("RESTORE_OPTIONS_INVALID");
    }

    const db = await openDb();

    try {
      const tx = db.transaction(
        [...RECORD_STORES, ...INVENTORY_STORES, ...SALE_STORES, "workspace"],
        "readwrite"
      );

      const completion = transactionDone(tx).then(
        () => null,
        error => error
      );

      let restoreError = null;

      const abortRestore = error => {
        restoreError = restoreError || error;
        try { tx.abort(); } catch {}
      };

      const requestResult = request =>
        new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(
            request.error || new Error("BACKUP_RESTORE_REQUEST_FAILED")
          );
        });

      try {
        const existingRecords = new Map();
        const protectedProductIds = new Set();
        const stockMovementStore = tx.objectStore("stockMovements");
        const workspaceMovements = await requestResult(stockMovementStore.index("workspace_id").getAll(activeWorkspace.id));
        for (const movement of workspaceMovements) protectedProductIds.add(movement.product_id);

        // Validate all incoming IDs before any mutation.
        const restoreStores = backup.schemaVersion >= 3 ? [...RECORD_STORES, ...INVENTORY_STORES, ...SALE_STORES] : backup.schemaVersion >= 2 ? [...RECORD_STORES, ...INVENTORY_STORES] : RECORD_STORES;
        for (const name of restoreStores) {
          const store = tx.objectStore(name);

          for (const record of backup.data[name]) {
            const existing = await requestResult(
              store.get(record.id)
            );

            if (existing) {
              assertLocalWorkspaceOwnership(
                existing,
                activeWorkspace.id
              );
              if (name === "products" && existing.unit !== record.unit && protectedProductIds.has(record.id)) {
                throw new Error("PRODUCT_UNIT_HAS_STOCK_HISTORY");
              }
            }

            existingRecords.set(
              JSON.stringify([name, record.id]),
              existing || null
            );
          }
        }

        const workspaceStore = tx.objectStore("workspace");

        const existingWorkspace = await requestResult(
          workspaceStore.get(activeWorkspace.id)
        );
        if (existingWorkspace && (existingWorkspace.currency || "BDT") !== backupCurrency) throw new Error("BACKUP_CURRENCY_MISMATCH");

        const existingProfileIsUnconfigured = existingWorkspace &&
          (existingWorkspace.name || "My shop") === "My shop" &&
          !String(existingWorkspace.address || "").trim() &&
          !String(existingWorkspace.phone || "").trim() &&
          !existingWorkspace.logo_data_url && !existingWorkspace.map_url;

        if (mode === "replace" ||
            existingProfileIsUnconfigured ||
            shouldApplyBackupRecord(
              existingWorkspace || null,
              backup.workspace
            )) {
          workspaceStore.put({
            ...backup.workspace,
            id: activeWorkspace.id,
            currency: backupCurrency
          });
        }

        for (const name of restoreStores) {
          const store = tx.objectStore(name);

          if (mode === "replace" && RECORD_STORES.includes(name)) {
            const keys = await requestResult(
              store.index("workspace_id")
                .getAllKeys(activeWorkspace.id)
            );

            for (const key of keys) {
              if (name === "products" && protectedProductIds.has(key)) continue;
              store.delete(key);
            }
          }

          for (const record of backup.data[name]) {
            const existing = existingRecords.get(
              JSON.stringify([name, record.id])
            );

            const immutableEvent = INVENTORY_STORES.includes(name) || name === "completedSales";
            if (mode === "replace" || !existing || (!immutableEvent && shouldApplyBackupRecord(existing, record))) {
              if (immutableEvent && existing && JSON.stringify(canonicalRecord(existing)) !== JSON.stringify(canonicalRecord(record))) throw new Error("BACKUP_IMMUTABLE_RECORD_CONFLICT");
              store.put({
                ...record,
                currency: record.currency || backupCurrency,
                workspace_id: activeWorkspace.id,
                updated_at: record.updated_at ||
                  new Date().toISOString()
              });
            }
          }
        }

        const transactionError = await completion;

        if (transactionError) throw transactionError;

        return true;

      } catch (error) {
        abortRestore(error);
        await completion;
        throw restoreError;
      }

    } finally {
      db.close();
    }
  },
  async getProfitSummary(workspaceId, range = {}) {
    const [sales, expenses] = await Promise.all([this.listCompletedSales(workspaceId), this.listOperatingExpenses(workspaceId)]);
    return calculateLocalProfit(sales, expenses, range);
  },
};

function requestValue(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error("LOCAL_RECORD_READ_FAILED"));
  });
}

function canonicalRecord(value) {
  if (Array.isArray(value)) return value.map(canonicalRecord);
  if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalRecord(value[key])]));
  return value;
}
