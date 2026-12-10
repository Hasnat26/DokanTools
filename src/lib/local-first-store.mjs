import { shouldApplyBackupRecord, validateLocalBackup, validateLocalUnitPrice } from "./local-first-invoice.mjs";
import { migrateWorkspace, workspaceFromBackup } from "./workspace-settings.mjs";

const DB_NAME = "dokantools-local-first";
// v3: no store changes. The workspace record gains `logo_data_url` and `paper_size` (see workspace-settings.mjs); existing
// records are migrated lazily and additively when opened, so nothing is rewritten or lost during the upgrade itself.
const DB_VERSION = 3;
const RECORD_STORES = ["invoices", "products", "customers"];

// A menu item seeded from the preset catalogue may have no price yet (needs_price); every other product needs one.
function validProductRecord(record) {
  if (!record.name?.trim() || !record.unit?.trim()) return false;
  if (record.needs_price === true && String(record.unitPrice ?? "").trim() === "") return true;
  return validateLocalUnitPrice(record.unitPrice).valid;
}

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
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("workspace")) db.createObjectStore("workspace", { keyPath: "id" });
      // v2: per-workspace counters/flags (invoice sequence, one-time menu seeding). Kept out of the workspace record
      // so a stale in-memory workspace object can never overwrite them.
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "id" });
      for (const name of RECORD_STORES) {
        if (!db.objectStoreNames.contains(name)) {
          const store = db.createObjectStore(name, { keyPath: "id" });
          store.createIndex("workspace_id", "workspace_id", { unique: false });
          store.createIndex("workspace_updated", ["workspace_id", "updated_at"], { unique: false });
        }
      }
    };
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
    workspace = migrateWorkspace({ id, name: "My shop", address: "", phone: "", created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
    store.put(workspace);
    store.put({ id: "active", active_workspace_id: id });
  } else {
    const migrated = migrateWorkspace(workspace);
    if (migrated !== workspace) { workspace = migrated; store.put(workspace); }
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
  store.put({ ...migrateWorkspace(workspace), updated_at: new Date().toISOString() });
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
  if (storeName === "products" && !validProductRecord(record)) throw new Error("INVALID_PRODUCT");
  const db = await openDb();
  const tx = db.transaction(storeName, "readwrite");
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
  const tx = db.transaction(storeName, "readwrite");
  const store = tx.objectStore(storeName);
  let mismatch = false;
  let found = false;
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
    store.delete(id);
  };
  request.onerror = () => tx.abort();
  try {
    await transactionDone(tx);
    if (mismatch) throw new Error("WORKSPACE_MISMATCH");
    return found;
  } finally {
    db.close();
  }
}
const reqP = request => new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error || new Error("LOCAL_DB_REQUEST_FAILED")); });
export const invoiceSequenceOf = number => { const m = /^[A-Z]*-?(\d+)$/.exec(String(number ?? "")); return m ? Number(m[1]) : 0; };

/**
 * Assigns the next sequential invoice number (INV-000001, ...) to a saved draft, exactly once.
 * One readwrite transaction covers the counter and the invoice: IndexedDB serialises overlapping readwrite
 * transactions, so a double-tap or two tabs cannot hand out the same number twice, and a retry/reload returns the
 * number already stored on the draft instead of consuming a new one.
 */
async function assignInvoiceNumber(invoiceId, workspaceId) {
  if (!invoiceId || !workspaceId) throw new Error("LOCAL_RECORD_ID_REQUIRED");
  const db = await openDb();
  const tx = db.transaction(["invoices", "meta"], "readwrite");
  const completion = transactionDone(tx).then(() => null, error => error);
  try {
    const invoices = tx.objectStore("invoices"), meta = tx.objectStore("meta");
    const invoice = await reqP(invoices.get(invoiceId));
    assertLocalWorkspaceOwnership(invoice, workspaceId);
    if (invoice.invoice_number) { await completion; return { number: invoice.invoice_number, created: false }; }
    const key = `${workspaceId}:invoice_seq`;
    const counter = await reqP(meta.get(key));
    const seq = Number(counter?.value || 0) + 1;
    if (!Number.isSafeInteger(seq)) throw new Error("INVOICE_SEQUENCE_OVERFLOW");
    const number = `INV-${String(seq).padStart(6, "0")}`;
    meta.put({ id: key, value: seq });
    invoices.put({ ...invoice, invoice_number: number, invoice_number_assigned_at: new Date().toISOString() });
    const error = await completion; if (error) throw error;
    return { number, created: true };
  } catch (error) {
    try { tx.abort(); } catch {}
    await completion;
    throw error;
  } finally { db.close(); }
}

/** Seeds the menu once per workspace (flag + records in one transaction). Returns true only for the call that seeded. */
async function seedMenuOnce(workspaceId, records) {
  if (!workspaceId) throw new Error("WORKSPACE_ID_REQUIRED");
  const db = await openDb();
  const tx = db.transaction(["meta", "products"], "readwrite");
  const completion = transactionDone(tx).then(() => null, error => error);
  try {
    const meta = tx.objectStore("meta"), key = `${workspaceId}:menu_seeded`;
    if (await reqP(meta.get(key))) { await completion; return false; }
    meta.put({ id: key, value: true, at: new Date().toISOString() });
    const now = new Date().toISOString();
    for (const r of records) {
      if (r.workspace_id !== workspaceId || !validProductRecord(r)) throw new Error("INVALID_PRODUCT");
      tx.objectStore("products").put({ ...r, created_at: now, updated_at: now });
    }
    const error = await completion; if (error) throw error;
    return true;
  } catch (error) {
    try { tx.abort(); } catch {}
    await completion;
    throw error;
  } finally { db.close(); }
}

async function putProducts(records, workspaceId) {
  const db = await openDb();
  const tx = db.transaction("products", "readwrite");
  const completion = transactionDone(tx).then(() => null, error => error);
  try {
    const now = new Date().toISOString();
    for (const r of records) {
      if (r.workspace_id !== workspaceId || !validProductRecord(r)) throw new Error("INVALID_PRODUCT");
      tx.objectStore("products").put({ ...r, updated_at: now, created_at: r.created_at || now });
    }
    const error = await completion; if (error) throw error;
    return true;
  } catch (error) {
    try { tx.abort(); } catch {}
    await completion;
    throw error;
  } finally { db.close(); }
}

export const localFirstStore = {
  assignInvoiceNumber,
  seedMenuOnce,
  putProducts,
  async getInvoiceCounter(workspaceId) { const db = await openDb(); const row = await reqP(db.transaction("meta").objectStore("meta").get(`${workspaceId}:invoice_seq`)); db.close(); return Number(row?.value || 0); },
  getInvoice: id => getRecord("invoices", id),
  listInvoices: workspaceId => listRecords("invoices", workspaceId),
  saveInvoice: (invoice, workspaceId) => putRecord("invoices", invoice, workspaceId, true),
  deleteInvoice: (id, workspaceId) => deleteRecord("invoices", id, workspaceId),
  listProducts: workspaceId => listRecords("products", workspaceId),
  saveProduct: (product, workspaceId) => putRecord("products", product, workspaceId),
  updateProduct: (product, workspaceId) => putRecord("products", product, workspaceId, false, true),
  deleteProduct: (id, workspaceId) => deleteRecord("products", id, workspaceId),
  listCustomers: workspaceId => listRecords("customers", workspaceId),
  saveCustomer: (customer, workspaceId) => putRecord("customers", customer, workspaceId),
  updateCustomer: (customer, workspaceId) => putRecord("customers", customer, workspaceId, false, true),
  deleteCustomer: (id, workspaceId) => deleteRecord("customers", id, workspaceId),
  async exportBackup(workspace) {
    if (!workspace?.id) throw new Error("WORKSPACE_ID_REQUIRED");
    const [invoices, products, customers] = await Promise.all([
      listRecords("invoices", workspace.id), listRecords("products", workspace.id), listRecords("customers", workspace.id),
    ]);
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      workspace: { ...migrateWorkspace(workspace) }, // includes the logo (logo_data_url) and paper size
      data: { invoices, products, customers },
    };
  },
  async restoreBackup(backup, activeWorkspace, mode = "merge") {
    validateLocalBackup(backup);
    if (!activeWorkspace?.id || !["merge", "replace"].includes(mode)) throw new Error("RESTORE_OPTIONS_INVALID");
    const db = await openDb();
    const tx = db.transaction([...RECORD_STORES, "workspace", "meta"], "readwrite");
    const putImportedWorkspace = () => {
      const workspaceStore = tx.objectStore("workspace");
      if (mode === "replace") {
        workspaceStore.put(workspaceFromBackup(backup.workspace, null, activeWorkspace.id, mode));
      } else {
        const request = workspaceStore.get(activeWorkspace.id);
        request.onsuccess = () => {
          if (shouldApplyBackupRecord(request.result || null, backup.workspace)) {
            workspaceStore.put(workspaceFromBackup(backup.workspace, request.result || null, activeWorkspace.id, mode));
          }
        };
      }
    };
    const putImportedRecords = () => {
      for (const name of RECORD_STORES) {
        for (const record of backup.data[name]) {
          tx.objectStore(name).put({
            ...record,
            workspace_id: activeWorkspace.id,
            updated_at: record.updated_at || new Date().toISOString(),
          });
        }
      }
    };
    if (mode === "merge") {
      putImportedWorkspace();
      for (const name of RECORD_STORES) {
        const store = tx.objectStore(name);
        for (const record of backup.data[name]) {
          const request = store.get(record.id);
          request.onsuccess = () => {
            if (shouldApplyBackupRecord(request.result || null, record)) {
              store.put({ ...record, workspace_id: activeWorkspace.id, updated_at: record.updated_at || new Date().toISOString() });
            }
          };
          request.onerror = () => tx.abort();
        }
      }
    } else {
      let remaining = RECORD_STORES.length;
      for (const name of RECORD_STORES) {
        const request = tx.objectStore(name).index("workspace_id").openCursor(activeWorkspace.id);
        request.onsuccess = () => {
          const cursor = request.result;
          if (cursor) {
            cursor.delete();
            cursor.continue();
          } else {
            remaining -= 1;
            if (remaining === 0) {
              putImportedWorkspace();
              putImportedRecords();
            }
          }
        };
        request.onerror = () => tx.abort();
      }
    }
    // Never let a restored backup lower the counter: raise it to the highest restored invoice number.
    const restoredMax = Math.max(0, ...backup.data.invoices.map(i => invoiceSequenceOf(i.invoice_number)));
    if (restoredMax > 0) {
      const meta = tx.objectStore("meta"), key = `${activeWorkspace.id}:invoice_seq`;
      const request = meta.get(key);
      request.onsuccess = () => { if (Number(request.result?.value || 0) < restoredMax) meta.put({ id: key, value: restoredMax }); };
      request.onerror = () => tx.abort();
    }
    await transactionDone(tx);
    db.close();
    return true;
  },
};
