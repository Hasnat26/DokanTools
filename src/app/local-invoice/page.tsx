"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createDraftMemoPdf } from "@/lib/draft-memo-pdf.mjs";
import { calculateLocalInvoice, formatLocalBDT, invoiceContentFingerprint, validateLocalUnitPrice } from "@/lib/local-first-invoice.mjs";
import { localFirstStore, getOrCreateLocalWorkspace, saveLocalWorkspace } from "@/lib/local-first-store.mjs";
import { backupToDrive, restoreFromDrive, disconnectDrive } from "@/lib/google-drive-backup.mjs";
import { requestGoogleDriveAccessToken } from "@/lib/google-drive-oauth.mjs";
import { sharePdfFile } from "@/lib/pdf-sharing.mjs";
import { formatLocalInvoiceFailure, localInvoiceValidationMessage } from "@/lib/local-invoice-feedback.mjs";
import { removeLocalInvoiceLine } from "@/lib/local-invoice-lines.mjs";

type InvoiceLine = { name: string; quantity: string; unit: string; unitPrice: string };
type Line = InvoiceLine & { rowKey: number };
type Invoice = { id: string; workspace_id: string; status: "draft"; created_at: string; updated_at: string; revision: number; shop: { name: string; address: string; phone: string }; customer: { name: string; phone: string }; lines: InvoiceLine[]; total_minor: number; pdf_artifact: null };
type Workspace = { id: string; name: string; address?: string; phone?: string; created_at: string; updated_at: string };
type Product = { id: string; workspace_id: string; name: string; unit: string; unitPrice: string; updated_at?: string };

const emptyLine: InvoiceLine = { name: "", quantity: "1", unit: "pc", unitPrice: "" };
const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

export default function LocalInvoicePage() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; workspace_id: string; name: string; phone: string }>>([]);
  const [draftId, setDraftId] = useState("");
  const [shopName, setShopName] = useState("");
  const [shopAddress, setShopAddress] = useState("");
  const [shopPhone, setShopPhone] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const lineKeyRef = useRef(0);
  const [lines, setLines] = useState<Line[]>([{ ...emptyLine, rowKey: 0 }]);
  const [productName, setProductName] = useState("");
  const [productUnit, setProductUnit] = useState("pc");
  const [productPrice, setProductPrice] = useState("");
  const [productEditId, setProductEditId] = useState("");
  const [customerEditId, setCustomerEditId] = useState("");
  const [customerFormName, setCustomerFormName] = useState("");
  const [customerFormPhone, setCustomerFormPhone] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [driveToken, setDriveToken] = useState("");
  const [driveTokenExpiresAt, setDriveTokenExpiresAt] = useState(0);
  const [driveConnected, setDriveConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  function beginBusy() {
    busyRef.current = true;
    setBusy(true);
  }

  function finishBusy() {
    busyRef.current = false;
    setBusy(false);
  }

  const calculation = useMemo(() => calculateLocalInvoice(lines), [lines]);
  const totalLabel = calculation.valid ? formatLocalBDT(calculation.totalMinor) : "—";

  function createLine(line: InvoiceLine = emptyLine): Line {
    lineKeyRef.current += 1;
    return { ...line, rowKey: lineKeyRef.current };
  }

  const reload = useCallback(async (ws: Workspace) => {
    const [savedInvoices, savedProducts, savedCustomers] = await Promise.all([
      localFirstStore.listInvoices(ws.id),
      localFirstStore.listProducts(ws.id),
      localFirstStore.listCustomers(ws.id),
    ]);
    setInvoices(savedInvoices as Invoice[]);
    setProducts(savedProducts as Product[]);
    setCustomers(savedCustomers as typeof customers);
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const ws = await getOrCreateLocalWorkspace() as Workspace;
        if (!alive) return;
        setWorkspace(ws);
        setShopName(ws.name || "");
        setShopAddress(ws.address || "");
        setShopPhone(ws.phone || "");
        await reload(ws);
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : "LOCAL_STORAGE_UNAVAILABLE");
      }
    })();
    return () => { alive = false; };
  }, [reload]);

  function invalidatePdf() {
    setPdfFile(null);
    setStatus("");
  }

  function updateLine(rowKey: number, field: keyof InvoiceLine, value: string) {
    invalidatePdf();
    setLines(current => current.map(line => line.rowKey === rowKey ? { ...line, [field]: value } : line));
  }

  function startNew() {
    setDraftId("");
    setCustomerName("");
    setCustomerPhone("");
    setLines([createLine()]);
    invalidatePdf();
    setError("");
    setStatus("New local draft.");
  }

  async function saveShop() {
    if (busyRef.current) return;
    if (!workspace) { setStatus(""); setError("The local workspace is not ready. Refresh this page and try again."); return; }
    beginBusy(); setError(""); setStatus("Saving shop profile…");
    try {
      const next = { ...workspace, name: shopName.trim(), address: shopAddress.trim(), phone: shopPhone.trim() };
      await saveLocalWorkspace(next);
      setWorkspace(next);
      setError(""); setStatus("Shop profile saved in this browser.");
    } catch (cause) {
      setStatus(""); setError(formatLocalInvoiceFailure("shopProfile", cause));
    } finally { finishBusy(); }
  }

  async function saveDraft() {
    if (busyRef.current) return;
    if (!workspace) { setStatus(""); setError("The local workspace is not ready. Refresh this page and try again."); return; }
    if (!calculation.valid) { setStatus(""); setError("Add an item with a valid quantity and unit price before saving the draft."); return; }
    beginBusy(); setError(""); setStatus("Saving draft to this browser…");
    let savedLocally = false;
    try {
      const existing = draftId ? await localFirstStore.getInvoice(draftId) as Invoice | null : null;
      const now = new Date().toISOString();
      const updatedWorkspace = { ...workspace, name: shopName.trim(), address: shopAddress.trim(), phone: shopPhone.trim() };
      await saveLocalWorkspace(updatedWorkspace);
      setWorkspace(updatedWorkspace);
      const invoice = {
        id: draftId || crypto.randomUUID(),
        workspace_id: workspace.id,
        status: "draft" as const,
        created_at: existing?.created_at || now,
        updated_at: now,
        revision: existing?.revision || 1,
        shop: { name: shopName.trim(), address: shopAddress.trim(), phone: shopPhone.trim() },
        customer: { name: customerName.trim(), phone: customerPhone.trim() },
        lines: lines.map(({ name, quantity, unit, unitPrice }) => ({ name, quantity, unit, unitPrice })),
        total_minor: calculation.totalMinor,
        pdf_artifact: null,
      };
      await localFirstStore.saveInvoice(invoice, workspace.id);
      savedLocally = true;
      setDraftId(invoice.id);
      await reload(workspace);
      invalidatePdf();
      setError("");
      setStatus("Draft saved locally in IndexedDB. Invoice issuance is OFF.");
    } catch (cause) {
      setStatus(""); setError(savedLocally
        ? "Draft saved locally, but the saved drafts list could not refresh. Refresh this page to verify it."
        : formatLocalInvoiceFailure("draft", cause));
    } finally {
      finishBusy();
    }
  }

  function editDraft(invoice: Invoice) {
    setDraftId(invoice.id);
    setShopName(invoice.shop.name || "");
    setShopAddress(invoice.shop.address || "");
    setShopPhone(invoice.shop.phone || "");
    setCustomerName(invoice.customer.name || "");
    setCustomerPhone(invoice.customer.phone || "");
    setLines(invoice.lines.map(line => createLine(line)));
    invalidatePdf();
    setError("");
    setStatus("Draft loaded from IndexedDB. Changes will be saved locally.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteDraft(id: string) {
    if (busyRef.current) return;
    if (!workspace) { setStatus(""); setError("The local workspace is not ready. Refresh this page and try again."); return; }
    if (!window.confirm("Delete this local draft? This cannot be undone unless backed up.")) { setStatus("Draft deletion cancelled."); return; }
    beginBusy(); setError(""); setStatus("Deleting local draft…");
    let deleted = false;
    try {
      await localFirstStore.deleteInvoice(id, workspace.id);
      deleted = true;
      if (draftId === id) startNew();
      await reload(workspace);
      setError(""); setStatus("Local draft deleted.");
    } catch (cause) { setStatus(""); setError(deleted
      ? "Local draft deleted, but the saved drafts list could not refresh. Refresh this page to verify it."
      : formatLocalInvoiceFailure("draftDelete", cause)); }
    finally { finishBusy(); }
  }

  async function saveProduct() {
    if (busyRef.current) return;
    if (!workspace) { setStatus(""); setError("The local workspace is not ready. Refresh this page and try again."); return; }
    if (!productName.trim()) { setStatus(""); setError("Enter a product name."); return; }
    if (!productPrice.trim()) { setStatus(""); setError("Enter a product unit price."); return; }
    const priceCheck = validateLocalUnitPrice(productPrice);
    if (!priceCheck.valid) { setStatus(""); setError("Unit price must be greater than zero and use up to 2 decimal places."); return; }
    const isUpdate = Boolean(productEditId);
    beginBusy(); setError(""); setStatus(isUpdate ? "Updating product…" : "Creating product…");
    let savedLocally = false;
    try {
      const productRecord = { id: productEditId || crypto.randomUUID(), workspace_id: workspace.id,
        name: productName.trim(), unit: productUnit.trim() || "pc", unitPrice: productPrice.trim() };
      if (productEditId) await localFirstStore.updateProduct(productRecord, workspace.id);
      else await localFirstStore.saveProduct(productRecord, workspace.id);
      savedLocally = true;
      setProductEditId(""); setProductName(""); setProductUnit("pc"); setProductPrice("");
      await reload(workspace); setError(""); setStatus(isUpdate ? "Product updated locally." : "Product created locally.");
    } catch (cause) { setStatus(""); setError(savedLocally
      ? "Product saved locally, but the catalogue could not refresh. Refresh this page to verify it."
      : formatLocalInvoiceFailure("product", cause)); }
    finally { finishBusy(); }
  }

  function editProduct(product: Product) {
    setProductEditId(product.id); setProductName(product.name); setProductUnit(product.unit); setProductPrice(product.unitPrice);
    setError(""); setStatus("Editing Product catalogue record.");
  }

  async function deleteProduct(id: string) {
    if (busyRef.current) return;
    if (!workspace) { setStatus(""); setError("The local workspace is not ready. Refresh this page and try again."); return; }
    if (!window.confirm("Delete this Product from the local catalogue? Saved drafts will not change.")) { setStatus("Product deletion cancelled."); return; }
    beginBusy(); setError(""); setStatus("Deleting product…");
    let deleted = false;
    try {
      await localFirstStore.deleteProduct(id, workspace.id);
      deleted = true;
      if (productEditId === id) { setProductEditId(""); setProductName(""); setProductUnit("pc"); setProductPrice(""); }
      await reload(workspace); setError(""); setStatus("Product deleted from catalogue. Saved drafts are unchanged.");
    } catch (cause) { setStatus(""); setError(deleted
      ? "Product deleted, but the catalogue could not refresh. Refresh this page to verify it."
      : formatLocalInvoiceFailure("productDelete", cause)); }
    finally { finishBusy(); }
  }

  async function saveCustomer() {
    if (busyRef.current) return;
    if (!workspace) { setStatus(""); setError("The local workspace is not ready. Refresh this page and try again."); return; }
    if (!customerFormName.trim()) { setStatus(""); setError("Customer name is required."); return; }
    const phone = customerFormPhone.trim();
    const duplicates = customers.filter(c => c.id !== customerEditId &&
      ((phone && c.phone.trim() === phone) || c.name.trim().toLowerCase() === customerFormName.trim().toLowerCase()));
    if (!customerEditId && duplicates.length && !window.confirm("A Customer with the same name or phone exists. Create a separate Customer record anyway?")) { setStatus("Customer creation cancelled."); return; }
    const isUpdate = Boolean(customerEditId);
    beginBusy(); setError(""); setStatus(isUpdate ? "Updating customer…" : "Creating customer…");
    let savedLocally = false;
    try {
      const customerRecord = { id: customerEditId || crypto.randomUUID(), workspace_id: workspace.id,
        name: customerFormName.trim(), phone };
      if (customerEditId) await localFirstStore.updateCustomer(customerRecord, workspace.id);
      else await localFirstStore.saveCustomer(customerRecord, workspace.id);
      savedLocally = true;
      const savedId = customerEditId;
      setCustomerEditId(""); setCustomerFormName(""); setCustomerFormPhone("");
      await reload(workspace); setError(""); setStatus(savedId ? "Customer updated locally." : "Customer created locally.");
    } catch (cause) { setStatus(""); setError(savedLocally
      ? "Customer saved locally, but the catalogue could not refresh. Refresh this page to verify it."
      : formatLocalInvoiceFailure("customer", cause)); }
    finally { finishBusy(); }
  }

  function editCustomer(customer: {id:string;name:string;phone:string}) {
    setCustomerEditId(customer.id); setCustomerFormName(customer.name); setCustomerFormPhone(customer.phone);
    setError(""); setStatus("Editing Customer catalogue record.");
  }

  async function deleteCustomer(id: string) {
    if (busyRef.current) return;
    if (!workspace) { setStatus(""); setError("The local workspace is not ready. Refresh this page and try again."); return; }
    if (!window.confirm("Delete this Customer from the local catalogue? Saved drafts will not change.")) { setStatus("Customer deletion cancelled."); return; }
    beginBusy(); setError(""); setStatus("Deleting customer…");
    let deleted = false;
    try {
      await localFirstStore.deleteCustomer(id, workspace.id);
      deleted = true;
      if (customerEditId === id) { setCustomerEditId(""); setCustomerFormName(""); setCustomerFormPhone(""); }
      await reload(workspace); setError(""); setStatus("Customer deleted from catalogue. Saved drafts are unchanged.");
    } catch (cause) { setStatus(""); setError(deleted
      ? "Customer deleted, but the catalogue could not refresh. Refresh this page to verify it."
      : formatLocalInvoiceFailure("customerDelete", cause)); }
    finally { finishBusy(); }
  }

  function selectCustomer(id: string) {
    const customer = customers.find(c => c.id === id);
    if (!customer) return;
    setCustomerName(customer.name); setCustomerPhone(customer.phone); invalidatePdf(); setError(""); setStatus("Customer added to this draft.");
  }

  function addProductToInvoice(product: Product) {
    const line = createLine({ name: product.name, quantity: "1", unit: product.unit, unitPrice: product.unitPrice });
    invalidatePdf();
    setLines(current => [...current, line]);
    setError(""); setStatus(`${product.name} added to the draft.`);
  }

  async function generatePdf() {
    if (busyRef.current) return;
    if (!workspace) { setStatus(""); setError("The local workspace is not ready. Refresh this page and try again."); return; }
    if (!calculation.valid) { setStatus(""); setError("Add an item with a valid quantity and unit price before generating the PDF."); return; }
    beginBusy(); setError(""); setStatus("Generating A6 PDF…");
    await new Promise<void>(resolve => window.setTimeout(resolve, 0));
    const snapshot = {
      shop: { name: shopName.trim(), address: shopAddress.trim(), phone: shopPhone.trim() },
      customer: { name: customerName.trim(), phone: customerPhone.trim() },
      lines: lines.map((line, index) => ({
        name: line.name,
        quantity: line.quantity,
        unit: line.unit,
        unitPrice: formatLocalBDT(Math.round(Number(line.unitPrice) * 100)),
        lineTotal: formatLocalBDT(calculation.lineTotalsMinor[index]),
      })),
      totals: {
        subtotal: formatLocalBDT(calculation.totalMinor),
        discount: null,
        tax: null,
        taxLabel: null,
        grandTotal: formatLocalBDT(calculation.totalMinor),
        paid: null,
        due: null,
      },
      qrDataUrl: "",
      logoDataUrl: "",
    };
    try {
      const fingerprint = invoiceContentFingerprint({ ...snapshot, total_minor: calculation.totalMinor });
      const pdf = createDraftMemoPdf(snapshot);
      const blob = pdf.output("blob");
      if (blob.size < 100 || blob.type !== "application/pdf") throw new Error("LOCAL_PDF_GENERATION_FAILED");
      const file = new File([blob], "DokanTools-Draft-" + (draftId || "local") + ".pdf", { type: "application/pdf" });
      // Artifact exists only in memory and is tied to the current content fingerprint.
      if (fingerprint !== invoiceContentFingerprint({ shop: snapshot.shop, customer: snapshot.customer, lines: snapshot.lines, total_minor: calculation.totalMinor })) {
        throw new Error("PDF_STALE_CONTENT");
      }
      setPdfFile(file);
      setError(""); setStatus("A6 PDF generated in this browser. Draft only; invoice issuance is OFF.");
    } catch (cause) {
      setPdfFile(null);
      setStatus(""); setError(formatLocalInvoiceFailure("pdfGeneration", cause));
    } finally { finishBusy(); }
  }

  function downloadPdf() {
    if (busyRef.current) return;
    if (!pdfFile) { setStatus(""); setError("Generate the PDF before downloading it."); return; }
    try {
      const url = URL.createObjectURL(pdfFile);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = pdfFile.name;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setError(""); setStatus("PDF download started.");
    } catch (cause) { setStatus(""); setError(formatLocalInvoiceFailure("pdfDownload", cause)); }
  }

  async function sharePdf() {
    if (busyRef.current) return;
    if (!pdfFile) { setStatus(""); setError("Generate the PDF before sharing it."); return; }
    beginBusy(); setError(""); setStatus("Opening the device share sheet…");
    try {
    const result = await sharePdfFile(pdfFile, navigator);
      if (result.shared) { setError(""); setStatus("Device share sheet opened. Select an available app."); }
      else if (result.reason === "cancelled") { setError(""); setStatus("Sharing cancelled; local PDF remains available."); }
      else if (result.reason === "unsupported") { setStatus(""); setError("File sharing is unavailable on this browser or device. Download the PDF and attach it manually."); }
      else { setStatus(""); setError("Could not share the PDF. Download it and share it manually."); }
    } catch (cause) { setStatus(""); setError(formatLocalInvoiceFailure("pdfShare", cause)); }
    finally { finishBusy(); }
  }

  async function getDriveToken() {
    if (driveToken && Date.now() < driveTokenExpiresAt - 60000) return driveToken;
    const result = await requestGoogleDriveAccessToken(clientId);
    setDriveToken(result.accessToken);
    setDriveTokenExpiresAt(result.expiresAt);
    setDriveConnected(true);
    return result.accessToken;
  }

  async function backupDrive() {
    if (busyRef.current) return;
    if (!workspace) { setStatus(""); setError("The local workspace is not ready. Refresh this page and try again."); return; }
    beginBusy(); setError(""); setStatus("Preparing Google Drive backup…");
    try {
      const token = await getDriveToken();
      const backup = await localFirstStore.exportBackup(workspace);
      const result = await backupToDrive(token, backup);
      setError(""); setStatus(result.duplicateBackupCount > 0
        ? "Backup updated in Google Drive. " + result.duplicateBackupCount + " older duplicate backup file(s) remain; the newest copy was updated."
        : "Manual backup completed in your Google Drive appData area.");
    } catch (cause) {
      if (cause instanceof Error && /DRIVE_AUTH_EXPIRED/.test(cause.message)) {
        setDriveToken("");
        setDriveConnected(false);
      }
      setStatus(""); setError(formatLocalInvoiceFailure("backupToDrive", cause));
    } finally {
      finishBusy();
    }
  }

  async function restoreDrive() {
    if (busyRef.current) return;
    if (!workspace) { setStatus(""); setError("The local workspace is not ready. Refresh this page and try again."); return; }
    if (!window.confirm("Restore/merge the latest Google Drive backup into this browser? Existing local records with matching IDs will be updated.")) { setStatus("Google Drive restore cancelled."); return; }
    beginBusy(); setError(""); setStatus("Restoring Google Drive backup…");
    let merged = false;
    try {
      const token = await getDriveToken();
      const { backup } = await restoreFromDrive(token);
      await localFirstStore.restoreBackup(backup, workspace, "merge");
      merged = true;
      const restoredWorkspace = await getOrCreateLocalWorkspace() as Workspace;
      setWorkspace(restoredWorkspace);
      setShopName(restoredWorkspace.name || "");
      setShopAddress(restoredWorkspace.address || "");
      setShopPhone(restoredWorkspace.phone || "");
      await reload(restoredWorkspace);
      setError(""); setStatus("Latest Drive backup merged. Newer local records were preserved; local data was not deleted.");
    } catch (cause) {
      if (cause instanceof Error && /DRIVE_AUTH_EXPIRED/.test(cause.message)) {
        setDriveToken("");
        setDriveConnected(false);
      }
      setStatus(""); setError(merged
        ? "Google Drive backup was merged locally, but the workspace view could not refresh. Refresh this page to verify it."
        : formatLocalInvoiceFailure("driveRestore", cause));
    } finally {
      finishBusy();
    }
  }

  async function exportBackupFile() {
    if (busyRef.current) return;
    if (!workspace) { setStatus(""); setError("The local workspace is not ready. Refresh this page and try again."); return; }
    beginBusy(); setError(""); setStatus("Preparing local JSON backup…");
    try {
      const backup = await localFirstStore.exportBackup(workspace);
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "dokantools-local-backup.json";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setError(""); setStatus("Local JSON backup download started.");
    } catch (cause) { setStatus(""); setError(formatLocalInvoiceFailure("backupExport", cause)); }
    finally { finishBusy(); }
  }

  async function disconnectGoogleDrive() {
    if (busyRef.current) return;
    if (!driveToken) { setDriveConnected(false); setStatus("Google Drive is disconnected."); return; }
    if (!window.confirm("Revoke this Google Drive authorization? Local invoice data will remain in this browser.")) { setStatus("Google Drive disconnect cancelled."); return; }
    beginBusy(); setError(""); setStatus("Revoking Google Drive authorization…");
    try {
      await disconnectDrive(driveToken);
      setDriveToken("");
      setDriveTokenExpiresAt(0);
      setDriveConnected(false);
      setError(""); setStatus("Google Drive authorization revoked. Local data remains in IndexedDB.");
    } catch (cause) {
      setStatus(""); setError(formatLocalInvoiceFailure("driveDisconnect", cause));
    } finally { finishBusy(); }
  }

  async function importBackupFile(file?: File) {
    if (busyRef.current || !file) return;
    if (!workspace) { setStatus(""); setError("The local workspace is not ready. Refresh this page and try again."); return; }
    if (!window.confirm("Import and merge this JSON backup? Newer records will win; existing local data will not be cleared.")) { setStatus("Backup import cancelled."); return; }
    beginBusy(); setError(""); setStatus("Reading and validating backup…");
    let merged = false;
    try {
      const backup = JSON.parse(await file.text());
      await localFirstStore.restoreBackup(backup, workspace, "merge");
      merged = true;
      const restoredWorkspace = await getOrCreateLocalWorkspace() as Workspace;
      setWorkspace(restoredWorkspace);
      setShopName(restoredWorkspace.name || "");
      setShopAddress(restoredWorkspace.address || "");
      setShopPhone(restoredWorkspace.phone || "");
      await reload(restoredWorkspace);
      setError(""); setStatus("Local backup imported/merged successfully.");
    } catch (cause) {
      setStatus(""); setError(merged
        ? "Backup was merged locally, but the workspace view could not refresh. Refresh this page to verify it."
        : formatLocalInvoiceFailure("backupImport", cause));
    } finally {
      finishBusy();
    }
  }

  if (!workspace) return <main className="container-page py-8"><p>Opening local workspace…</p>{error && <p role="alert">{error}</p>}</main>;

  return <main className="container-page max-w-5xl py-8">
    <Link href="/" className="text-sm font-semibold text-brand-700">← Home</Link>
    <h1 className="mt-3 text-3xl font-extrabold">Local Invoice Workspace</h1>
    <p className="muted mt-2">Browser-only draft, calculation, IndexedDB save and A6 PDF. No Supabase, invoice API or server-side invoice processing.</p>
    <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
      <strong>Draft only — invoice issuance OFF.</strong> PO-10 total-only scope applies. Discount, VAT/Tax, Paid and Due are not available here.
    </div>
    <div className="mt-3 min-h-6" aria-live="polite" aria-atomic="true">
      {status && <p role="status" className="text-sm text-green-800">{status}</p>}
    </div>
    {error && <p role="alert" aria-live="assertive" aria-atomic="true" className="mt-2 text-sm text-red-700">{error}</p>}

    <section className="card mt-5 space-y-3">
      <h2 className="text-lg font-bold">Local shop profile</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm">Shop name<input className="field mt-1" value={shopName} onChange={e=>{setShopName(e.target.value);invalidatePdf();}} disabled={busy} /></label>
        <label className="text-sm">Address<input className="field mt-1" value={shopAddress} onChange={e=>{setShopAddress(e.target.value);invalidatePdf();}} disabled={busy} /></label>
        <label className="text-sm">Phone<input className="field mt-1" value={shopPhone} onChange={e=>{setShopPhone(e.target.value);invalidatePdf();}} disabled={busy} /></label>
      </div>
      <button className="btn-secondary" type="button" onClick={()=>void saveShop()} disabled={busy}>{busy&&status.startsWith("Saving shop profile") ? "Saving…" : "Save shop profile locally"}</button>
    </section>

    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">{draftId ? "Edit local draft" : "New local draft"}</h2><button className="btn-secondary" type="button" onClick={startNew} disabled={busy}>New draft</button></div>
        <label className="text-sm">Select saved Customer (optional)<select className="field mt-1" value="" onChange={e=>selectCustomer(e.target.value)} disabled={busy}><option value="">Choose Customer…</option>{customers.map(c=><option key={c.id} value={c.id}>{c.name}{c.phone ? " · "+c.phone : ""}</option>)}</select></label>
        <label className="text-sm">Customer name<input className="field mt-1" value={customerName} onChange={e=>{setCustomerName(e.target.value);invalidatePdf();}} disabled={busy} /></label>
        <label className="text-sm">Customer phone<input className="field mt-1" value={customerPhone} onChange={e=>{setCustomerPhone(e.target.value);invalidatePdf();}} disabled={busy} /></label>
        <div className="border-t pt-3"><h3 className="font-semibold">Product catalogue</h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-4">
            <input className="field sm:col-span-2" aria-label="Product name" placeholder="Product name" value={productName} onChange={e=>setProductName(e.target.value)} disabled={busy} />
            <input className="field" aria-label="Product unit" placeholder="Unit" value={productUnit} onChange={e=>setProductUnit(e.target.value)} disabled={busy} />
            <input className="field" aria-label="Product price" type="number" min="0.01" step="0.01" placeholder="Price (BDT)" value={productPrice} onChange={e=>setProductPrice(e.target.value)} disabled={busy} />
          </div>
          <div className="mt-2 flex flex-wrap gap-2"><button className="btn-secondary" type="button" onClick={()=>void saveProduct()} disabled={busy}>{busy&&status.startsWith("Creating product") ? "Creating…" : busy&&status.startsWith("Updating product") ? "Updating…" : productEditId ? "Update Product" : "Create Product"}</button>{productEditId&&<button className="btn-secondary" type="button" onClick={()=>{setProductEditId("");setProductName("");setProductUnit("pc");setProductPrice("");setError("");setStatus("Product edit cancelled.");}} disabled={busy}>Cancel edit</button>}</div>
          {products.length>0&&<div className="mt-2 space-y-2">{products.map(p=><div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-2"><div><strong>{p.name}</strong><p className="text-xs">Unit: {p.unit} · Price: BDT {p.unitPrice}</p></div><div className="flex gap-2"><button className="btn-secondary" type="button" onClick={()=>addProductToInvoice(p)} disabled={busy}>Add to invoice</button><button className="btn-secondary" type="button" onClick={()=>editProduct(p)} disabled={busy}>Edit</button><button className="text-red-600" type="button" onClick={()=>void deleteProduct(p.id)} disabled={busy}>Delete</button></div></div>)}</div>}
        </div>
        <div className="border-t pt-3"><h3 className="font-semibold">Customer catalogue</h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-3"><input className="field" aria-label="Customer catalogue name" placeholder="Customer name" value={customerFormName} onChange={e=>setCustomerFormName(e.target.value)} disabled={busy} /><input className="field" aria-label="Customer catalogue phone" placeholder="Phone (optional)" value={customerFormPhone} onChange={e=>setCustomerFormPhone(e.target.value)} disabled={busy} /><button className="btn-secondary" type="button" onClick={()=>void saveCustomer()} disabled={busy}>{busy&&status.startsWith("Creating customer") ? "Creating…" : busy&&status.startsWith("Updating customer") ? "Updating…" : customerEditId ? "Update Customer" : "Create Customer"}</button></div>
          {customerEditId&&<button className="text-sm underline" type="button" onClick={()=>{setCustomerEditId("");setCustomerFormName("");setCustomerFormPhone("");setError("");setStatus("Customer edit cancelled.");}} disabled={busy}>Cancel edit</button>}
          {customers.length>0&&<div className="mt-2 space-y-2">{customers.map(c=><div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-2"><div><strong>{c.name}</strong><p className="text-xs">{c.phone || "No phone"}</p></div><div className="flex gap-2"><button className="btn-secondary" type="button" onClick={()=>selectCustomer(c.id)} disabled={busy}>Use</button><button className="btn-secondary" type="button" onClick={()=>editCustomer(c)} disabled={busy}>Edit</button><button className="text-red-600" type="button" onClick={()=>void deleteCustomer(c.id)} disabled={busy}>Delete</button></div></div>)}</div>}
        </div>
        <div className="border-t pt-3"><div className="flex items-center justify-between"><h3 className="font-semibold">Invoice lines</h3><button className="btn-secondary" type="button" onClick={()=>{const line=createLine();invalidatePdf();setLines(current=>[...current,line]);setError("");setStatus("Invoice line added.");}} disabled={busy}>+ Line</button></div>
          {lines.map((line,index)=><div key={line.rowKey} data-testid="local-invoice-line" className="mt-3 rounded-lg border p-3 space-y-2">
            <div className="grid gap-2 sm:grid-cols-2"><label className="text-sm">Item<input className="field mt-1" value={line.name} onChange={e=>updateLine(line.rowKey,"name",e.target.value)} disabled={busy} /></label><label className="text-sm">Unit<input className="field mt-1" value={line.unit} onChange={e=>updateLine(line.rowKey,"unit",e.target.value)} disabled={busy} /></label></div>
            <div className="grid grid-cols-2 gap-2"><label className="text-sm">Quantity<input className="field mt-1" type="number" min="0.001" step="0.001" value={line.quantity} onChange={e=>updateLine(line.rowKey,"quantity",e.target.value)} disabled={busy} /></label><label className="text-sm">Unit price (BDT)<input className="field mt-1" type="number" min="0.01" step="0.01" value={line.unitPrice} onChange={e=>updateLine(line.rowKey,"unitPrice",e.target.value)} disabled={busy} /></label></div>
            <div className="flex items-center justify-between text-sm"><span>Line total: {calculation.valid?formatLocalBDT(calculation.lineTotalsMinor[index]):"—"}</span>{lines.length>1&&<button className="text-red-600" type="button" onClick={()=>{invalidatePdf();setLines(current=>removeLocalInvoiceLine(current,line.rowKey));setError("");setStatus("Invoice line removed.");}} disabled={busy}>Remove</button>}</div>
          </div>)}
        </div>
        <div className="rounded-xl bg-slate-50 p-4"><div className="flex justify-between font-bold text-lg"><span>Total</span><span>BDT {totalLabel}</span></div>{!calculation.valid&&<p className="mt-1 text-sm text-amber-800" role="status" aria-live="polite">{localInvoiceValidationMessage(calculation.reason)}</p>}</div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" type="button" onClick={()=>void saveDraft()} disabled={busy}>{busy&&status.startsWith("Saving draft") ? "Saving…" : "Save draft locally"}</button>
          <button className="btn-secondary" type="button" onClick={()=>void generatePdf()} disabled={busy}>{busy&&status.startsWith("Generating A6 PDF") ? "Generating…" : "Generate A6 PDF"}</button>
          <button className="btn-secondary" type="button" onClick={downloadPdf} disabled={!pdfFile||busy}>Download PDF</button>
          <button className="btn-secondary" type="button" onClick={()=>void sharePdf()} disabled={!pdfFile||busy}>{busy&&status.startsWith("Opening the device share") ? "Opening…" : "Share PDF"}</button>
        </div>
        {!pdfFile&&<p className="muted text-xs">PDF is not stored as a stale artifact. Generate again after any content change.</p>}
      </section>

      <section className="card">
        <h2 className="text-lg font-bold">Saved drafts ({invoices.length})</h2>
        <p className="muted mt-1 text-sm">Drafts are stored in this browser profile&apos;s IndexedDB. Browser data may be cleared; export/Drive backup is essential.</p>
        <div className="mt-3 space-y-2">{invoices.map(invoice=><div key={invoice.id} className="rounded-lg border p-3">
          <div className="flex flex-wrap justify-between gap-2"><div><strong>{invoice.customer.name || "Walk-in customer"}</strong><p className="muted text-xs">{invoice.lines.length} lines · {new Date(invoice.updated_at).toLocaleString()}</p><p className="font-semibold">BDT {formatLocalBDT(invoice.total_minor)}</p></div><div className="flex gap-2"><button className="btn-secondary" type="button" onClick={()=>editDraft(invoice)} disabled={busy}>Edit</button><button className="text-red-600" type="button" onClick={()=>void deleteDraft(invoice.id)} disabled={busy}>Delete</button></div></div>
        </div>)}{invoices.length===0&&<p className="muted">No local drafts yet.</p>}</div>
      </section>
    </div>

    <section className="card mt-5 space-y-3">
      <h2 className="text-lg font-bold">Backup and recovery</h2>
      <p className="muted text-sm">Google Drive backup uses the minimal appDataFolder scope. Access token stays in memory and is not saved in IndexedDB or backup files. Drive quota/rate limits apply; retry/backoff is built into the client.</p>
      {clientId
        ? <div className="flex flex-wrap gap-2"><button className="btn-primary" type="button" onClick={()=>void backupDrive()} disabled={busy}>Backup to my Google Drive</button><button className="btn-secondary" type="button" onClick={()=>void restoreDrive()} disabled={busy}>Restore latest Drive backup</button>{driveConnected&&<button className="btn-secondary" type="button" onClick={()=>void disconnectGoogleDrive()} disabled={busy}>Disconnect Drive</button>}</div>
        : <p className="text-sm text-amber-800">Google OAuth client ID is not configured. Drive integration requires NEXT_PUBLIC_GOOGLE_CLIENT_ID and an authorized web origin. Local export/import works without it.</p>}
      <div className="flex flex-wrap gap-2"><button className="btn-secondary" type="button" onClick={()=>void exportBackupFile()} disabled={busy}>{busy&&status.startsWith("Preparing local JSON backup") ? "Preparing…" : "Export local JSON backup"}</button><label className={`btn-secondary ${busy ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>Import / merge backup<input className="hidden" type="file" accept="application/json,.json" disabled={busy} onChange={e=>{void importBackupFile(e.target.files?.[0]);e.currentTarget.value="";}} /></label></div>
      <p className="muted text-xs">Drive restore merges by record ID and preserves local records. Disconnecting Drive does not delete local data. A separate browser profile is the customer isolation boundary; do not share a browser profile for confidential multi-user work.</p>
  </section>
  </main>;
}
