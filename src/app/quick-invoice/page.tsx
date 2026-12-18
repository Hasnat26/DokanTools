"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import QRCode from "qrcode";
import { createDraftMemoPdf } from "@/lib/draft-memo-pdf.mjs";
import { calculateLocalInvoice, calculateQuickInvoiceTotals, createLocalInvoiceDraft, validateLocalUnitPrice } from "@/lib/local-first-invoice.mjs";
import { localFirstStore, getOrCreateLocalWorkspace, saveLocalWorkspace } from "@/lib/local-first-store.mjs";
import { validateGoogleMapsUrl, validateQuickInvoiceProfile } from "@/lib/shop-branding.mjs";
import { normalizeLogoInBrowser } from "@/lib/shop-logo-canvas";
import { currencyFractionDigits, formatLocalCurrency, LOCAL_CURRENCIES, parseCurrencyMinor } from "@/lib/local-currency.mjs";
import { sharePdfFile } from "@/lib/pdf-sharing.mjs";
import { DEFAULT_INVOICE_CREDIT_DESTINATION, getInvoiceCreditDestination } from "@/lib/quick-invoice-branding.mjs";

type Workspace = { id: string; name: string; address?: string; phone?: string; bin?: string; footer_message?: string; currency?: string; logo_data_url?: string; map_url?: string; created_at: string; updated_at: string };
type Product = { id: string; workspace_id: string; name: string; unit: string; unitPrice: string; stock_tracking?: boolean; updated_at?: string };
type InvoiceLine = { rowKey: number; catalogId: string; linkToStock: boolean; name: string; unit: string; quantity: string; unitPrice: string };
type OptionalFields = { orderType: string; counterReference: string; referenceNumber: string; businessNote: string; discount: string; serviceCharge: string; vatRate: string; vatInclusive: boolean; paymentMethod: string; paid: string; discountMinor?: number; serviceChargeMinor?: number; paidMinor?: number | null };
type SavedDraft = { id: string; currency?: string; optional?: OptionalFields; shop: { name: string; bin?: string; footer_message?: string }; customer: { name: string; phone: string }; lines: Array<{ name: string; quantity: string; unit: string; unitPrice: string; productId?: string; catalogUnitPrice?: string; overrideReason?: string }>; total_minor: number; updated_at: string };
const EMPTY_OPTIONAL: OptionalFields = { orderType: "", counterReference: "", referenceNumber: "", businessNote: "", discount: "", serviceCharge: "", vatRate: "", vatInclusive: false, paymentMethod: "", paid: "" };

const NEW_LINE = { catalogId: "", linkToStock: false, name: "", unit: "Piece", quantity: "1", unitPrice: "" };
const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

export default function QuickInvoicePage() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [currency, setCurrency] = useState("BDT");
  const [currencyLocked, setCurrencyLocked] = useState(false);
  const [shopName, setShopName] = useState("");
  const [shopAddress, setShopAddress] = useState("");
  const [shopPhone, setShopPhone] = useState("");
  const [shopBin, setShopBin] = useState("");
  const [shopFooterMessage, setShopFooterMessage] = useState("");
  const [logoDataUrl, setLogoDataUrl] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [mapQr, setMapQr] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [drafts, setDrafts] = useState<SavedDraft[]>([]);
  const [draftSearch, setDraftSearch] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [optional, setOptional] = useState<OptionalFields>(EMPTY_OPTIONAL);
  const [lines, setLines] = useState<InvoiceLine[]>([{ ...NEW_LINE, rowKey: 1 }]);
  const [nextLineKey, setNextLineKey] = useState(2);
  const [draftId, setDraftId] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [catalogName, setCatalogName] = useState("");
  const [catalogUnit, setCatalogUnit] = useState("Piece");
  const [catalogPrice, setCatalogPrice] = useState("");
  const [catalogTracksStock, setCatalogTracksStock] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [profileError, setProfileError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const fractionDigits = currencyFractionDigits(currency) || 2;
  const shopProfileValid = validateQuickInvoiceProfile({ name: shopName, address: shopAddress, phone: shopPhone }).valid;
  const moneyStep = fractionDigits === 0 ? "1" : `0.${"0".repeat(Math.max(0, fractionDigits - 1))}1`;
  const formatMoney = (minor: number) => formatLocalCurrency(minor, currency);
  const calculation = useMemo(() => calculateLocalInvoice(lines.map(({ name, quantity, unitPrice }) => ({ name, quantity, unitPrice })), currency), [lines, currency]);
  const optionalTotals: { valid: boolean; reason?: string; subtotalMinor: number; discountMinor: number; serviceChargeMinor: number; vatMinor: number; grandTotalMinor: number; paidMinor: number | null; dueMinor: number | null; vatRate: string; vatInclusive: boolean } = useMemo(() => {
    if (!calculation.valid) return { valid: false, reason: "INVALID_LINES", subtotalMinor: 0, discountMinor: 0, serviceChargeMinor: 0, vatMinor: 0, grandTotalMinor: 0, paidMinor: null, dueMinor: null, vatRate: optional.vatRate, vatInclusive: optional.vatInclusive };
    const discountMinor = optional.discount.trim() ? parseCurrencyMinor(optional.discount, currency) : 0;
    const serviceChargeMinor = optional.serviceCharge.trim() ? parseCurrencyMinor(optional.serviceCharge, currency) : 0;
    const paidMinor = optional.paid.trim() ? parseCurrencyMinor(optional.paid, currency) : null;
    if (discountMinor === null || serviceChargeMinor === null || (optional.paid.trim() && paidMinor === null)) return { valid: false, reason: "INVALID_AMOUNT", subtotalMinor: calculation.totalMinor, discountMinor: 0, serviceChargeMinor: 0, vatMinor: 0, grandTotalMinor: 0, paidMinor: null, dueMinor: null, vatRate: optional.vatRate, vatInclusive: optional.vatInclusive };
    return calculateQuickInvoiceTotals({ subtotalMinor: calculation.totalMinor, discountMinor, serviceChargeMinor, vatRate: optional.vatRate, vatInclusive: optional.vatInclusive, paidMinor });
  }, [calculation, currency, optional]);
  const visibleDrafts = useMemo(() => {
    const query = draftSearch.trim().toLocaleLowerCase();
    if (!query) return drafts;
    return drafts.filter(draft => [draft.id, draft.shop?.name, draft.customer?.name, draft.customer?.phone, ...draft.lines.map(line => line.name)]
      .some(value => String(value || "").toLocaleLowerCase().includes(query)));
  }, [drafts, draftSearch]);
  const quickAddProducts = useMemo(() => {
    const query = catalogSearch.trim().toLocaleLowerCase();
    return products.filter(product => !query || `${product.name} ${product.unit}`.toLocaleLowerCase().includes(query)).slice(0, 8);
  }, [products, catalogSearch]);

  const reload = useCallback(async (ws: Workspace) => {
    const [items, saved] = await Promise.all([localFirstStore.listProducts(ws.id), localFirstStore.listInvoices(ws.id)]);
    setProducts(items as Product[]);
    setDrafts(saved as SavedDraft[]);
    setCurrencyLocked(await localFirstStore.isCurrencyChangeLocked(ws.id));
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const ws = await getOrCreateLocalWorkspace() as Workspace;
        if (!active) return;
        setWorkspace(ws);
        setCurrency(ws.currency || "BDT");
        setShopName(ws.name || "");
        setShopAddress(ws.address || "");
        setShopPhone(ws.phone || "");
        setShopBin(ws.bin || "");
        setShopFooterMessage(ws.footer_message || "");
        setLogoDataUrl(ws.logo_data_url || "");
        setMapUrl(ws.map_url || "");
        if (!ws.logo_data_url) {
          const response = await fetch("/invoice-assets/DokanTools-Icon.png");
          const logoBlob = await response.blob();
          const reader = new FileReader();
          reader.onload = () => { if (active) setLogoDataUrl(String(reader.result || "")); };
          reader.readAsDataURL(logoBlob);
        }
        await reload(ws);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "The local shop profile could not be opened.");
      }
    })();
    return () => { active = false; };
  }, [reload]);

  useEffect(() => {
    let active = true;
    const validUrl = validateGoogleMapsUrl(mapUrl);
    if (!validUrl) { setMapQr(""); return; }
    void QRCode.toDataURL(validUrl, { width: 260, margin: 2, errorCorrectionLevel: "M" })
      .then(value => { if (active) setMapQr(value); })
      .catch(() => { if (active) setMapQr(""); });
    return () => { active = false; };
  }, [mapUrl]);

  function clearPdf() { setPdfFile(null); }
  function reportLogoError(reason: string) {
    const messages: Record<string, string> = {
      UNSUPPORTED_TYPE: "Choose a PNG, JPEG, or WebP logo.", INPUT_TOO_LARGE: "Choose a logo image smaller than 12 MB.",
      DECODE_FAILED: "That image could not be opened. Choose another file.", TOO_SMALL: "The logo must be at least 32 by 32 pixels.",
      TOO_LARGE_AFTER_SCALING: "The logo could not be reduced below 64 KB. Choose a simpler image.",
      INVALID_STORED_LOGO: "That image is not a valid supported logo.", CANVAS_UNAVAILABLE: "This browser cannot process the logo image.",
    };
    setProfileError(messages[reason] || "The logo could not be added.");
  }

  async function uploadLogo(file?: File) {
    if (!file) return;
    setProfileError("");
    const normalized = await normalizeLogoInBrowser(file);
    if (!normalized.ok) { reportLogoError(normalized.reason); return; }
    setLogoDataUrl(normalized.dataUrl);
    clearPdf();
    setStatus("Logo ready. Save the shop profile to keep it in this browser.");
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current || !workspace) return;
    if (!validateQuickInvoiceProfile({ name: shopName, address: shopAddress, phone: shopPhone }).valid) { setProfileError("Enter the shop name, written address, and mobile number."); return; }
    const validMap = validateGoogleMapsUrl(mapUrl);
    if (mapUrl.trim() && !validMap) { setProfileError("Enter a valid HTTPS Google Maps location link, or leave it blank."); return; }
    if (currencyLocked && currency !== (workspace.currency || "BDT")) { setProfileError("Currency is locked because this workspace already has financial records."); return; }
    busyRef.current = true; setBusy(true); setProfileError(""); setError(""); setStatus("Saving shop profile…");
    try {
      const next = { ...workspace, name: shopName.trim(), address: shopAddress.trim(), phone: shopPhone.trim(), bin: shopBin.trim(), footer_message: shopFooterMessage.trim(), logo_data_url: logoDataUrl || "", map_url: validMap || "", currency };
      await saveLocalWorkspace(next);
      const saved = { ...next, updated_at: new Date().toISOString() };
      setWorkspace(saved);
      setMapUrl(validMap || "");
      await reload(saved);
      setStatus("Shop profile saved in this browser.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The shop profile could not be saved."); setStatus(""); }
    finally { busyRef.current = false; setBusy(false); }
  }

  function updateLine(rowKey: number, patch: Partial<InvoiceLine>) {
    setLines(current => current.map(line => line.rowKey === rowKey ? { ...line, ...patch } : line));
    clearPdf();
  }

  function selectCatalogItem(rowKey: number, productId: string) {
    const product = products.find(item => item.id === productId);
    updateLine(rowKey, product ? {
      catalogId: product.id, linkToStock: false, name: product.name, unit: product.unit,
      unitPrice: product.unitPrice,
    } : { ...NEW_LINE });
  }

  async function saveCatalogItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current || !workspace) return;
    const price = validateLocalUnitPrice(catalogPrice, currency);
    if (!catalogName.trim() || !catalogUnit.trim() || !price.valid) { setError("Enter an item name, unit, and positive selling price."); return; }
    busyRef.current = true; setBusy(true); setError(""); setStatus("Saving catalogue item…");
    try {
      await localFirstStore.saveProduct({ id: crypto.randomUUID(), workspace_id: workspace.id, name: catalogName.trim(), unit: catalogUnit.trim(), unitPrice: catalogPrice.trim(), currency, stock_tracking: catalogTracksStock }, workspace.id);
      setCatalogName(""); setCatalogPrice(""); setCatalogUnit("Piece"); setCatalogTracksStock(false);
      await reload(workspace);
      setError(""); setStatus(catalogTracksStock ? "Catalogue item saved. Stock tracking is enabled; record opening stock separately." : "Catalogue item saved without stock tracking. No stock movement was created.");
    } catch (cause) { setStatus(""); setError(cause instanceof Error ? cause.message : "The catalogue item could not be saved."); }
    finally { busyRef.current = false; setBusy(false); }
  }

  function draftLines() {
    return lines.map(line => {
      const product = products.find(item => item.id === line.catalogId);
      const price = validateLocalUnitPrice(line.unitPrice, currency);
      const catalogPrice = product?.unitPrice || "";
      const changed = Boolean(product && price.valid && validateLocalUnitPrice(catalogPrice, currency).minor !== price.minor);
      return {
        name: line.name, quantity: line.quantity, unit: line.unit, unitPrice: line.unitPrice,
        ...(line.linkToStock && product?.stock_tracking !== false ? {
          productId: product?.id,
          catalogUnitPrice: catalogPrice,
          ...(changed ? { overrideReason: "Price adjusted for this quick invoice draft" } : {}),
        } : {}),
      };
    });
  }

  function makeDraft(id = draftId) {
    if (!workspace) throw new Error("WORKSPACE_ID_REQUIRED");
    if (!shopProfileValid) throw new Error("Enter the shop name, written address, and mobile number in Shop profile before creating an invoice.");
    const invoice = createLocalInvoiceDraft({
      workspaceId: workspace.id, id: id || crypto.randomUUID(), currency,
      shop: { name: shopName.trim(), address: shopAddress.trim(), phone: shopPhone.trim(), bin: shopBin.trim(), footerMessage: shopFooterMessage.trim(), logoDataUrl, mapUrl: validateGoogleMapsUrl(mapUrl) || "" },
      customer: { name: customerName, phone: customerPhone }, lines: draftLines(), optional: { ...optional, discountMinor: optional.discount.trim() ? parseCurrencyMinor(optional.discount, currency) : 0, serviceChargeMinor: optional.serviceCharge.trim() ? parseCurrencyMinor(optional.serviceCharge, currency) : 0, paidMinor: optional.paid.trim() ? parseCurrencyMinor(optional.paid, currency) : null },
    });
    return invoice;
  }

  function draftDisplayTotal(draft: SavedDraft) {
    const saved = draft.optional || EMPTY_OPTIONAL;
    const totals = calculateQuickInvoiceTotals({
      subtotalMinor: draft.total_minor,
      discountMinor: saved.discountMinor ?? (saved.discount ? parseCurrencyMinor(saved.discount, draft.currency || currency) ?? 0 : 0),
      serviceChargeMinor: saved.serviceChargeMinor ?? (saved.serviceCharge ? parseCurrencyMinor(saved.serviceCharge, draft.currency || currency) ?? 0 : 0),
      vatRate: saved.vatRate || "", vatInclusive: Boolean(saved.vatInclusive), paidMinor: saved.paidMinor ?? null,
    });
    return totals.valid ? totals.grandTotalMinor : draft.total_minor;
  }

  async function saveDraft() {
    if (busyRef.current || !calculation.valid || !optionalTotals.valid) return;
    busyRef.current = true; setBusy(true); setError(""); setStatus("Saving draft locally…");
    try {
      const invoice = makeDraft();
      await localFirstStore.saveInvoice(invoice, workspace!.id);
      setDraftId(invoice.id); await reload(workspace!);
      setStatus("Draft saved in this browser. No stock changed and no invoice was issued.");
    } catch (cause) { setStatus(""); setError(cause instanceof Error ? cause.message : "The draft could not be saved."); }
    finally { busyRef.current = false; setBusy(false); }
  }

  function loadDraft(draft: SavedDraft) {
    setDraftId(draft.id); setCustomerName(draft.customer?.name || ""); setCustomerPhone(draft.customer?.phone || "");
    const savedOptional: OptionalFields = draft.optional || EMPTY_OPTIONAL;
    setOptional({ ...EMPTY_OPTIONAL, ...savedOptional, discount: savedOptional.discount || "", serviceCharge: savedOptional.serviceCharge || "", paid: savedOptional.paid || "" });
    setLines(draft.lines.map((line, index) => ({
      rowKey: index + 1, catalogId: line.productId || "", linkToStock: Boolean(line.productId),
      name: line.name, unit: line.unit, quantity: line.quantity, unitPrice: line.unitPrice,
    })));
    setNextLineKey(draft.lines.length + 1); clearPdf(); setStatus("Saved draft loaded. Check the details before continuing."); setError("");
  }

  function duplicateDraft(draft: SavedDraft) {
    loadDraft(draft);
    setDraftId("");
    setStatus("A copy is ready to edit. The saved draft stays unchanged until you save this copy.");
    document.getElementById("customer-items")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function deleteDraft(draft: SavedDraft) {
    if (!workspace || busyRef.current) return;
    if (!window.confirm("Delete this saved draft? This cannot be undone.")) return;
    busyRef.current = true; setBusy(true); setError(""); setStatus("Deleting saved draft…");
    try {
      await localFirstStore.deleteInvoice(draft.id, workspace.id);
      if (draftId === draft.id) {
        setDraftId(""); setCustomerName(""); setCustomerPhone(""); setLines([{ ...NEW_LINE, rowKey: 1 }]); setNextLineKey(2); clearPdf();
      }
      await reload(workspace);
      setStatus("Draft deleted. No stock or issued invoice was changed.");
    } catch (cause) {
      setStatus("");
      setError(cause instanceof Error && cause.message === "DRAFT_HAS_COMPLETED_SALE"
        ? "This draft is linked to a completed sale, so it cannot be deleted."
        : cause instanceof Error ? cause.message : "The draft could not be deleted.");
    } finally { busyRef.current = false; setBusy(false); }
  }

  async function generatePdf() {
    if (busyRef.current) return;
    if (!calculation.valid || !optionalTotals.valid) { setError("Check item lines, optional amounts, VAT rate, discount, and paid amount."); return; }
    busyRef.current = true; setBusy(true); setError(""); setStatus("Generating branded A6 PDF…");
    await new Promise(resolve => window.setTimeout(resolve, 0));
    try {
      const snapshot = makeDraft() as unknown as { id: string; created_at: string; shop: { name: string; address: string; phone: string; bin?: string; footer_message?: string; logo_data_url?: string; map_url?: string }; customer: { name: string; phone: string }; optional: OptionalFields; lines: Array<{ name: string; quantity: string; unit: string; unitPrice: string }>; total_minor: number };
      const validMap = validateGoogleMapsUrl(mapUrl);
      const creditDestination = getInvoiceCreditDestination(process.env.NEXT_PUBLIC_DOKANTOOLS_CREDIT_URL || DEFAULT_INVOICE_CREDIT_DESTINATION);
      const [shopQrDataUrl, creditQrDataUrl, creditLogoBlob] = await Promise.all([
        validMap ? QRCode.toDataURL(validMap, { width: 260, margin: 4, errorCorrectionLevel: "H" }) : Promise.resolve(""),
        creditDestination === DEFAULT_INVOICE_CREDIT_DESTINATION
          ? fetch("/invoice-assets/DokanTools-QR-Credit-Code.png").then(response => response.blob()).then(blob => new Promise<string>(resolve => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result || "")); reader.readAsDataURL(blob); }))
          : QRCode.toDataURL(creditDestination, { width: 260, margin: 4, errorCorrectionLevel: "H" }),
        fetch("/invoice-assets/DokanTools-Invoice-Credit@4x.png").then(response => response.blob()),
      ]);
      const creditLogoDataUrl = await new Promise<string>(resolve => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result || "")); reader.readAsDataURL(creditLogoBlob); });
      const discountMinor = optional.discount.trim() ? parseCurrencyMinor(optional.discount, currency) : 0;
      const serviceChargeMinor = optional.serviceCharge.trim() ? parseCurrencyMinor(optional.serviceCharge, currency) : 0;
      const pdf = createDraftMemoPdf({
        currency,
        shop: { name: snapshot.shop.name, address: snapshot.shop.address, phone: snapshot.shop.phone, bin: snapshot.shop.bin, footerMessage: snapshot.shop.footer_message || "", mapUrl: validMap || "" },
        customer: snapshot.customer,
        optional: snapshot.optional,
        lines: snapshot.lines.map((line, index) => ({
          name: line.name, quantity: line.quantity, unit: line.unit,
          unitPriceMinor: validateLocalUnitPrice(line.unitPrice, currency).minor as number,
          lineTotalMinor: calculation.lineTotalsMinor[index],
        })),
        totals: { subtotalMinor: calculation.totalMinor, discountMinor: discountMinor as number, serviceChargeMinor: serviceChargeMinor as number, vatMinor: optionalTotals.vatMinor, vatRate: optional.vatRate, vatInclusive: optional.vatInclusive, grandTotalMinor: optionalTotals.grandTotalMinor, paidMinor: optionalTotals.paidMinor, dueMinor: optionalTotals.dueMinor },
        shopQrDataUrl, creditQrDataUrl, creditLogoDataUrl,
        creditDestination,
        draftReference: snapshot.id.slice(0, 8).toUpperCase(), createdAt: snapshot.created_at,
        logoDataUrl: snapshot.shop.logo_data_url || "",
      });
      const blob = pdf.output("blob");
      if (blob.size < 100 || blob.type !== "application/pdf") throw new Error("PDF generation returned an invalid file.");
      const file = new File([blob], `DokanTools-Quick-Invoice-${snapshot.id}.pdf`, { type: "application/pdf" });
      setPdfFile(file); setStatus("Branded A6 PDF generated. Draft only; invoice issuance is OFF.");
    } catch (cause) { setPdfFile(null); setStatus(""); setError(cause instanceof Error ? cause.message : "The PDF could not be generated."); }
    finally { busyRef.current = false; setBusy(false); }
  }

  function downloadPdf() {
    if (!pdfFile) { setError("Generate the PDF before downloading it."); return; }
    const url = URL.createObjectURL(pdfFile); const anchor = document.createElement("a");
    anchor.href = url; anchor.download = pdfFile.name; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("PDF download started."); setError("");
  }

  async function sharePdf() {
    if (!pdfFile) { setError("Generate the PDF before sharing it."); return; }
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setError(""); setStatus("Opening the device share sheet…");
    try {
      const result = await sharePdfFile(pdfFile, navigator);
      if (result.shared) setStatus("Device share sheet opened. Select an available app.");
      else if (result.reason === "cancelled") setStatus("Sharing cancelled. The PDF remains available here.");
      else { setStatus(""); setError("File sharing is unavailable. Download the PDF, open WhatsApp, choose a chat, attach the downloaded PDF as a Document, and send it there. DokanTools does not send messages or confirm delivery."); }
    } catch { setStatus(""); setError("File sharing could not open. Download the PDF and attach it manually as a Document in WhatsApp or another app."); }
    finally { busyRef.current = false; setBusy(false); }
  }

  async function exportBackup() {
    if (!workspace) return;
    busyRef.current = true; setBusy(true); setError(""); setStatus("Preparing local backup…");
    try {
      const backup = await localFirstStore.exportBackup(workspace);
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob); const anchor = document.createElement("a");
      anchor.href = url; anchor.download = `dokantools-backup-${new Date().toISOString().slice(0, 10)}.json`; anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000); setStatus("Backup export started.");
    } catch (cause) { setStatus(""); setError(cause instanceof Error ? cause.message : "The backup could not be exported."); }
    finally { busyRef.current = false; setBusy(false); }
  }

  async function importBackup(file?: File) {
    if (!file || !workspace || busyRef.current) return;
    busyRef.current = true; setBusy(true); setError(""); setStatus("Validating and restoring backup…");
    try {
      const backup = JSON.parse(await file.text());
      await localFirstStore.restoreBackup(backup, workspace, "merge");
      const restored = await getOrCreateLocalWorkspace() as Workspace;
      setWorkspace(restored); setShopName(restored.name || ""); setShopAddress(restored.address || "");
      setShopPhone(restored.phone || ""); setShopBin(restored.bin || ""); setLogoDataUrl(restored.logo_data_url || ""); setMapUrl(restored.map_url || "");
      setCurrency(restored.currency || "BDT"); await reload(restored);
      setStatus("Backup restored. Existing local records were merged by record ID.");
    } catch (cause) { setStatus(""); setError(cause instanceof Error ? cause.message : "The backup could not be restored."); }
    finally { busyRef.current = false; setBusy(false); }
  }

  if (!workspace) return <main className="container-page py-10"><p>Opening Quick Invoice…</p>{error && <p role="alert">{error}</p>}</main>;

  return <main className="container-page max-w-5xl py-6 sm:py-10">
    <div className="flex flex-wrap items-center justify-between gap-3"><Link href="/" className="text-sm font-semibold text-brand-700">← DokanTools</Link><Link href="/local-invoice/" className="text-sm font-semibold text-slate-600 underline">Advanced inventory and profit tools</Link></div>
    <header className="mt-5 rounded-2xl bg-gradient-to-br from-emerald-950 via-emerald-800 to-teal-600 p-6 text-white shadow-lg sm:p-9">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-100">Simple · local · ready to share</p>
      <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Quick Invoice</h1>
      <p className="mt-2 max-w-2xl text-emerald-50">Create a clear, shop-branded A6 PDF in a few steps. Your drafts stay in this browser; creating a draft never changes stock.</p>
      <div className="mt-4 inline-flex rounded-full bg-amber-300 px-3 py-1 text-sm font-bold text-amber-950">DRAFT ONLY · INVOICE ISSUANCE OFF</div>
    </header>

    <nav aria-label="Quick Invoice steps" className="mt-4 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
      <ol className="grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-7">
        {[['shop-profile', 'Shop profile'], ['customer-details', 'Customer (optional)'], ['items', 'Add items'], ['review-total', 'Review total'], ['draft-actions', 'Save draft'], ['generate-pdf', 'Generate PDF'], ['download-share', 'Download or share']].map(([id, label], index) => <li key={id}><a className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700 sm:text-sm" href={`#${id}`}><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-900">{index + 1}</span><span>{label}</span></a></li>)}
      </ol>
    </nav>

    <div className="mt-4 min-h-6" aria-live="polite" aria-atomic="true">{status && <p role="status" className="text-sm font-medium text-emerald-800">{status}</p>}</div>
    {error && <p role="alert" aria-live="assertive" className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}

    <section id="shop-profile" className="mt-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div><p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Shop setup</p><h2 className="mt-1 text-xl font-bold">Shop profile and branding</h2><p className="muted mt-1 text-sm">Set your shop details once. They will appear on new PDFs.</p></div>
      <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={event => void saveProfile(event)}>
        <label className="text-sm font-medium sm:col-span-2">Shop name<input className="field mt-1" aria-label="Shop name" required value={shopName} onChange={event => { setShopName(event.target.value); clearPdf(); }} disabled={busy} /></label>
        <label className="text-sm font-medium sm:col-span-2">Written shop address<input className="field mt-1" aria-label="Shop address or location" required value={shopAddress} onChange={event => { setShopAddress(event.target.value); clearPdf(); }} disabled={busy} /></label>
        <label className="text-sm font-medium">Mobile number<input className="field mt-1" aria-label="Shop phone" type="tel" required value={shopPhone} onChange={event => { setShopPhone(event.target.value); clearPdf(); }} disabled={busy} /></label>
        <label className="text-sm font-medium">BIN (optional)<input className="field mt-1" aria-label="Shop BIN (optional)" value={shopBin} onChange={event => { setShopBin(event.target.value); clearPdf(); }} disabled={busy} /></label>
        <label className="text-sm font-medium sm:col-span-2">Custom receipt footer (optional)<input className="field mt-1" aria-label="Shop footer message (optional)" maxLength={120} placeholder="Thank you for your business!" value={shopFooterMessage} onChange={event => { setShopFooterMessage(event.target.value); clearPdf(); }} disabled={busy} /><span className="muted mt-1 block text-xs">Leave blank to use “Thank you for your business!”</span></label>
        <label className="text-sm font-medium">Workspace currency<select className="field mt-1" aria-label="Workspace currency" value={currency} onChange={event => setCurrency(event.target.value)} disabled={busy || currencyLocked}>{LOCAL_CURRENCIES.map(code => <option key={code} value={code}>{code}</option>)}</select></label>
        {currencyLocked && <p className="text-sm text-amber-800 sm:col-span-2">Currency is locked because this workspace already has financial records. Amounts are never converted.</p>}
        <div className="sm:col-span-2">
          <label className="text-sm font-medium" htmlFor="quick-shop-logo">Shop logo (PNG, JPEG, or WebP)</label>
          <p className="muted mt-1 text-xs">The DokanTools icon is the default shop logo. Upload a custom image to replace it, or restore the default below. Maximum stored size is 64 KB.</p>
          <input ref={fileRef} id="quick-shop-logo" className="field mt-2" type="file" accept="image/png,image/jpeg,image/webp" onChange={event => void uploadLogo(event.currentTarget.files?.[0])} disabled={busy} />
          <div className="mt-3 flex flex-wrap items-center gap-3">{logoDataUrl ? <Image data-testid="quick-logo-preview" src={logoDataUrl} alt="Shop logo preview" width={128} height={64} unoptimized className="h-16 w-32 rounded-lg border bg-white object-contain p-2" /> : <div className="grid h-16 w-32 place-items-center rounded-lg border bg-slate-50 text-xs text-slate-500">Logo loading</div>}<button className="btn-secondary min-h-11" type="button" onClick={() => { void fetch("/invoice-assets/DokanTools-Icon.png").then(response => response.blob()).then(blob => { const reader = new FileReader(); reader.onload = () => setLogoDataUrl(String(reader.result || "")); reader.readAsDataURL(blob); }); if (fileRef.current) fileRef.current.value = ""; clearPdf(); setStatus("Default DokanTools logo restored. Save the shop profile to keep this change."); }} disabled={busy}>Restore default logo</button></div>
          {profileError && <p role="alert" className="mt-2 text-sm text-red-700">{profileError}</p>}
        </div>
        <label className="text-sm font-medium sm:col-span-2">Google Maps location URL (optional)<input className="field mt-1" aria-label="Google Maps location URL" type="url" inputMode="url" placeholder="https://maps.google.com/" value={mapUrl} onChange={event => { setMapUrl(event.target.value); clearPdf(); }} disabled={busy} /><span className="muted mt-1 block text-xs">Use your real Google Maps share link. The QR code is generated only from this URL.</span></label>
        {mapQr && <div className="flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 p-3 sm:col-span-2"><Image data-testid="location-qr" src={mapQr} alt="QR code for the provided Google Maps location" width={96} height={96} unoptimized className="h-24 w-24" /><div className="min-w-0"><p className="font-semibold">Location QR preview</p><a className="break-all text-sm text-blue-700 underline" href={validateGoogleMapsUrl(mapUrl) || undefined} target="_blank" rel="noreferrer">Open the provided Maps link</a></div></div>}
        <button className="btn-primary sm:col-span-2 sm:w-fit" type="submit" disabled={busy}>{busy ? "Saving profile…" : "Save shop profile"}</button>
      </form>
    </section>

    <section id="invoice" className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-xl font-bold">Create an invoice draft</h2><p className="muted mt-1 text-sm">Add optional customer details and items. Saved catalogue prices are filled in for you and can be edited for this draft.</p>
      <div id="customer-items" className="mt-4 scroll-mt-28 rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Step 2 · Customer (optional)</p><div id="customer-details" className="mt-3 grid scroll-mt-28 gap-3 sm:grid-cols-2"><label className="text-sm">Customer name (optional)<input className="field mt-1 min-h-11" aria-label="Customer name (optional)" value={customerName} onChange={event => { setCustomerName(event.target.value); clearPdf(); }} disabled={busy} /></label><label className="text-sm">Customer phone (optional)<input className="field mt-1 min-h-11" aria-label="Customer phone (optional)" type="tel" value={customerPhone} onChange={event => { setCustomerPhone(event.target.value); clearPdf(); }} disabled={busy} /></label></div>
        <details className="mt-3 rounded-lg border bg-white p-3"><summary className="cursor-pointer text-sm font-semibold">Optional order, charges and payment details</summary><div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm">Order / service type (optional)<input className="field mt-1 min-h-11" aria-label="Order / service type" maxLength={80} placeholder="e.g. Standard" value={optional.orderType} onChange={event => { setOptional(value => ({ ...value, orderType: event.target.value })); clearPdf(); }} /></label>
        <label className="text-sm">Counter number / POS (optional)<input className="field mt-1 min-h-11" aria-label="Counter number / POS" value={optional.counterReference} onChange={event => { setOptional(value => ({ ...value, counterReference: event.target.value })); clearPdf(); }} /></label>
        <label className="text-sm">Reference number (optional)<input className="field mt-1 min-h-11" aria-label="Reference number" value={optional.referenceNumber} onChange={event => { setOptional(value => ({ ...value, referenceNumber: event.target.value })); clearPdf(); }} /></label>
        <label className="text-sm sm:col-span-2">Business-specific note (optional)<textarea className="field mt-1" aria-label="Business-specific note" rows={2} maxLength={180} value={optional.businessNote} onChange={event => { setOptional(value => ({ ...value, businessNote: event.target.value })); clearPdf(); }} /></label>
          <label className="text-sm">Discount ({currency})<input className="field mt-1" aria-label="Discount amount" type="number" min="0" step={moneyStep} value={optional.discount} onChange={event => { setOptional(value => ({ ...value, discount: event.target.value })); clearPdf(); }} /></label>
          <label className="text-sm">Service charge ({currency})<input className="field mt-1" aria-label="Service charge" type="number" min="0" step={moneyStep} value={optional.serviceCharge} onChange={event => { setOptional(value => ({ ...value, serviceCharge: event.target.value })); clearPdf(); }} /></label>
          <label className="text-sm">VAT rate (%)<input className="field mt-1" aria-label="VAT rate" type="number" min="0" max="100" step="0.01" value={optional.vatRate} onChange={event => { setOptional(value => ({ ...value, vatRate: event.target.value })); clearPdf(); }} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" aria-label="Prices include VAT" checked={optional.vatInclusive} onChange={event => { setOptional(value => ({ ...value, vatInclusive: event.target.checked })); clearPdf(); }} />Prices already include VAT</label>
          <label className="text-sm">Payment method<input className="field mt-1" aria-label="Payment method" value={optional.paymentMethod} onChange={event => { setOptional(value => ({ ...value, paymentMethod: event.target.value })); clearPdf(); }} /></label>
          <label className="text-sm">Paid amount ({currency})<input className="field mt-1" aria-label="Paid amount" type="number" min="0" step={moneyStep} value={optional.paid} onChange={event => { setOptional(value => ({ ...value, paid: event.target.value })); clearPdf(); }} /></label>
        </div><p className="muted mt-2 text-xs">VAT is a calculation aid only; no tax compliance is claimed. VAT applies to prices stated exclusive of VAT unless the inclusive option is selected.</p></details>
      </div>
      <div id="items" className="mt-5 scroll-mt-28 space-y-3"><div className="rounded-xl border border-emerald-100 bg-white p-3"><label className="block text-sm font-semibold" htmlFor="quick-catalog-search">Add from catalogue</label><input id="quick-catalog-search" className="field mt-2 min-h-11" aria-label="Search catalogue to add" type="search" placeholder="Search saved products" value={catalogSearch} onChange={event => setCatalogSearch(event.target.value)} disabled={busy} />{quickAddProducts.length > 0 && <div className="mt-2 grid gap-2 sm:grid-cols-2">{quickAddProducts.map(product => <button key={product.id} type="button" className="min-h-11 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm hover:border-emerald-500 hover:bg-emerald-50" onClick={() => { const existing = lines.find(line => line.catalogId === product.id); if (existing) updateLine(existing.rowKey, { quantity: String((Number(existing.quantity) || 0) + 1) }); else { const empty = lines.find(line => !line.name.trim()); if (empty) updateLine(empty.rowKey, { catalogId: product.id, linkToStock: false, name: product.name, unit: product.unit, quantity: "1", unitPrice: product.unitPrice }); else { setLines(current => [...current, { ...NEW_LINE, rowKey: nextLineKey, catalogId: product.id, name: product.name, unit: product.unit, unitPrice: product.unitPrice }]); setNextLineKey(value => value + 1); clearPdf(); } } }}>{product.name} · {product.unit} · {formatMoney(parseCurrencyMinor(product.unitPrice, currency) || 0)}</button>)}</div>}{products.length === 0 && <p className="muted mt-2 text-sm">Save reusable items in the catalogue below.</p>}</div><p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Items</p>
        {lines.map((line, index) => {
          const selected = products.find(product => product.id === line.catalogId);
          return <article key={line.rowKey} data-testid="quick-invoice-line" className="rounded-xl border border-slate-200 p-3 sm:p-4">
            <div className="flex items-center justify-between"><h3 className="font-semibold">Item {index + 1}</h3>{lines.length > 1 && <button type="button" className="text-sm font-semibold text-red-700 underline" onClick={() => { setLines(current => current.filter(item => item.rowKey !== line.rowKey)); clearPdf(); }} disabled={busy}>Remove</button>}</div>
            <label className="mt-3 block text-sm">Choose a catalogue item or enter a custom item<select className="field mt-1" aria-label={`Catalogue item for line ${index + 1}`} value={line.catalogId} onChange={event => selectCatalogItem(line.rowKey, event.target.value)} disabled={busy}><option value="">Custom item</option>{products.map(product => <option key={product.id} value={product.id}>{product.name} · {product.unit} · {product.unitPrice} {currency}{product.stock_tracking === false ? " · no stock tracking" : ""}</option>)}</select></label>
            <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-sm">Item name<input className="field mt-1 min-h-11" aria-label={`Item name for line ${index + 1}`} value={line.name} onChange={event => updateLine(line.rowKey, { name: event.target.value })} disabled={busy} /></label><label className="text-sm">Unit of measure<input className="field mt-1 min-h-11" aria-label={`Unit for line ${index + 1}`} list="quick-invoice-units" value={line.unit} onChange={event => updateLine(line.rowKey, { unit: event.target.value })} disabled={busy} /></label><div><div className="text-sm">Quantity<div className="mt-1 flex gap-2"><button type="button" className="btn-secondary min-h-11 min-w-11" aria-label={`Decrease quantity for line ${index + 1}`} onClick={() => { const value = Math.max(0.001, (Number(line.quantity) || 1) - 1); updateLine(line.rowKey, { quantity: String(Number(value.toFixed(3))) }); }} disabled={busy}>-</button><input className="field min-h-11" aria-label={`Quantity for line ${index + 1}`} type="number" min="0.001" step="0.001" value={line.quantity} onChange={event => updateLine(line.rowKey, { quantity: event.target.value })} disabled={busy} /><button type="button" className="btn-secondary min-h-11 min-w-11" aria-label={`Increase quantity for line ${index + 1}`} onClick={() => updateLine(line.rowKey, { quantity: String(Number(((Number(line.quantity) || 0) + 1).toFixed(3))) })} disabled={busy}>+</button></div></div></div><label className="text-sm">Unit price ({currency})<input className="field mt-1 min-h-11" aria-label={`Unit price for line ${index + 1}`} type="number" min={moneyStep} step={moneyStep} value={line.unitPrice} onChange={event => updateLine(line.rowKey, { unitPrice: event.target.value })} disabled={busy} /></label></div>
            {selected && selected.stock_tracking !== false && <label className="mt-3 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm"><input className="mt-1" type="checkbox" aria-label={`Link line ${index + 1} to stock tracking`} checked={line.linkToStock} onChange={event => updateLine(line.rowKey, { linkToStock: event.target.checked })} disabled={busy} /><span><strong>Link to tracked inventory</strong><span className="muted block text-xs">Optional. Drafting still never changes stock. A completed sale remains a separate action in the advanced workspace.</span></span></label>}
            <p className="mt-3 text-right text-sm font-semibold">Line total: {calculation.valid ? formatMoney(calculation.lineTotalsMinor[index] ?? 0) : "—"}</p>
          </article>;
        })}
      </div>
      <button className="btn-secondary mt-3 min-h-11" type="button" onClick={() => { setLines(current => [...current, { ...NEW_LINE, rowKey: nextLineKey }]); setNextLineKey(value => value + 1); clearPdf(); }} disabled={busy}>+ Add another item</button>
      <div id="review-total" className="mt-4 scroll-mt-28 rounded-xl bg-emerald-50 p-4"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-800">Step 4 · Review total</p><div className="flex justify-between text-lg font-extrabold"><span>Total</span><span>{calculation.valid && optionalTotals.valid ? formatMoney(optionalTotals.grandTotalMinor) : "—"}</span></div>{calculation.valid && !optionalTotals.valid && <p className="mt-1 text-sm text-amber-800">Check optional amounts and VAT rate. Discount cannot exceed subtotal; paid amount cannot exceed total.</p>}</div>
      <div id="draft-actions" className="mt-4 scroll-mt-28"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-700">Step 5 · Save draft</p><button className="btn-primary min-h-11" type="button" onClick={() => void saveDraft()} disabled={busy || !shopProfileValid || !calculation.valid || !optionalTotals.valid}>{busy && status.startsWith("Saving draft") ? "Saving…" : draftId ? "Update saved draft" : "Save draft locally"}</button></div>
      <div id="generate-pdf" className="mt-4 scroll-mt-28"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-700">Step 6 · Generate PDF</p><button className="btn-secondary min-h-11" type="button" onClick={() => void generatePdf()} disabled={busy || !shopProfileValid || !calculation.valid || !optionalTotals.valid}>Generate branded A6 PDF</button></div>
      <div id="download-share" className="mt-4 scroll-mt-28"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-700">Step 7 · Download or share</p><div className="flex flex-wrap gap-2"><button className="btn-secondary min-h-11" type="button" onClick={downloadPdf} disabled={!pdfFile || busy}>Download PDF</button><button className="btn-secondary min-h-11" type="button" onClick={() => void sharePdf()} disabled={!pdfFile || busy}>Share PDF</button></div></div>
      <p className="muted mt-3 text-xs">Save, PDF generation, and sharing do not deduct stock. Issuance remains OFF. If device file sharing is unavailable, DokanTools will give you manual WhatsApp attachment instructions; it never sends a message.</p>
    </section>

    <datalist id="quick-invoice-units"><option value="Piece" /><option value="Box" /><option value="Kg" /><option value="Liter" /><option value="Pack" /></datalist>
    <details className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"><summary className="cursor-pointer text-lg font-bold">Optional: save a catalogue item</summary><p className="muted mt-1 text-sm">Add reusable item details. Stock tracking is off by default; no stock is created by saving this catalogue item.</p><form className="mt-4 grid gap-3 sm:grid-cols-3" onSubmit={event => void saveCatalogItem(event)}><label className="text-sm">Item name<input className="field mt-1" aria-label="New catalogue item name" required value={catalogName} onChange={event => setCatalogName(event.target.value)} disabled={busy} /></label><label className="text-sm">Unit<input className="field mt-1" aria-label="New catalogue item unit" list="quick-invoice-units" required value={catalogUnit} onChange={event => setCatalogUnit(event.target.value)} disabled={busy} /></label><label className="text-sm">Selling price ({currency})<input className="field mt-1" aria-label="New catalogue item price" type="number" min={moneyStep} step={moneyStep} required value={catalogPrice} onChange={event => setCatalogPrice(event.target.value)} disabled={busy} /></label><label className="flex items-start gap-2 text-sm sm:col-span-3"><input type="checkbox" checked={catalogTracksStock} onChange={event => setCatalogTracksStock(event.target.checked)} disabled={busy} /><span><strong>Track stock for this item</strong><span className="muted block text-xs">Optional and off by default. Turn this on only when you want this catalogue item linked to inventory workflows.</span></span></label><button className="btn-secondary sm:col-span-3 sm:w-fit" type="submit" disabled={busy}>Save catalogue item</button></form></details>

    <section id="saved-drafts" className="mt-5 scroll-mt-28 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-bold">Draft history</h2><p className="muted mt-1 text-sm">{drafts.length} saved draft{drafts.length === 1 ? "" : "s"}. Drafts are local and not issued.</p></div><label className="w-full text-sm sm:max-w-xs">Search drafts<input className="field mt-1 min-h-11" aria-label="Search drafts" type="search" value={draftSearch} onChange={event => setDraftSearch(event.target.value)} placeholder="Shop, customer, item…" /></label></div>{visibleDrafts.length ? <div className="mt-3 space-y-2">{visibleDrafts.map(draft => <div key={draft.id} className="rounded-xl border p-3"><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><strong>{draft.customer?.name || "Invoice draft"}</strong><p className="muted break-words text-xs">{draft.shop?.name} · {draft.lines.length} item(s) · {formatLocalCurrency(draftDisplayTotal(draft), draft.currency || currency)} · Not issued</p><p className="muted mt-1 text-xs">{draft.lines.map(line => line.name).join(", ")}</p></div><div className="flex flex-wrap gap-2"><button className="btn-secondary min-h-11" type="button" onClick={() => loadDraft(draft)} disabled={busy}>Reopen</button><button className="btn-secondary min-h-11" type="button" onClick={() => duplicateDraft(draft)} disabled={busy}>Duplicate</button><button className="min-h-11 rounded-xl border border-red-200 px-4 font-semibold text-red-700 hover:bg-red-50" type="button" onClick={() => void deleteDraft(draft)} disabled={busy}>Delete</button></div></div></div>)}</div> : <p className="muted mt-3 rounded-xl bg-slate-50 p-4 text-sm">{drafts.length ? "No drafts match that search." : "No local drafts yet. Save a draft and it will appear here."}</p>}</section>

    <details className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"><summary className="cursor-pointer text-lg font-bold">Backup and restore</summary><p className="muted mt-2 text-sm">Backups contain the local workspace, shop logo/location settings, drafts, products, and existing inventory records. Google Drive is optional; local export works without an account.</p><div className="mt-3 flex flex-wrap gap-2"><button className="btn-secondary" type="button" onClick={() => void exportBackup()} disabled={busy}>Export local backup</button><label className="btn-secondary cursor-pointer">Restore / merge backup<input className="sr-only" type="file" accept="application/json,.json" aria-label="Restore local backup" onChange={event => { void importBackup(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} disabled={busy} /></label>{clientId && <span className="muted self-center text-xs">Google Drive backup is also available in the advanced workspace.</span>}</div></details>

    <details className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"><summary className="cursor-pointer font-semibold">Possible future paid capabilities (not available today)</summary><ul className="mt-3 list-inside list-disc space-y-1 text-sm text-slate-600"><li>Advanced inventory and stock controls</li><li>Demand forecasting</li><li>Material requirements planning (MRP) and markup comparison</li><li>Manual competitor price comparison</li><li>Advanced pricing recommendations</li></ul><p className="muted mt-3 text-xs">These are future ideas only. There are no paid subscriptions or market-scraping features in this release.</p></details>

    <p className="mt-6 text-center text-xs text-slate-500">Data stays in this browser by default. Keep a backup. <Link href="/local-invoice/" className="underline">Advanced inventory, purchases, completed sales, expenses, and profit tools</Link>.</p>
  </main>;
}
