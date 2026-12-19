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
type Product = { id: string; workspace_id: string; name: string; description?: string; unit: string; unitPrice: string; stock_tracking?: boolean; stock_quantity?: string; archived?: boolean; updated_at?: string };
type InvoiceLine = { rowKey: number; catalogId: string; name: string; description?: string; unit: string; quantity: string; unitPrice: string };
type OptionalFields = { orderType: string; counterReference: string; referenceNumber: string; businessNote: string; discount: string; serviceCharge: string; vatRate: string; vatInclusive: boolean; paymentMethod: string; paid: string; discountMinor?: number; serviceChargeMinor?: number; paidMinor?: number | null };
type SavedDraft = { id: string; currency?: string; optional?: OptionalFields; shop: { name: string; bin?: string; footer_message?: string }; customer: { name: string; phone: string }; lines: Array<{ name: string; description?: string; quantity: string; unit: string; unitPrice: string; productId?: string; catalogProductId?: string; catalogUnitPrice?: string; overrideReason?: string }>; total_minor: number; updated_at: string };
const EMPTY_OPTIONAL: OptionalFields = { orderType: "", counterReference: "", referenceNumber: "", businessNote: "", discount: "", serviceCharge: "", vatRate: "", vatInclusive: false, paymentMethod: "", paid: "" };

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
  const [lines, setLines] = useState<InvoiceLine[]>([]);
  const nextLineKey = useRef(1);
  const [draftId, setDraftId] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [catalogName, setCatalogName] = useState("");
  const [catalogDescription, setCatalogDescription] = useState("");
  const [catalogUnit, setCatalogUnit] = useState("Piece");
  const [catalogPrice, setCatalogPrice] = useState("");
  const [catalogStockQuantity, setCatalogStockQuantity] = useState("");
  const [catalogEditId, setCatalogEditId] = useState("");
  const [catalogTracksStock, setCatalogTracksStock] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [screen, setScreen] = useState("invoice");
  const [profileEditing, setProfileEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [profileError, setProfileError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const fractionDigits = currencyFractionDigits(currency) || 2;
  const shopProfileValid = validateQuickInvoiceProfile({ name: shopName, address: shopAddress, phone: shopPhone }).valid;
  const activeProducts = useMemo(() => products.filter(product => !product.archived), [products]);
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
    return activeProducts.filter(product => !query || `${product.name} ${product.description || ""} ${product.unit}`.toLocaleLowerCase().includes(query)).slice(0, 50);
  }, [activeProducts, catalogSearch]);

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
        const profileValid = validateQuickInvoiceProfile({ name: ws.name, address: ws.address, phone: ws.phone }).valid;
        setScreen(profileValid ? "invoice" : "setup");
        setProfileEditing(!profileValid);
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

  async function restoreDefaultLogo() {
    if (fileRef.current) fileRef.current.value = "";
    try {
      const response = await fetch("/invoice-assets/DokanTools-Icon.png");
      if (!response.ok) throw new Error("DEFAULT_LOGO_UNAVAILABLE");
      const reader = new FileReader(); reader.onload = () => { setLogoDataUrl(String(reader.result || "")); clearPdf(); };
      reader.readAsDataURL(await response.blob());
    } catch { setProfileError("The DokanTools default logo could not be loaded. Try again when this device is online."); }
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
      setProfileEditing(false);
      setScreen("invoice");
      setStatus("Shop profile saved in this browser.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The shop profile could not be saved."); setStatus(""); }
    finally { busyRef.current = false; setBusy(false); }
  }

  function updateLine(rowKey: number, patch: Partial<InvoiceLine>) {
    setLines(current => current.map(line => line.rowKey === rowKey ? { ...line, ...patch } : line));
    clearPdf();
  }

  function addCatalogProduct(product: Product) {
    const rowKey = nextLineKey.current++;
    setLines(current => {
      const existing = current.find(line => line.catalogId === product.id);
      if (existing) return current.map(line => line.catalogId === product.id
        ? { ...line, quantity: String(Number(((Number(line.quantity) || 0) + 1).toFixed(3))) }
        : line);
      return [...current, { rowKey, catalogId: product.id, name: product.name, description: product.description || "", unit: product.unit, quantity: "1", unitPrice: product.unitPrice }];
    });
    clearPdf();
    setStatus(`${product.name} added to the current invoice.`);
  }

  function editCatalogProduct(product: Product) {
    setCatalogEditId(product.id); setCatalogName(product.name); setCatalogDescription(product.description || "");
    setCatalogUnit(product.unit); setCatalogPrice(product.unitPrice); setCatalogStockQuantity(product.stock_quantity || "");
    setCatalogTracksStock(product.stock_tracking !== false); document.getElementById("catalog-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function archiveCatalogProduct(product: Product) {
    if (!workspace || !window.confirm(`Archive ${product.name}? Existing invoice snapshots will remain unchanged.`)) return;
    try { await localFirstStore.saveProduct({ ...product, archived: true }, workspace.id); await reload(workspace); setStatus(`${product.name} archived. Existing drafts remain unchanged.`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "The product could not be archived."); }
  }

  async function saveCatalogItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current || !workspace) return;
    const price = validateLocalUnitPrice(catalogPrice, currency);
    if (!catalogName.trim() || !catalogUnit.trim() || !price.valid || (catalogStockQuantity.trim() && (!/^(?:0|[1-9]\d*)(?:\.\d{1,3})?$/.test(catalogStockQuantity) || Number(catalogStockQuantity) < 0))) { setError("Enter a product name, unit, positive selling price, and a valid optional stock quantity."); return; }
    busyRef.current = true; setBusy(true); setError(""); setStatus("Saving catalogue item…");
    try {
      await localFirstStore.saveProduct({ id: catalogEditId || crypto.randomUUID(), workspace_id: workspace.id, name: catalogName.trim(), description: catalogDescription.trim(), unit: catalogUnit.trim(), unitPrice: catalogPrice.trim(), ...(catalogStockQuantity.trim() ? { stock_quantity: catalogStockQuantity.trim() } : {}), currency, stock_tracking: catalogTracksStock, archived: false }, workspace.id);
      setCatalogEditId(""); setCatalogName(""); setCatalogDescription(""); setCatalogPrice(""); setCatalogUnit("Piece"); setCatalogStockQuantity(""); setCatalogTracksStock(false);
      await reload(workspace);
      setError(""); setStatus(catalogTracksStock ? "Catalogue item saved. Stock tracking is enabled; record opening stock separately." : "Catalogue item saved without stock tracking. No stock movement was created.");
    } catch (cause) { setStatus(""); setError(cause instanceof Error ? cause.message : "The catalogue item could not be saved."); }
    finally { busyRef.current = false; setBusy(false); }
  }

  function resetInvoice() {
    setDraftId(""); setCustomerName(""); setCustomerPhone(""); setOptional(EMPTY_OPTIONAL);
    setLines([]); nextLineKey.current = 1; clearPdf(); setError(""); setStatus("New invoice ready. Select products from the catalogue.");
  }

  function draftLines() {
    return lines.map(line => {
      const product = products.find(item => item.id === line.catalogId);
      const price = validateLocalUnitPrice(line.unitPrice, currency);
      const catalogPrice = product?.unitPrice || "";
      const changed = Boolean(product && price.valid && validateLocalUnitPrice(catalogPrice, currency).minor !== price.minor);
      return {
        name: line.name, description: line.description || "", catalogProductId: line.catalogId || "", quantity: line.quantity, unit: line.unit, unitPrice: line.unitPrice,
        ...(product ? { catalogUnitPrice: catalogPrice } : {}),
        ...(changed ? { overrideReason: "Price adjusted for this quick invoice draft" } : {}),
      };
    });
  }

  function makeDraft(id = draftId) {
    if (!workspace) throw new Error("WORKSPACE_ID_REQUIRED");
    if (!shopProfileValid) throw new Error("Enter the shop name, written address, and mobile number in Shop profile before creating an invoice.");
    if (!id && lines.some(line => !line.catalogId)) throw new Error("Select products from the catalogue before creating a new invoice.");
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
      rowKey: index + 1, catalogId: line.catalogProductId || line.productId || "",
      name: line.name, description: line.description || "", unit: line.unit, quantity: line.quantity, unitPrice: line.unitPrice,
    })));
    nextLineKey.current = draft.lines.length + 1; clearPdf(); setStatus("Saved draft loaded. Check the details before continuing."); setError("");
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
        setDraftId(""); setCustomerName(""); setCustomerPhone(""); setLines([]); nextLineKey.current = 1; clearPdf();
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
      const snapshot = makeDraft() as unknown as { id: string; created_at: string; shop: { name: string; address: string; phone: string; bin?: string; footer_message?: string; logo_data_url?: string; map_url?: string }; customer: { name: string; phone: string }; optional: OptionalFields; lines: Array<{ name: string; description?: string; quantity: string; unit: string; unitPrice: string }>; total_minor: number };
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
          name: line.name, description: line.description || "", quantity: line.quantity, unit: line.unit,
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

  return <main className="container-page max-w-6xl py-5 sm:py-8">
    <div className="flex items-center justify-between"><Link href="/" className="text-sm font-semibold text-brand-700">← DokanTools</Link><span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">DRAFT ONLY · ISSUANCE OFF</span></div>
    <header className="mt-4 rounded-2xl bg-gradient-to-br from-emerald-950 via-emerald-800 to-teal-600 p-5 text-white shadow-lg sm:p-7"><h1 className="text-3xl font-extrabold">Quick Invoice</h1><p className="mt-1 text-emerald-50">Prepare your shop and catalogue once. Build the next customer bill from saved products.</p></header>
    <nav aria-label="Quick Invoice stages" className="mt-3 rounded-xl border border-slate-200 bg-white/95 p-2 shadow-sm backdrop-blur"><div className="grid grid-cols-2 gap-2 sm:grid-cols-5">{[["setup","Shop Setup"],["catalogue","Product Catalogue"],["invoice","Generate Invoice"],["drafts","Draft History"],["backup","Backup"]].map(([id,label])=><button key={id} type="button" aria-current={screen===id?"page":undefined} className={`min-h-11 rounded-lg px-3 text-sm font-semibold ${screen===id?"bg-emerald-800 text-white":"text-slate-700 hover:bg-emerald-50"}`} onClick={()=>setScreen(id)}>{label}</button>)}</div></nav>
    <div className="mt-3 min-h-6" aria-live="polite">{status&&<p role="status" className="text-sm font-medium text-emerald-800">{status}</p>}</div>
    {error&&<p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}

    {screen==="setup"&&<section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-xl font-bold">Shop Setup</h2><p className="muted mt-1 text-sm">Save your shop identity once. It will be reused on invoices created in this browser.</p>
      {shopProfileValid&&!profileEditing?<div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-emerald-50 p-4"><div className="flex items-center gap-3">{logoDataUrl&&<Image data-testid="quick-logo-preview" src={logoDataUrl} alt="Shop logo" width={96} height={64} unoptimized className="h-14 w-20 rounded-lg bg-white object-contain p-1"/>}<div><h3 className="font-bold">{shopName}</h3><p className="text-sm">{shopAddress}</p><p className="text-sm">Mobile: {shopPhone}{shopBin?` · BIN ${shopBin}`:""}</p><p className="text-xs font-semibold text-emerald-800">Currency: {currency}</p></div></div><button className="btn-secondary min-h-11" type="button" onClick={()=>setProfileEditing(true)}>Edit Shop Profile</button></div>:<form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={event=>void saveProfile(event)}>
        <label className="text-sm font-medium sm:col-span-2">Shop name<input className="field mt-1" aria-label="Shop name" required value={shopName} onChange={event=>{setShopName(event.target.value);clearPdf();}} disabled={busy}/></label>
        <label className="text-sm font-medium sm:col-span-2">Readable shop address<input className="field mt-1" aria-label="Shop address or location" required value={shopAddress} onChange={event=>{setShopAddress(event.target.value);clearPdf();}} disabled={busy}/></label>
        <label className="text-sm font-medium">Shop mobile number<input className="field mt-1" aria-label="Shop phone" type="tel" required value={shopPhone} onChange={event=>{setShopPhone(event.target.value);clearPdf();}} disabled={busy}/></label>
        <label className="text-sm font-medium">Currency<select className="field mt-1" aria-label="Workspace currency" value={currency} onChange={event=>setCurrency(event.target.value)} disabled={busy||currencyLocked}>{LOCAL_CURRENCIES.map(code=><option key={code}>{code}</option>)}</select>{currencyLocked&&<span className="mt-1 block text-xs text-amber-800">Currency is locked because this workspace contains financial records.</span>}</label>
        <label className="text-sm font-medium">BIN (optional)<input className="field mt-1" aria-label="Shop BIN (optional)" value={shopBin} onChange={event=>setShopBin(event.target.value)} disabled={busy}/></label>
        <label className="text-sm font-medium">Custom receipt footer (optional)<input className="field mt-1" aria-label="Shop footer message (optional)" maxLength={120} placeholder="Thank you for your business!" value={shopFooterMessage} onChange={event=>setShopFooterMessage(event.target.value)} disabled={busy}/></label>
        <div className="sm:col-span-2"><label className="text-sm font-medium" htmlFor="quick-shop-logo">Shop logo</label><p className="muted mt-1 text-xs">DokanTools logo is used by default. Upload or replace it with a custom logo, or return to the default.</p><input ref={fileRef} id="quick-shop-logo" className="field mt-2" type="file" accept="image/png,image/jpeg,image/webp" aria-label="Shop logo (PNG, JPEG, or WebP)" onChange={event=>void uploadLogo(event.currentTarget.files?.[0])} disabled={busy}/><div className="mt-2 flex flex-wrap gap-2"><button className="btn-secondary min-h-11" type="button" onClick={()=>void restoreDefaultLogo()}>Return to default logo</button></div>{logoDataUrl&&<Image data-testid="quick-logo-preview" src={logoDataUrl} alt="Shop logo preview" width={128} height={64} unoptimized className="mt-2 h-16 w-32 rounded border bg-white object-contain p-2"/>}{profileError&&<p role="alert" className="mt-2 text-sm text-red-700">{profileError}</p>}</div>
        <label className="text-sm font-medium sm:col-span-2">Google Maps URL (optional)<input className="field mt-1" aria-label="Google Maps location URL" type="url" inputMode="url" placeholder="https://maps.google.com/" value={mapUrl} onChange={event=>setMapUrl(event.target.value)} disabled={busy}/><span className="muted mt-1 block text-xs">Address above remains the readable shop location. A QR is generated only from a valid Maps URL.</span></label>
        {mapQr&&<div className="flex items-center gap-3 sm:col-span-2"><Image data-testid="location-qr" src={mapQr} alt="QR code for shop location" width={88} height={88} unoptimized/><a className="break-all text-sm text-blue-700 underline" href={validateGoogleMapsUrl(mapUrl)||undefined} target="_blank" rel="noreferrer">Open the saved location</a></div>}
        <button className="btn-primary min-h-11 sm:col-span-2 sm:w-fit" type="submit" disabled={busy}>{busy?"Saving…":"Save Shop Profile"}</button>
      </form>}
    </section>}

    {screen==="catalogue"&&<section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-bold">Product Catalogue</h2><p className="muted mt-1 text-sm">Prepare saved products before customers arrive. Quick Invoice only selects products from this catalogue.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold">{activeProducts.length} active products</span></div>
      <form id="catalog-form" className="mt-4 grid scroll-mt-24 gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2" onSubmit={event=>void saveCatalogItem(event)}><h3 className="font-semibold sm:col-span-2">{catalogEditId?"Edit product":"Add product"}</h3><label className="text-sm">Product name<input className="field mt-1 min-h-11" aria-label="New catalogue item name" required value={catalogName} onChange={event=>setCatalogName(event.target.value)}/></label><label className="text-sm">Unit of measure<input className="field mt-1 min-h-11" aria-label="New catalogue item unit" list="quick-invoice-units" required placeholder="Piece, Kg, Service…" value={catalogUnit} onChange={event=>setCatalogUnit(event.target.value)}/></label><label className="text-sm sm:col-span-2">Description (optional)<textarea className="field mt-1" aria-label="Product description" rows={2} maxLength={180} value={catalogDescription} onChange={event=>setCatalogDescription(event.target.value)}/></label><label className="text-sm">Selling price ({currency})<input className="field mt-1 min-h-11" aria-label="New catalogue item price" type="number" min={moneyStep} step={moneyStep} required value={catalogPrice} onChange={event=>setCatalogPrice(event.target.value)}/></label><label className="text-sm">Stock quantity (optional)<input className="field mt-1 min-h-11" aria-label="Stock quantity (optional)" type="number" min="0" step="0.001" value={catalogStockQuantity} onChange={event=>setCatalogStockQuantity(event.target.value)}/><span className="muted mt-1 block text-xs">Display only in Quick Invoice. Drafts and PDFs never deduct stock.</span></label><label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" aria-label="Track stock for this item" checked={catalogTracksStock} onChange={event=>setCatalogTracksStock(event.target.checked)}/>Link to existing inventory tracking</label><div className="flex flex-wrap gap-2 sm:col-span-2"><button className="btn-primary min-h-11" type="submit">{catalogEditId?"Save product":"Create product"}</button>{catalogEditId&&<button className="btn-secondary min-h-11" type="button" onClick={()=>{setCatalogEditId("");setCatalogName("");setCatalogDescription("");setCatalogUnit("Piece");setCatalogPrice("");setCatalogStockQuantity("");}}>Cancel edit</button>}</div></form>
      <label className="mt-4 block text-sm font-semibold">Search products<input className="field mt-1 min-h-11" aria-label="Search catalogue products" type="search" placeholder="Search by name, description or unit" value={catalogSearch} onChange={event=>setCatalogSearch(event.target.value)}/></label>
      <div className="mt-3 space-y-2">{activeProducts.filter(product=>`${product.name} ${product.description||""} ${product.unit}`.toLocaleLowerCase().includes(catalogSearch.trim().toLocaleLowerCase())).map(product=><article key={product.id} data-testid="catalog-product" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"><div className="min-w-0"><h3 className="font-semibold">{product.name}</h3>{product.description&&<p className="text-sm text-slate-600">{product.description}</p>}<p className="text-sm">{product.unit} · {formatLocalCurrency(parseCurrencyMinor(product.unitPrice,currency)||0,currency)}{product.stock_quantity!==undefined&&` · Stock ${product.stock_quantity}`}</p><p className="font-mono text-xs text-slate-500">ID {product.id}</p></div><div className="flex flex-wrap gap-2"><button className="btn-secondary min-h-11" type="button" onClick={()=>editCatalogProduct(product)}>Edit</button><button className="btn-secondary min-h-11" type="button" onClick={()=>void archiveCatalogProduct(product)}>Archive</button></div></article>)}{activeProducts.length===0&&<p className="rounded-xl bg-amber-50 p-4 text-sm">Your catalogue is empty. Create at least one product before generating an invoice.</p>}</div>
      <div className="mt-4 rounded-xl border border-dashed p-3"><button className="btn-secondary min-h-11" type="button" disabled aria-disabled="true">Share Shop Catalogue (unavailable)</button><p className="muted mt-1 text-xs">A local IndexedDB catalogue cannot be scanned from another phone. Public hosting is not enabled, so DokanTools will not create a misleading QR or publish your shop data.</p></div>
    </section>}

    {screen==="invoice"&&<section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-bold">Generate Invoice</h2><p className="muted mt-1 text-sm">Select saved products, adjust quantities and create a draft PDF.</p></div><div className="flex gap-2"><button type="button" className="btn-secondary min-h-11" onClick={resetInvoice}>New Invoice</button><button type="button" className="btn-secondary min-h-11" onClick={()=>setScreen("catalogue")}>Open Product Catalogue</button></div></div>
      {!shopProfileValid&&<div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm">Complete Shop Setup before creating bills. <button type="button" className="font-semibold underline" onClick={()=>setScreen("setup")}>Open Shop Setup</button></div>}
      {activeProducts.length===0&&<div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm">Add at least one saved product first. <button type="button" className="font-semibold underline" onClick={()=>setScreen("catalogue")}>Open Product Catalogue</button></div>}
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,0.9fr)]">
        <div className="rounded-xl bg-slate-50 p-3"><label className="block text-sm font-semibold">Find a product<input className="field mt-1 min-h-11" aria-label="Search catalogue to add" type="search" placeholder="Search saved products" value={catalogSearch} onChange={event=>setCatalogSearch(event.target.value)} disabled={!shopProfileValid}/></label><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">{quickAddProducts.map(product=><button key={product.id} type="button" className="min-h-14 rounded-xl border bg-white p-3 text-left hover:border-emerald-600 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700" onClick={()=>addCatalogProduct(product)} disabled={!shopProfileValid}><span className="block font-semibold">{product.name}</span><span className="text-sm text-slate-600">{product.description?`${product.description} · `:""}{product.unit} · {formatLocalCurrency(parseCurrencyMinor(product.unitPrice,currency)||0,currency)}</span></button>)}</div>{quickAddProducts.length===0&&activeProducts.length>0&&<p className="muted mt-3 text-sm">No products match. <button type="button" className="font-semibold underline" onClick={()=>setScreen("catalogue")}>Open Product Catalogue</button></p>}</div>
        <div className="rounded-xl border p-3 sm:p-4"><label className="block text-sm">Customer name (optional)<input className="field mt-1 min-h-11" aria-label="Customer name (optional)" value={customerName} onChange={event=>{setCustomerName(event.target.value);clearPdf();}}/></label><label className="mt-3 block text-sm">Customer mobile (optional)<input className="field mt-1 min-h-11" aria-label="Customer phone (optional)" type="tel" value={customerPhone} onChange={event=>{setCustomerPhone(event.target.value);clearPdf();}}/></label>
          <h3 className="mt-4 font-bold">Current invoice</h3>{lines.length?lines.map((line,index)=><div key={line.rowKey} data-testid="quick-invoice-line" className="mt-2 rounded-lg bg-slate-50 p-3"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="font-semibold">{line.name}</p>{line.description&&<p className="text-xs text-slate-600">{line.description}</p>}<p className="text-xs">{line.unit} · {formatLocalCurrency(parseCurrencyMinor(line.unitPrice,currency)||0,currency)} each · {calculation.valid?formatMoney(calculation.lineTotalsMinor[index]||0):"—"}</p></div><button className="min-h-11 px-2 text-sm font-semibold text-red-700 underline" type="button" aria-label={`Remove item ${index+1}`} onClick={()=>{setLines(current=>current.filter(row=>row.rowKey!==line.rowKey));clearPdf();}}>Remove</button></div><div className="mt-2 flex items-center gap-2"><button className="btn-secondary min-h-11 min-w-11" type="button" aria-label={`Decrease quantity for item ${index+1}`} onClick={()=>{const q=Math.max(0.001,Number(line.quantity)-1);updateLine(line.rowKey,{quantity:String(Number(q.toFixed(3)))});}}>−</button><input className="field min-h-11 max-w-28" aria-label={`Quantity for item ${index+1}`} type="number" min="0.001" step="0.001" value={line.quantity} onChange={event=>updateLine(line.rowKey,{quantity:event.target.value})}/><button className="btn-secondary min-h-11 min-w-11" type="button" aria-label={`Increase quantity for item ${index+1}`} onClick={()=>updateLine(line.rowKey,{quantity:String(Number(((Number(line.quantity)||0)+1).toFixed(3)))})}>+</button></div></div>):<p className="muted mt-2 rounded-lg bg-slate-50 p-4 text-sm">Select products from the catalogue to start this bill.</p>}
          <details className="mt-3 rounded-lg border p-3"><summary className="cursor-pointer text-sm font-semibold">Optional details, charges and payment</summary><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-sm">Order / service type<input className="field mt-1" aria-label="Order / service type" value={optional.orderType} onChange={event=>setOptional(v=>({...v,orderType:event.target.value}))}/></label><label className="text-sm">Counter / POS reference<input className="field mt-1" aria-label="Counter / POS reference" value={optional.counterReference} onChange={event=>setOptional(v=>({...v,counterReference:event.target.value}))}/></label><label className="text-sm">Reference number<input className="field mt-1" aria-label="Reference number" value={optional.referenceNumber} onChange={event=>setOptional(v=>({...v,referenceNumber:event.target.value}))}/></label><label className="text-sm sm:col-span-2">Business-specific note<input className="field mt-1" aria-label="Business-specific note" maxLength={120} value={optional.businessNote} onChange={event=>setOptional(v=>({...v,businessNote:event.target.value}))}/></label><label className="text-sm">Discount ({currency})<input className="field mt-1" aria-label="Discount amount" type="number" min="0" step={moneyStep} value={optional.discount} onChange={event=>setOptional(v=>({...v,discount:event.target.value}))}/></label><label className="text-sm">Service charge ({currency})<input className="field mt-1" aria-label="Service charge" type="number" min="0" step={moneyStep} value={optional.serviceCharge} onChange={event=>setOptional(v=>({...v,serviceCharge:event.target.value}))}/></label><label className="text-sm">VAT rate (%)<input className="field mt-1" aria-label="VAT rate" type="number" min="0" max="100" step="0.01" value={optional.vatRate} onChange={event=>setOptional(v=>({...v,vatRate:event.target.value}))}/></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" aria-label="Prices include VAT" checked={optional.vatInclusive} onChange={event=>setOptional(v=>({...v,vatInclusive:event.target.checked}))}/>Prices include VAT</label><label className="text-sm">Payment method<input className="field mt-1" aria-label="Payment method" value={optional.paymentMethod} onChange={event=>setOptional(v=>({...v,paymentMethod:event.target.value}))}/></label><label className="text-sm">Paid amount ({currency})<input className="field mt-1" aria-label="Paid amount" type="number" min="0" step={moneyStep} value={optional.paid} onChange={event=>setOptional(v=>({...v,paid:event.target.value}))}/></label></div><p className="muted mt-2 text-xs">VAT is optional and is a calculation aid only.</p></details>
          <div className="mt-4 rounded-xl bg-emerald-50 p-4"><div className="space-y-1 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{calculation.valid?formatMoney(calculation.totalMinor):"—"}</span></div>{optional.discount.trim()&&<div className="flex justify-between"><span>Discount</span><span>−{formatMoney(optionalTotals.discountMinor)}</span></div>}{optional.vatRate.trim()&&<div className="flex justify-between"><span>VAT ({optional.vatRate}%{optional.vatInclusive?", included":""})</span><span>{formatMoney(optionalTotals.vatMinor)}</span></div>}{optional.serviceCharge.trim()&&<div className="flex justify-between"><span>Service charge</span><span>{formatMoney(optionalTotals.serviceChargeMinor)}</span></div>}</div><div className="mt-2 flex justify-between border-t border-emerald-200 pt-2 text-lg font-extrabold"><span>Net total</span><span>{calculation.valid&&optionalTotals.valid?formatMoney(optionalTotals.grandTotalMinor):"—"}</span></div>{optional.paid.trim()&&optionalTotals.valid&&<div className="mt-1 space-y-1 border-t border-emerald-200 pt-2 text-sm"><div className="flex justify-between"><span>Paid</span><span>{formatMoney(optionalTotals.paidMinor||0)}</span></div><div className="flex justify-between font-semibold"><span>Balance due</span><span>{formatMoney(optionalTotals.dueMinor||0)}</span></div></div>}{calculation.valid&&!optionalTotals.valid&&<p className="mt-2 text-sm text-amber-900">Check the optional amounts, VAT rate, discount and paid amount.</p>}</div>
          <div className="mt-3 flex flex-wrap gap-2"><button className="btn-primary min-h-11" type="button" onClick={()=>void saveDraft()} disabled={busy||!shopProfileValid||!calculation.valid||!optionalTotals.valid}>Save Draft</button><button className="btn-secondary min-h-11" type="button" onClick={()=>void generatePdf()} disabled={busy||!shopProfileValid||!calculation.valid||!optionalTotals.valid}>Generate PDF</button><button className="btn-secondary min-h-11" type="button" onClick={downloadPdf} disabled={!pdfFile||busy}>Download PDF</button><button className="btn-secondary min-h-11" type="button" onClick={()=>void sharePdf()} disabled={!pdfFile||busy}>Share PDF</button></div><p className="muted mt-3 text-xs">Drafting, PDF generation and sharing do not deduct stock. Formal issuance is OFF. If sharing is unavailable, DokanTools provides manual attachment guidance and never sends WhatsApp messages.</p></div>
      </div>
    </section>}

    {screen==="drafts"&&<section className="rounded-2xl border bg-white p-4 shadow-sm sm:p-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-bold">Draft History</h2><p className="muted mt-1 text-sm">{drafts.length} saved drafts. Local and not issued.</p></div><label className="w-full text-sm sm:max-w-xs">Search drafts<input className="field mt-1 min-h-11" aria-label="Search drafts" type="search" value={draftSearch} onChange={event=>setDraftSearch(event.target.value)}/></label></div>{visibleDrafts.length?<div className="mt-3 space-y-2">{visibleDrafts.map(draft=><div key={draft.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"><div><strong>{draft.customer?.name||draft.shop?.name||"Invoice draft"}</strong><p className="text-sm">{draft.lines.length} items · {formatLocalCurrency(draftDisplayTotal(draft),draft.currency||currency)} · Not issued</p></div><div className="flex gap-2"><button className="btn-secondary min-h-11" type="button" onClick={()=>{loadDraft(draft);setScreen("invoice");}}>Reopen</button><button className="btn-secondary min-h-11" type="button" onClick={()=>{duplicateDraft(draft);setScreen("invoice");}}>Duplicate</button><button className="btn-secondary min-h-11" type="button" onClick={()=>void deleteDraft(draft)}>Delete</button></div></div>)}</div>:<p className="muted mt-3">No saved drafts match this search.</p>}</section>}

    {screen==="backup"&&<section className="rounded-2xl border bg-white p-4 shadow-sm sm:p-6"><h2 className="text-xl font-bold">Backup and Restore</h2><p className="muted mt-1 text-sm">Backups contain this local shop, catalogue, drafts and existing inventory records.</p><div className="mt-3 flex flex-wrap gap-2"><button className="btn-secondary min-h-11" type="button" onClick={()=>void exportBackup()} disabled={busy}>Export local backup</button><label className="btn-secondary min-h-11 cursor-pointer">Restore / merge backup<input className="sr-only" type="file" accept="application/json,.json" aria-label="Restore local backup" onChange={event=>{void importBackup(event.currentTarget.files?.[0]);event.currentTarget.value="";}} disabled={busy}/></label></div></section>}
    <datalist id="quick-invoice-units">{["Piece","Plate","Kg","Gram","Litre","Pack","Box","Service","Liter"].map(unit=><option key={unit} value={unit}/>)}</datalist>
  </main>;
}
