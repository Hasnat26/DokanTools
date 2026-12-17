import { shouldApplyBackupRecord, validateLocalBackup, validateLocalUnitPrice } from "./local-first-invoice.mjs";
import { calculateMovingWeightedAverage, calculateReceiptCostAllocation, createLocalFirstSchema, parseInventoryQuantity } from "./local-inventory-domain.mjs";

const DB_NAME = "dokantools-local-first";
const DB_VERSION = 2;
const RECORD_STORES = ["invoices", "products", "customers"];
const INVENTORY_STORES = ["purchaseReceipts", "stockMovements"];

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
    workspace = { id, name: "My shop", address: "", phone: "", created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    store.put(workspace);
    store.put({ id: "active", active_workspace_id: id });
  }
  await transactionDone(tx);
  db.close();
  return workspace;
}

export async function saveLocalWorkspace(workspace) {
  if (!workspace?.id) throw new Error("WORKSPACE_ID_REQUIRED");
  const db = await openDb();
  const tx = db.transaction("workspace", "readwrite");
  const store = tx.objectStore("workspace");
  store.put({ ...workspace, updated_at: new Date().toISOString() });
  store.put({ id: "active", active_workspace_id: workspace.id });
  await transactionDone(tx);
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
  if (storeName === "products" && (!record.name?.trim() || !record.unit?.trim() || !validateLocalUnitPrice(record.unitPrice).valid)) throw new Error("INVALID_PRODUCT");
  const db = await openDb();
  const tx = db.transaction(storeName === "products" ? [storeName, "stockMovements"] : storeName, "readwrite");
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
    if (storeName === "products" && old && old.unit !== record.unit) {
      const movements = await requestValue(tx.objectStore("stockMovements").index("product_id").getAll(record.id));
      if (movements.some(item => item.workspace_id === workspaceId)) throw new Error("PRODUCT_UNIT_HAS_STOCK_HISTORY");
    }
    const now = new Date().toISOString();
    const next = {
      ...old,
      ...record,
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
  const tx = db.transaction(storeName === "products" ? [storeName, "stockMovements"] : storeName, "readwrite");
  const store = tx.objectStore(storeName);
  let mismatch = false;
  let found = false;
  let historyConflict = false;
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
    store.delete(id);
  };
  request.onerror = () => tx.abort();
  try {
    await transactionDone(tx);
    if (mismatch) throw new Error("WORKSPACE_MISMATCH");
    if (historyConflict) throw new Error("PRODUCT_HAS_STOCK_HISTORY");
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
  async recordOpeningStock({ id = globalThis.crypto?.randomUUID?.(), workspaceId, productId, quantity, unitCostMinor, effectiveAt = new Date().toISOString() }) {
    const quantityMilli = parseInventoryQuantity(quantity);
    if (!id || !workspaceId || !productId || quantityMilli === null || quantityMilli <= 0 || !Number.isSafeInteger(unitCostMinor) || unitCostMinor <= 0) throw new Error("INVALID_OPENING_STOCK");
    const db = await openDb();
    try {
      const tx = db.transaction(["products", "stockMovements"], "readwrite");
      const done = transactionDone(tx).then(() => null, error => error);
      const product = await requestValue(tx.objectStore("products").get(productId));
      assertLocalWorkspaceOwnership(product, workspaceId);
      if (!product.unit?.trim()) throw new Error("INVALID_PRODUCT_UNIT");
      const existing = await requestValue(tx.objectStore("stockMovements").index("product_id").getAll(productId));
      if (existing.some(item => item.workspace_id !== workspaceId)) throw new Error("WORKSPACE_MISMATCH");
      if (existing.length) throw new Error("OPENING_STOCK_ALREADY_RECORDED");
      const valueDeltaMinor = Math.round(quantityMilli * unitCostMinor / 1000);
      if (!Number.isSafeInteger(valueDeltaMinor) || valueDeltaMinor <= 0) throw new Error("INVALID_OPENING_STOCK");
      tx.objectStore("stockMovements").add({ id, workspace_id: workspaceId, product_id: productId, quantityDeltaMilli: quantityMilli, valueDeltaMinor, unit: product.unit, event_type: "opening_stock", event_id: id, effective_at: effectiveAt, recorded_at: new Date().toISOString(), unit_cost_minor: unitCostMinor });
      const transactionError = await done;
      if (transactionError) throw transactionError;
      return true;
    } catch (error) { throw error; }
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
   */
  async recordPurchaseReceipt(options) {
    const { id = globalThis.crypto?.randomUUID?.(), workspaceId, lines, receivedAt = new Date().toISOString(), supplierReference = "" } = options;
    const directCosts = options.directCosts || [];
    if (!id || !workspaceId) throw new Error("INVALID_RECEIPT");
    const allocation = calculateReceiptCostAllocation(lines, directCosts);
    const db = await openDb();
    try {
      const tx = db.transaction(["products", "purchaseReceipts", "stockMovements"], "readwrite");
      const done = transactionDone(tx).then(() => null, error => error);
      const productStore = tx.objectStore("products");
      const receiptStore = tx.objectStore("purchaseReceipts");
      const movementStore = tx.objectStore("stockMovements");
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
      const receipt = { id, workspace_id: workspaceId, received_at: receivedAt, supplierReference: String(supplierReference).trim(), currency: "BDT", allocationMethod: "extended_purchase_value",
        purchaseTotalMinor: allocation.purchaseTotalMinor, directCostTotalMinor: allocation.directCostTotalMinor,
        directCosts: allocation.directCosts, lines: receiptLines, product_ids: receiptLines.map(line => line.productId), created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
      receiptStore.add(receipt);
      for (const line of allocation.lines) {
        movementStore.add({ id: globalThis.crypto?.randomUUID?.(), workspace_id: workspaceId, product_id: line.productId,
          quantityDeltaMilli: line.quantityMilli, valueDeltaMinor: line.landedCostMinor, unit: productById.get(line.productId).unit,
          event_type: "purchase_receipt", event_id: id, effective_at: receivedAt, recorded_at: new Date().toISOString(),
          receipt_line_id: line.id, unit_cost_minor: line.purchaseUnitCostMinor });
      }
      const transactionError = await done;
      if (transactionError) throw transactionError;
      return receipt;
    } catch (error) { throw error; }
    finally { db.close(); }
  },
  async listPurchaseReceipts(workspaceId) { return listRecords("purchaseReceipts", workspaceId); },
  async listStockMovements(workspaceId) { return listRecords("stockMovements", workspaceId); },
  listCustomers: workspaceId => listRecords("customers", workspaceId),
  saveCustomer: (customer, workspaceId) => putRecord("customers", customer, workspaceId),
  updateCustomer: (customer, workspaceId) => putRecord("customers", customer, workspaceId, false, true),
  deleteCustomer: (id, workspaceId) => deleteRecord("customers", id, workspaceId),
  async exportBackup(workspace) {
    if (!workspace?.id) throw new Error("WORKSPACE_ID_REQUIRED");
    const [invoices, products, customers, purchaseReceipts, stockMovements] = await Promise.all([
      listRecords("invoices", workspace.id), listRecords("products", workspace.id), listRecords("customers", workspace.id),
      listRecords("purchaseReceipts", workspace.id), listRecords("stockMovements", workspace.id),
    ]);
    return {
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      workspace: { ...workspace },
      data: { invoices, products, customers, purchaseReceipts, stockMovements },
    };
  },
  async restoreBackup(backup, activeWorkspace, mode = "merge") {
    validateLocalBackup(backup);

    if (typeof activeWorkspace?.id !== "string" ||
        !activeWorkspace.id.trim() ||
        activeWorkspace.id === "active" ||
        !["merge", "replace"].includes(mode)) {
      throw new Error("RESTORE_OPTIONS_INVALID");
    }

    const db = await openDb();

    try {
      const tx = db.transaction(
        [...RECORD_STORES, ...INVENTORY_STORES, "workspace"],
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
        const restoreStores = backup.schemaVersion >= 2 ? [...RECORD_STORES, ...INVENTORY_STORES] : RECORD_STORES;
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

        if (mode === "replace" ||
            shouldApplyBackupRecord(
              existingWorkspace || null,
              backup.workspace
            )) {
          workspaceStore.put({
            ...backup.workspace,
            id: activeWorkspace.id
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

            const immutableEvent = INVENTORY_STORES.includes(name);
            if (mode === "replace" || !existing || (!immutableEvent && shouldApplyBackupRecord(existing, record))) {
              if (immutableEvent && existing && JSON.stringify(canonicalRecord(existing)) !== JSON.stringify(canonicalRecord(record))) throw new Error("BACKUP_IMMUTABLE_RECORD_CONFLICT");
              store.put({
                ...record,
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
