"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createDraftMemoPdf } from "@/lib/draft-memo-pdf.mjs";
import { calculateLocalInvoice, invoiceContentFingerprint, validateLocalUnitPrice } from "@/lib/local-first-invoice.mjs";
import { currencyFractionDigits, currencyMinorFactor, formatCurrencyInput, formatLocalCurrency, LOCAL_CURRENCIES, parseCurrencyMinor } from "@/lib/local-currency.mjs";
import { localFirstStore, getOrCreateLocalWorkspace, saveLocalWorkspace } from "@/lib/local-first-store.mjs";
import { backupToDrive, restoreFromDrive, disconnectDrive } from "@/lib/google-drive-backup.mjs";
import { requestGoogleDriveAccessToken } from "@/lib/google-drive-oauth.mjs";
import { sharePdfFile } from "@/lib/pdf-sharing.mjs";
import { formatLocalInvoiceFailure, localInvoiceValidationMessage } from "@/lib/local-invoice-feedback.mjs";
import { removeLocalInvoiceLine } from "@/lib/local-invoice-lines.mjs";
import { calculateLocalProfit, formatInventoryQuantity, suggestSellingPrice } from "@/lib/local-inventory-domain.mjs";

type InvoiceLine = { name: string; quantity: string; unit: string; unitPrice: string; productId?: string; catalogUnitPrice?: string; overrideReason?: string };
type Line = InvoiceLine & { rowKey: number };
type Invoice = { id: string; workspace_id: string; status: "draft"; currency?: string; created_at: string; updated_at: string; revision: number; shop: { name: string; address: string; phone: string }; customer: { name: string; phone: string }; lines: InvoiceLine[]; total_minor: number; pdf_artifact: null };
type Workspace = { id: string; name: string; address?: string; phone?: string; currency?: string; created_at: string; updated_at: string; markupBasisPoints?: number; priceRoundUpMinor?: number };
type Product = { id: string; workspace_id: string; name: string; unit: string; unitPrice: string; updated_at?: string; onHandMilli?: number; inventoryValueMinor?: number; averageUnitCostMinor?: number; lastPurchaseUnitCostMinor?: number | null; hasStockHistory?: boolean };
type PurchaseReceipt = { id: string; workspace_id: string; received_at: string; purchaseTotalMinor: number; directCostTotalMinor: number; directCosts: Array<{id:string;category:string;amountMinor:number}>; lines: Array<{id:string;productId:string;productName:string;unit:string;quantityMilli:number;purchaseUnitCostMinor:number;purchaseAmountMinor:number;allocatedDirectCostMinor:number;landedCostMinor:number}> };
type CompletedSale = { id:string; workspace_id:string; source_draft_id?:string; completed_at:string; status:"completed"; invoice_issued:false; lines:Array<{name:string;productId:string;unit:string;quantityMilli:number;unitPriceMinor:number;lineTotalMinor:number;cogsMinor:number}>; total_minor:number; cogs_minor:number };
type OperatingExpense = { id:string; workspace_id:string; expense_date:string; category:string; description:string; amount_minor:number };

const emptyLine: InvoiceLine = { name: "", quantity: "1", unit: "pc", unitPrice: "" };
const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

export default function LocalInvoicePage() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [currencySelection, setCurrencySelection] = useState("BDT");
  const [currencyLocked, setCurrencyLocked] = useState(false);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [receipts, setReceipts] = useState<PurchaseReceipt[]>([]);
  const [sales, setSales] = useState<CompletedSale[]>([]);
  const [expenses, setExpenses] = useState<OperatingExpense[]>([]);
  const [markupPercent, setMarkupPercent] = useState("30");
  const [roundIncrement, setRoundIncrement] = useState("5");
  const [openingProductId, setOpeningProductId] = useState("");
  const [openingQuantity, setOpeningQuantity] = useState("");
  const [openingUnitCost, setOpeningUnitCost] = useState("");
  const [receiptLines, setReceiptLines] = useState([{ productId: "", quantity: "", unitCost: "" }]);
  const [receiptFreight, setReceiptFreight] = useState("");
  const [receiptHandling, setReceiptHandling] = useState("");
  const [receiptOtherCategory, setReceiptOtherCategory] = useState("");
  const [receiptOtherCost, setReceiptOtherCost] = useState("");
  const [customers, setCustomers] = useState<Array<{ id: string; workspace_id: string; name: string; phone: string }>>([]);
  const [draftId, setDraftId] = useState("");
  const [draftHasSale, setDraftHasSale] = useState(false);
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
  const [newOpeningQuantity, setNewOpeningQuantity] = useState("");
  const [newOpeningCost, setNewOpeningCost] = useState("");
  const [expenseDate, setExpenseDate] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("");
  const [expenseDescription, setExpenseDescription] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [profitFrom, setProfitFrom] = useState("");
  const [profitTo, setProfitTo] = useState("");
  const pendingSaleIdRef = useRef("");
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
  const [unitChoice, setUnitChoice] = useState("Piece");
  const commonUnits = ["Piece", "Box", "Kg", "Liter", "Pack"];

  function beginBusy() {
    busyRef.current = true;
    setBusy(true);
  }

  function finishBusy() {
    busyRef.current = false;
    setBusy(false);
  }

  const currency = currencySelection || workspace?.currency || "BDT";
  const formatMoney = (minor: number) => formatLocalCurrency(minor, currency);
  const fractionDigits = currencyFractionDigits(currency) || 2;
  const moneyStep = fractionDigits === 0 ? "1" : `0.${"0".repeat(Math.max(0, fractionDigits - 1))}1`;
  const calculation = useMemo(() => calculateLocalInvoice(lines, currency), [lines, currency]);
  const hasDraftInput = lines.some(line => line.name.trim() || line.unitPrice.trim());
  const totalLabel = calculation.valid ? formatMoney(calculation.totalMinor) : "—";
  const formatProfitAmount = (minor: number) => minor < 0 ? `-${formatMoney(Math.abs(minor))}` : formatMoney(minor);
  function productSuggestedPrice(product: Product) {
    if (!product.onHandMilli || !product.inventoryValueMinor) return null;
    const markup = Number(markupPercent), increment = Number(roundIncrement);
    if (!Number.isFinite(markup) || markup < 0 || !Number.isFinite(increment) || increment <= 0) return null;
    try { return suggestSellingPrice({ landedUnitCostMinor: product.averageUnitCostMinor || 0, markupBasisPoints: Math.round(markup * 100), roundUpIncrementMinor: Math.max(1, Math.round(increment * currencyMinorFactor(currency))) }); }
    catch { return null; }
  }

  function createLine(line: InvoiceLine = emptyLine): Line {
    lineKeyRef.current += 1;
    return { ...line, rowKey: lineKeyRef.current };
  }

  const reload = useCallback(async (ws: Workspace) => {
    const [savedInvoices, savedProducts, savedCustomers, savedReceipts, savedSales, savedExpenses] = await Promise.all([
      localFirstStore.listInvoices(ws.id),
      localFirstStore.listInventoryProducts(ws.id),
      localFirstStore.listCustomers(ws.id),
      localFirstStore.listPurchaseReceipts(ws.id),
      localFirstStore.listCompletedSales(ws.id),
      localFirstStore.listOperatingExpenses(ws.id),
    ]);
    setInvoices(savedInvoices as Invoice[]);
    setProducts(savedProducts as Product[]);
    setCustomers(savedCustomers as typeof customers);
    setReceipts(savedReceipts as PurchaseReceipt[]);
    setSales(savedSales as CompletedSale[]);
    setExpenses(savedExpenses as OperatingExpense[]);
    setCurrencyLocked(await localFirstStore.isCurrencyChangeLocked(ws.id));
  }, []);

  const profit = useMemo(() => calculateLocalProfit(sales, expenses, { from: profitFrom, to: profitTo }), [sales, expenses, profitFrom, profitTo]);

  useEffect(() => {
    let alive = true;
    const localDate = new Date();
    setExpenseDate(`${localDate.getFullYear()}-${String(localDate.getMonth() + 1).padStart(2, "0")}-${String(localDate.getDate()).padStart(2, "0")}`);
    (async () => {
      try {
        const ws = await getOrCreateLocalWorkspace() as Workspace;
        if (!alive) return;
        setWorkspace(ws);
        setCurrencySelection(ws.currency || "BDT");
        setShopName(ws.name || "");
        setShopAddress(ws.address || "");
        setShopPhone(ws.phone || "");
        setMarkupPercent(String(ws.markupBasisPoints == null ? 30 : ws.markupBasisPoints / 100));
        setRoundIncrement(formatCurrencyInput(ws.priceRoundUpMinor == null ? 500 : ws.priceRoundUpMinor, ws.currency || "BDT"));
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

  function confirmProductPriceOverrides() {
    const overrides = lines.filter(line => line.productId && line.catalogUnitPrice && validateLocalUnitPrice(line.unitPrice, currency).minor !== validateLocalUnitPrice(line.catalogUnitPrice, currency).minor);
    if (!overrides.length) return true;
    if (overrides.some(line => !line.overrideReason?.trim())) {
      setStatus(""); setError("Add a reason for each invoice-line price that differs from the selected catalog price."); return false;
    }
    return window.confirm("This draft contains a product price override. Confirm the override and its recorded reason before continuing?");
  }

  function startNew() {
    setDraftId("");
    setDraftHasSale(false);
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
      const markup = Number(markupPercent);
      const incrementMinor = Math.round(Number(roundIncrement) * currencyMinorFactor(currency));
      if (!Number.isFinite(markup) || markup < 0 || markup > 1000 || !Number.isSafeInteger(incrementMinor) || incrementMinor < 1) throw new Error("INVALID_PRICE_SETTINGS");
      if (currencyLocked && currency !== (workspace.currency || "BDT")) throw new Error("WORKSPACE_CURRENCY_LOCKED");
      const next = { ...workspace, currency, name: shopName.trim(), address: shopAddress.trim(), phone: shopPhone.trim(), markupBasisPoints: Math.round(markup * 100), priceRoundUpMinor: incrementMinor };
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
    if (!confirmProductPriceOverrides()) return;
    beginBusy(); setError(""); setStatus("Saving draft to this browser…");
    let savedLocally = false;
    try {
      const existing = draftId ? await localFirstStore.getInvoice(draftId) as Invoice | null : null;
      const now = new Date().toISOString();
      const updatedWorkspace = { ...workspace, currency, name: shopName.trim(), address: shopAddress.trim(), phone: shopPhone.trim() };
      await saveLocalWorkspace(updatedWorkspace);
      setWorkspace(updatedWorkspace);
      const invoice = {
        id: draftId || crypto.randomUUID(),
        workspace_id: workspace.id,
        currency,
        currency_minor_factor: currencyMinorFactor(currency),
        status: "draft" as const,
        created_at: existing?.created_at || now,
        updated_at: now,
        revision: existing?.revision || 1,
        shop: { name: shopName.trim(), address: shopAddress.trim(), phone: shopPhone.trim() },
        customer: { name: customerName.trim(), phone: customerPhone.trim() },
        lines: lines.map(({ name, quantity, unit, unitPrice, productId, catalogUnitPrice, overrideReason }) => ({ name, quantity, unit, unitPrice, ...(productId ? { productId, catalogUnitPrice: catalogUnitPrice || unitPrice, ...(overrideReason ? { overrideReason: overrideReason.trim() } : {}) } : {}) })),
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
    setDraftHasSale(sales.some(sale => sale.source_draft_id === invoice.id));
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
    const priceCheck = validateLocalUnitPrice(productPrice, currency);
    if (!priceCheck.valid) { setStatus(""); setError(`Unit price must be positive and use up to ${currencyFractionDigits(currency)} decimal places for ${currency}.`); return; }
    const isUpdate = Boolean(productEditId);
    beginBusy(); setError(""); setStatus(isUpdate ? "Updating product…" : "Creating product…");
    let savedLocally = false;
    try {
      const productRecord = { id: productEditId || crypto.randomUUID(), workspace_id: workspace.id,
      name: productName.trim(), unit: productUnit.trim() || "pc", unitPrice: productPrice.trim(), currency };
      if (productEditId) await localFirstStore.updateProduct(productRecord, workspace.id);
      else {
        let openingCostMinor = 0;
        if (newOpeningCost.trim()) {
          const parsedCost = validateLocalUnitPrice(newOpeningCost, currency);
          if (!parsedCost.valid) throw new Error(`Opening stock unit cost must be positive and use up to ${currencyFractionDigits(currency)} decimal places.`);
          openingCostMinor = parsedCost.minor as number;
        }
        if (newOpeningQuantity.trim() && !newOpeningCost.trim()) throw new Error("Enter a purchase or landed unit cost for the opening quantity.");
        if (!newOpeningQuantity.trim() && newOpeningCost.trim()) throw new Error("Enter an opening quantity when providing an opening unit cost.");
        await localFirstStore.createProductWithOpeningStock({ product: productRecord, workspaceId: workspace.id, quantity: newOpeningQuantity, unitCostMinor: openingCostMinor, currency });
      }
      savedLocally = true;
      setProductEditId(""); setProductName(""); setProductUnit("pc"); setUnitChoice("Piece"); setProductPrice(""); setNewOpeningQuantity(""); setNewOpeningCost("");
      await reload(workspace); setError(""); setStatus(isUpdate ? "Product updated locally. Next: add it to a draft or record a purchase." : "Product created locally. Next: record opening stock or add it to a draft.");
    } catch (cause) { setStatus(""); setError(savedLocally
      ? "Product saved locally, but the catalogue could not refresh. Refresh this page to verify it."
      : formatLocalInvoiceFailure("product", cause)); }
    finally { finishBusy(); }
  }

  async function recordOpeningStock() {
    if (busyRef.current) return;
    if (!workspace || !openingProductId || !openingQuantity.trim() || !openingUnitCost.trim()) { setStatus(""); setError("Choose a product and enter a positive opening quantity and unit cost."); return; }
    const cost = validateLocalUnitPrice(openingUnitCost, currency);
    if (!cost.valid) { setStatus(""); setError("Opening unit cost must be positive and use up to the selected currency precision."); return; }
    beginBusy(); setError(""); setStatus("Recording opening stock…");
    try {
      await localFirstStore.recordOpeningStock({ workspaceId: workspace.id, productId: openingProductId, quantity: openingQuantity, unitCostMinor: cost.minor, currency });
      setOpeningQuantity(""); setOpeningUnitCost(""); await reload(workspace); setError(""); setStatus("Opening stock recorded in the local movement ledger.");
    } catch (cause) { setStatus(""); setError(formatLocalInvoiceFailure("openingStock", cause)); }
    finally { finishBusy(); }
  }

  async function recordReceipt() {
    if (busyRef.current) return;
    if (!workspace || receiptLines.some(line => !line.productId || !line.quantity.trim() || !line.unitCost.trim())) { setStatus(""); setError("Choose a product and enter a positive receipt quantity and purchase unit cost for every line."); return; }
    const normalizedLines = [];
    for (const line of receiptLines) {
      const cost = validateLocalUnitPrice(line.unitCost, currency);
      if (!cost.valid) { setStatus(""); setError("Purchase unit cost must be positive and use up to the selected currency precision."); return; }
      normalizedLines.push({ id: crypto.randomUUID(), productId: line.productId, quantity: line.quantity, purchaseUnitCostMinor: cost.minor as number });
    }
    const directCosts: Array<{ id: string; category: string; amountMinor: number }> = [];
    for (const [category, value] of [["Freight", receiptFreight], ["Handling", receiptHandling]]) {
      if (!value.trim()) continue;
      const parsed = validateLocalUnitPrice(value, currency);
      if (!parsed.valid) { setStatus(""); setError(`${category} must be a positive amount with up to the selected currency precision.`); return; }
      directCosts.push({ id: crypto.randomUUID(), category: category.toLowerCase(), amountMinor: parsed.minor as number });
    }
    if (receiptOtherCost.trim() || receiptOtherCategory.trim()) {
      const parsed = validateLocalUnitPrice(receiptOtherCost, currency);
      if (!receiptOtherCategory.trim() || !parsed.valid) { setStatus(""); setError("Enter a category and a positive amount for the other direct inbound cost."); return; }
      directCosts.push({ id: crypto.randomUUID(), category: receiptOtherCategory.trim(), amountMinor: parsed.minor as number });
    }
    beginBusy(); setError(""); setStatus("Recording purchase receipt…");
    try {
      const receipt = await localFirstStore.recordPurchaseReceipt({ workspaceId: workspace.id, lines: normalizedLines, directCosts, currency });
      setReceiptLines([{ productId: "", quantity: "", unitCost: "" }]); setReceiptFreight(""); setReceiptHandling(""); setReceiptOtherCategory(""); setReceiptOtherCost(""); await reload(workspace); setError(""); setStatus(`Purchase receipt recorded. Purchase value ${formatMoney(receipt.purchaseTotalMinor)}, direct costs ${formatMoney(receipt.directCostTotalMinor)}; stock updated locally.`);
    } catch (cause) { setStatus(""); setError(formatLocalInvoiceFailure("purchaseReceipt", cause)); }
    finally { finishBusy(); }
  }

  async function recordCompletedSale() {
    if (busyRef.current) return;
    if (!workspace) { setStatus(""); setError("The local workspace is not ready. Refresh this page and try again."); return; }
    if (!calculation.valid) { setStatus(""); setError("Add a valid invoice line before recording a completed sale."); return; }
    if (draftHasSale) { setStatus(""); setError("A completed sale is already linked to this draft. Start a new draft for another sale."); return; }
    if (lines.some(line => !line.productId)) { setStatus(""); setError("Every completed-sale line must be selected from the tracked product catalogue."); return; }
    if (!confirmProductPriceOverrides()) return;
    if (!window.confirm("Record this sale now? Stock and cost of goods sold will be updated locally. This does not issue an invoice.")) return;
    if (!pendingSaleIdRef.current) pendingSaleIdRef.current = crypto.randomUUID();
    beginBusy(); setError(""); setStatus("Recording completed sale and updating stock…");
    let draftSaved = false;
    let saleRecorded = false;
    try {
      const sourceDraftId = draftId || crypto.randomUUID();
      const existingDraft = await localFirstStore.getInvoice(sourceDraftId) as Invoice | null;
      const now = new Date().toISOString();
      const draft = { id: sourceDraftId, workspace_id: workspace.id, status: "draft" as const,
        created_at: existingDraft?.created_at || now, updated_at: now, revision: existingDraft?.revision || 1,
        currency,
        currency_minor_factor: currencyMinorFactor(currency),
        shop: { name: shopName.trim(), address: shopAddress.trim(), phone: shopPhone.trim() },
        customer: { name: customerName.trim(), phone: customerPhone.trim() },
        lines: lines.map(({ name, quantity, unit, unitPrice, productId, catalogUnitPrice, overrideReason }) => ({ name, quantity, unit, unitPrice, ...(productId ? { productId, catalogUnitPrice: catalogUnitPrice || unitPrice, ...(overrideReason ? { overrideReason: overrideReason.trim() } : {}) } : {}) })),
        total_minor: calculation.totalMinor, pdf_artifact: null };
      await localFirstStore.saveInvoice(draft, workspace.id);
      draftSaved = true;
      setDraftId(sourceDraftId);
      const sale = await localFirstStore.recordCompletedSale({ id: pendingSaleIdRef.current, workspaceId: workspace.id, sourceDraftId, currency, lines: lines.map(({ name, quantity, unit, unitPrice, productId, catalogUnitPrice, overrideReason }) => ({ name, quantity, unit, unitPrice, productId, catalogUnitPrice, overrideReason })) }) as CompletedSale;
      saleRecorded = true;
      pendingSaleIdRef.current = "";
      setDraftHasSale(true);
      await reload(workspace);
      setError(""); setStatus(`Completed sale recorded locally. Revenue ${formatMoney(sale.total_minor)}; COGS ${formatMoney(sale.cogs_minor)}. Invoice issuance remains OFF.`);
    } catch (cause) {
      setStatus("");
      const detail = formatLocalInvoiceFailure("completedSale", cause);
      setError(saleRecorded
        ? "Completed sale was recorded locally, but the workspace view could not refresh. Refresh this page to verify it. Invoice issuance remains OFF."
        : draftSaved ? `Draft saved locally, but the sale was not recorded. ${detail}` : detail);
    }
    finally { finishBusy(); }
  }

  async function recordExpense() {
    if (busyRef.current) return;
    if (!workspace) { setStatus(""); setError("The local workspace is not ready. Refresh this page and try again."); return; }
    const amount = validateLocalUnitPrice(expenseAmount, currency);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expenseDate) || !expenseCategory.trim() || !expenseDescription.trim() || !amount.valid) {
      setStatus(""); setError("Enter an expense date, category, description, and positive amount with up to the selected currency precision."); return;
    }
    beginBusy(); setError(""); setStatus("Saving operating expense locally…");
    try {
      await localFirstStore.recordOperatingExpense({ workspaceId: workspace.id, expenseDate, category: expenseCategory, description: expenseDescription, amountMinor: amount.minor, currency });
      setExpenseCategory(""); setExpenseDescription(""); setExpenseAmount(""); await reload(workspace);
      setError(""); setStatus("Operating expense recorded locally. It is separate from inventory purchase costs.");
    } catch (cause) { setStatus(""); setError(formatLocalInvoiceFailure("operatingExpense", cause)); }
    finally { finishBusy(); }
  }

  function editProduct(product: Product) {
    setProductEditId(product.id); setProductName(product.name); setProductUnit(product.unit); setProductPrice(product.unitPrice);
    setUnitChoice(commonUnits.includes(product.unit) ? product.unit : "Custom");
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
    const line = createLine({ name: product.name, quantity: "1", unit: product.unit, unitPrice: product.unitPrice, productId: product.id, catalogUnitPrice: product.unitPrice });
    invalidatePdf();
    setLines(current => {
      const emptyIndex = current.findIndex(item => !item.name.trim() && !item.unitPrice.trim() && !item.productId);
      if (emptyIndex < 0) return [...current, line];
      return current.map((item, index) => index === emptyIndex ? { ...line, rowKey: item.rowKey } : item);
    });
    setError(""); setStatus(`${product.name} added to the draft. Next: check the quantity and total, then save the draft.`);
  }

  async function generatePdf() {
    if (busyRef.current) return;
    if (!workspace) { setStatus(""); setError("The local workspace is not ready. Refresh this page and try again."); return; }
    if (!calculation.valid) { setStatus(""); setError("Add an item with a valid quantity and unit price before generating the PDF."); return; }
    if (!confirmProductPriceOverrides()) return;
    beginBusy(); setError(""); setStatus("Generating A6 PDF…");
    await new Promise<void>(resolve => window.setTimeout(resolve, 0));
    const snapshot = {
      currency,
      shop: { name: shopName.trim(), address: shopAddress.trim(), phone: shopPhone.trim() },
      customer: { name: customerName.trim(), phone: customerPhone.trim() },
      lines: lines.map((line, index) => ({
        name: line.name,
        quantity: line.quantity,
        unit: line.unit,
        unitPrice: formatMoney(validateLocalUnitPrice(line.unitPrice, currency).minor as number),
        lineTotal: formatMoney(calculation.lineTotalsMinor[index]),
      })),
      totals: {
        subtotal: formatMoney(calculation.totalMinor),
        discount: null,
        tax: null,
        taxLabel: null,
        grandTotal: formatMoney(calculation.totalMinor),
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
      if (fingerprint !== invoiceContentFingerprint({ currency: snapshot.currency, shop: snapshot.shop, customer: snapshot.customer, lines: snapshot.lines, total_minor: calculation.totalMinor })) {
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
      else if (result.reason === "unsupported") { setStatus(""); setError("File sharing is unavailable on this browser or device. Download the PDF, open WhatsApp, choose a chat, attach it as a Document, and select the downloaded PDF. Sending is completed in WhatsApp; DokanTools cannot confirm delivery."); }
      else { setStatus(""); setError("Could not open file sharing. Download the PDF, then attach it manually in WhatsApp or another app. Sending is completed in that app; DokanTools cannot confirm delivery."); }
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

    <nav aria-label="Workspace sections" className="sticky top-0 z-10 -mx-4 mt-4 border-y border-slate-200 bg-white/95 px-4 py-2 backdrop-blur">
      <ul className="flex gap-2 overflow-x-auto pb-1 text-sm">
        {[['shop-setup','Shop Setup'],['products','Products'],['purchases','Purchases'],['sales','Sales'],['expenses','Expenses'],['profit-overview','Profit Overview'],['invoice-drafts','Invoice Drafts'],['backup','Backup']].map(([id,label])=><li key={id}><a className="inline-flex whitespace-nowrap rounded-lg px-3 py-2 font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700" href={`#${id}`}>{label}</a></li>)}
      </ul>
    </nav>
    {products.length===0&&invoices.length===0&&<section className="mt-4 rounded-xl border border-brand-200 bg-brand-50 p-4" aria-label="First-time setup guide"><h2 className="font-bold">First time here? Start with these steps</h2><ol className="mt-2 list-inside list-decimal space-y-1 text-sm"><li>Set your shop name and currency.</li><li>Add a product with its unit and selling price.</li><li>Record opening stock or a purchase receipt.</li><li>Create an invoice draft when you make a sale.</li><li>Export a backup to keep a copy of this browser data.</li></ol><p className="mt-2 text-xs">Your records stay in this browser. Invoice issuance is OFF.</p></section>}

    <section id="shop-setup" className="card mt-5 scroll-mt-28 space-y-3">
      <h2 className="text-lg font-bold">Shop Setup</h2>
      <p className="muted text-sm">Save your shop details and choose one currency before recording purchases, sales or expenses.</p>
        <label className="block text-sm">Workspace currency<select className="field mt-1 max-w-xs" aria-label="Workspace currency" value={currency} onChange={event=>{const nextCurrency=event.target.value;setCurrencySelection(nextCurrency);setRoundIncrement(Number(roundIncrement||5).toFixed(currencyFractionDigits(nextCurrency)));}} disabled={busy||currencyLocked}>{LOCAL_CURRENCIES.map(code=><option key={code} value={code}>{code}</option>)}</select></label>
      {currencyLocked&&<p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">Currency is locked because this workspace has financial records. Changing currency without an explicit conversion can misstate financial history. No currency conversion is available.</p>}
      {!currencyLocked&&<p className="muted text-xs">Choose before creating financial records. Existing BDT data and older backups remain BDT; amounts are never converted.</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm">Shop name<input aria-label="Shop name" className="field mt-1" value={shopName} onChange={e=>{setShopName(e.target.value);invalidatePdf();}} disabled={busy} /></label>
        <label className="text-sm">Address<input aria-label="Shop address" className="field mt-1" value={shopAddress} onChange={e=>{setShopAddress(e.target.value);invalidatePdf();}} disabled={busy} /></label>
        <label className="text-sm">Phone<input aria-label="Shop phone" className="field mt-1" value={shopPhone} onChange={e=>{setShopPhone(e.target.value);invalidatePdf();}} disabled={busy} /></label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Markup on landed cost (%)<input className="field mt-1" type="number" min="0" max="1000" step="0.01" value={markupPercent} onChange={e=>setMarkupPercent(e.target.value)} disabled={busy} /></label>
        <label className="text-sm">Round suggested price up to ({currency})<input className="field mt-1" type="number" min={moneyStep} step={moneyStep} value={roundIncrement} onChange={e=>setRoundIncrement(e.target.value)} disabled={busy} /></label>
      </div>
      <button className="btn-secondary" type="button" onClick={()=>void saveShop()} disabled={busy}>{busy&&status.startsWith("Saving shop profile") ? "Saving…" : "Save shop profile locally"}</button>
    </section>

    <section id="products" className="card mt-5 scroll-mt-28 space-y-3">
        <h2 className="text-lg font-bold">Products</h2>
        <p className="muted text-sm">Track what you sell, the unit you count it in, your chosen selling price and stock cost.</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-4">
            <input className="field sm:col-span-2" aria-label="Product name" placeholder="Product name" value={productName} onChange={e=>setProductName(e.target.value)} disabled={busy} />
            <select className="field" aria-label="Unit of measure" value={commonUnits.includes(unitChoice)?unitChoice:"Custom"} onChange={e=>{const choice=e.target.value;setUnitChoice(choice);if(choice!=="Custom")setProductUnit(choice);}} disabled={busy}><option value="Piece">Piece</option><option value="Box">Box</option><option value="Kg">Kg</option><option value="Liter">Liter</option><option value="Pack">Pack</option><option value="Custom">Keep existing / custom unit</option></select>
            {(!commonUnits.includes(unitChoice)||unitChoice==="Custom")&&<input className="field" aria-label="Custom unit" placeholder="Custom or existing unit" value={productUnit} onChange={e=>{setProductUnit(e.target.value);setUnitChoice("Custom");}} disabled={busy} />}
            {commonUnits.includes(unitChoice)&&<input className="field hidden" aria-label="Custom unit" value={productUnit} readOnly />}
            <input className="field" aria-label="Selling price" type="number" min={moneyStep} step={moneyStep} placeholder={`Chosen selling price (${currency})`} value={productPrice} onChange={e=>setProductPrice(e.target.value)} disabled={busy} />
            {!productEditId&&<><input className="field" aria-label="Opening quantity" placeholder="Opening quantity (optional)" value={newOpeningQuantity} onChange={e=>setNewOpeningQuantity(e.target.value)} disabled={busy}/><input className="field" aria-label="Opening purchase or landed unit cost" type="number" min={moneyStep} step={moneyStep} placeholder={`Opening purchase/landed cost (${currency})`} value={newOpeningCost} onChange={e=>setNewOpeningCost(e.target.value)} disabled={busy}/></>}
        </div>
        <p className="muted text-xs">Unit of measure tells you how stock is counted; quantity is the number of units. Purchase cost is what you paid. Landed cost includes allocated delivery or handling. Your chosen selling price is saved as entered. A suggestion uses markup on landed cost, rounded up; it never replaces your price unless you choose it.</p>
        <div className="flex flex-wrap gap-2"><button className="btn-secondary" type="button" onClick={()=>void saveProduct()} disabled={busy}>{busy&&status.startsWith("Creating product") ? "Saving product…" : busy&&status.startsWith("Updating product") ? "Saving changes…" : productEditId ? "Update product" : "Save product"}</button>{productEditId&&<button className="btn-secondary" type="button" onClick={()=>{setProductEditId("");setProductName("");setProductUnit("pc");setUnitChoice("Piece");setProductPrice("");setError("");setStatus("Product edit cancelled.");}} disabled={busy}>Cancel edit</button>}</div>
        <div className="mt-2 space-y-2">{products.map(p=>{const suggested=productSuggestedPrice(p);return <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-3"><div className="min-w-0"><strong>{p.name}</strong><p className="text-xs">Unit of measure: {p.unit} · Chosen selling price: {formatMoney(parseCurrencyMinor(p.unitPrice, currency) || 0)}</p><p className="text-xs">Stock on hand: {formatInventoryQuantity(p.onHandMilli||0)} {p.unit} · Stock value at landed cost: {formatMoney(p.inventoryValueMinor||0)} · Moving average landed cost per {p.unit}: {formatMoney(p.averageUnitCostMinor||0)}{p.lastPurchaseUnitCostMinor!==null&&p.lastPurchaseUnitCostMinor!==undefined?` · Latest purchase cost per ${p.unit}: ${formatMoney(p.lastPurchaseUnitCostMinor)}`:""}</p>{suggested!==null&&<p className="text-xs">Suggested selling price: {formatMoney(suggested)} (landed cost plus {markupPercent}% markup, rounded up). Your saved price stays unchanged. <button className="underline" type="button" onClick={()=>{setProductEditId(p.id);setProductName(p.name);setProductUnit(p.unit);setUnitChoice(commonUnits.includes(p.unit)?p.unit:"Custom");setProductPrice(formatCurrencyInput(suggested, currency));setStatus("Suggestion copied into the form. Save product to make it your chosen selling price.");setError("");}} disabled={busy}>Choose suggestion</button></p>}</div><div className="flex flex-wrap gap-2"><button className="btn-secondary" type="button" onClick={()=>addProductToInvoice(p)} disabled={busy}>Add to draft</button><button className="btn-secondary" type="button" onClick={()=>editProduct(p)} disabled={busy}>Edit</button><button className="text-red-600" type="button" onClick={()=>void deleteProduct(p.id)} disabled={busy}>Delete</button></div></div>})}{products.length===0&&<p className="muted text-sm">No products yet. Add your first product above.</p>}</div>
    </section>

    <section id="purchases" className="card mt-5 scroll-mt-28 space-y-3">
      <h2 className="text-lg font-bold">Purchases</h2>
      <p className="muted text-sm">Record opening stock or add purchased stock. Delivery and handling costs are shared across receipt items by purchase value.</p>
      <details><summary className="cursor-pointer font-semibold">Opening stock and purchase receipt forms</summary>
          <div className="mt-4 border-t pt-3"><h4 className="font-semibold">Opening stock</h4><p className="muted text-xs">Creates one explicit opening-stock event for a product with no previous stock history.</p><div className="mt-2 grid gap-2 sm:grid-cols-3"><select className="field" aria-label="Opening stock product" value={openingProductId} onChange={e=>setOpeningProductId(e.target.value)} disabled={busy}><option value="">Choose product</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><input className="field" aria-label="Opening stock quantity" placeholder="Quantity" value={openingQuantity} onChange={e=>setOpeningQuantity(e.target.value)} disabled={busy}/><input className="field" aria-label="Opening stock unit cost" type="number" min={moneyStep} step={moneyStep} placeholder={`Unit cost (${currency})`} value={openingUnitCost} onChange={e=>setOpeningUnitCost(e.target.value)} disabled={busy}/></div><button className="btn-secondary mt-2" type="button" onClick={()=>void recordOpeningStock()} disabled={busy}>Record opening stock</button></div>
          <div className="mt-4 border-t pt-3"><h4 className="font-semibold">Purchase receipt</h4><p className="muted text-xs">Direct inbound costs are allocated by each line&apos;s extended purchase value. This creates stock movements and recalculates moving weighted average cost.</p>{receiptLines.map((line,index)=><div key={index} className="mt-2 grid gap-2 sm:grid-cols-4"><select className="field" aria-label={`Receipt product ${index+1}`} value={line.productId} onChange={e=>setReceiptLines(current=>current.map((row,i)=>i===index?{...row,productId:e.target.value}:row))} disabled={busy}><option value="">Choose product</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><input className="field" aria-label={`Receipt quantity ${index+1}`} placeholder="Quantity" value={line.quantity} onChange={e=>setReceiptLines(current=>current.map((row,i)=>i===index?{...row,quantity:e.target.value}:row))} disabled={busy}/><input className="field" aria-label={`Purchase unit cost ${index+1}`} type="number" min={moneyStep} step={moneyStep} placeholder={`Unit cost (${currency})`} value={line.unitCost} onChange={e=>setReceiptLines(current=>current.map((row,i)=>i===index?{...row,unitCost:e.target.value}:row))} disabled={busy}/>{receiptLines.length>1&&<button className="text-red-600" type="button" onClick={()=>setReceiptLines(current=>current.filter((_,i)=>i!==index))} disabled={busy}>Remove receipt line</button>}</div>)}<button className="text-sm underline mt-2" type="button" onClick={()=>setReceiptLines(current=>[...current,{productId:"",quantity:"",unitCost:""}])} disabled={busy}>Add receipt line</button><div className="mt-2 grid gap-2 sm:grid-cols-3"><input className="field" type="number" min={moneyStep} step={moneyStep} aria-label="Receipt freight" placeholder={`Freight (${currency}, optional)`} value={receiptFreight} onChange={e=>setReceiptFreight(e.target.value)} disabled={busy}/><input className="field" type="number" min={moneyStep} step={moneyStep} aria-label="Receipt handling" placeholder={`Handling (${currency}, optional)`} value={receiptHandling} onChange={e=>setReceiptHandling(e.target.value)} disabled={busy}/><input className="field" aria-label="Other direct cost category" placeholder="Other cost category" value={receiptOtherCategory} onChange={e=>setReceiptOtherCategory(e.target.value)} disabled={busy}/><input className="field" type="number" min={moneyStep} step={moneyStep} aria-label="Other direct cost amount" placeholder={`Other direct cost (${currency})`} value={receiptOtherCost} onChange={e=>setReceiptOtherCost(e.target.value)} disabled={busy}/></div><button className="btn-secondary mt-2" type="button" onClick={()=>void recordReceipt()} disabled={busy}>Record purchase receipt</button></div>
          {receipts.length>0&&<div className="mt-4 border-t pt-3"><h4 className="font-semibold">Purchase receipt history</h4><div className="mt-2 space-y-2">{receipts.map(receipt=><details key={receipt.id} className="rounded border p-2"><summary className="cursor-pointer text-sm">{new Date(receipt.received_at).toLocaleString()} · Purchase {formatMoney(receipt.purchaseTotalMinor)} · Direct costs {formatMoney(receipt.directCostTotalMinor)}</summary><div className="mt-2 space-y-2 text-xs"><p>Allocation: proportional to extended purchase value. Direct-cost total reconciles to the receipt pool.</p>{receipt.directCosts.map(cost=><p key={cost.id}>{cost.category}: {formatMoney(cost.amountMinor)}</p>)}{receipt.lines.map(line=><p key={line.id}>{line.productName}: {formatInventoryQuantity(line.quantityMilli)} {line.unit} × {formatMoney(line.purchaseUnitCostMinor)} purchase unit cost = {formatMoney(line.purchaseAmountMinor)} purchase value + {formatMoney(line.allocatedDirectCostMinor)} allocated inbound cost = {formatMoney(line.landedCostMinor)} landed cost</p>)}</div></details>)}</div></div>}
      </details>
    </section>

    <section id="sales" className="card mt-5 scroll-mt-28 space-y-3">
      <h2 className="text-lg font-bold">Sales</h2>
      <p className="muted text-sm">Record a completed sale from an invoice draft after the customer has bought the goods. This updates stock and cost of goods sold; it does not issue an invoice.</p>
      <p>Completed sales: <strong>{sales.length}</strong> · Invoice issuance: <strong>OFF</strong></p>
      {sales.length>0?<div className="space-y-2">{sales.map(sale=><div key={sale.id} className="rounded border p-2 text-sm"><strong>{new Date(sale.completed_at).toLocaleString("en-BD")}</strong><p>Revenue {formatMoney(sale.total_minor)} · COGS {formatMoney(sale.cogs_minor)} · Invoice not issued</p></div>)}</div>:<p className="muted text-sm">No completed sales yet. Create a draft, then record the sale after it happens.</p>}
    </section>

    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <section id="invoice-drafts" className="card scroll-mt-28 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">{draftId ? "Edit invoice draft" : "Invoice Drafts"}</h2><button className="btn-secondary" type="button" onClick={startNew} disabled={busy}>New draft</button></div>
        <p className="muted text-sm">Drafts are saved only in this browser. A saved draft does not change stock or issue an invoice.</p>
        <details><summary className="cursor-pointer font-semibold">Manage saved customers</summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-3"><input className="field" aria-label="Customer catalogue name" placeholder="Customer name" value={customerFormName} onChange={e=>setCustomerFormName(e.target.value)} disabled={busy} /><input className="field" aria-label="Customer catalogue phone" placeholder="Phone (optional)" value={customerFormPhone} onChange={e=>setCustomerFormPhone(e.target.value)} disabled={busy} /><button className="btn-secondary" type="button" onClick={()=>void saveCustomer()} disabled={busy}>{busy&&status.startsWith("Creating customer") ? "Creating…" : busy&&status.startsWith("Updating customer") ? "Updating…" : customerEditId ? "Update Customer" : "Create Customer"}</button></div>
          {customerEditId&&<button className="text-sm underline" type="button" onClick={()=>{setCustomerEditId("");setCustomerFormName("");setCustomerFormPhone("");setError("");setStatus("Customer edit cancelled.");}} disabled={busy}>Cancel edit</button>}
          {customers.length>0&&<div className="mt-2 space-y-2">{customers.map(c=><div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-2"><div><strong>{c.name}</strong><p className="text-xs">{c.phone || "No phone"}</p></div><div className="flex gap-2"><button className="btn-secondary" type="button" onClick={()=>selectCustomer(c.id)} disabled={busy}>Use</button><button className="btn-secondary" type="button" onClick={()=>editCustomer(c)} disabled={busy}>Edit</button><button className="text-red-600" type="button" onClick={()=>void deleteCustomer(c.id)} disabled={busy}>Delete</button></div></div>)}</div>}
        </details>
        <label className="text-sm">Customer name<input className="field mt-1" value={customerName} onChange={e=>{setCustomerName(e.target.value);invalidatePdf();}} disabled={busy} /></label>
        <label className="text-sm">Customer phone<input className="field mt-1" value={customerPhone} onChange={e=>{setCustomerPhone(e.target.value);invalidatePdf();}} disabled={busy} /></label>
        <div className="border-t pt-3"><h3 className="font-semibold">Invoice lines</h3><button className="btn-secondary mt-2" type="button" onClick={()=>{const line=createLine();invalidatePdf();setLines(current=>[...current,line]);setError("");setStatus("Invoice line added.");}} disabled={busy}>+ Line</button>
          {lines.map((line,index)=><div key={line.rowKey} data-testid="local-invoice-line" className="mt-3 rounded-lg border p-3 space-y-2">
            <div className="grid gap-2 sm:grid-cols-2"><label className="text-sm">Item<input className="field mt-1" value={line.name} onChange={e=>updateLine(line.rowKey,"name",e.target.value)} disabled={busy} /></label><label className="text-sm">Unit<input className="field mt-1" value={line.unit} onChange={e=>updateLine(line.rowKey,"unit",e.target.value)} disabled={busy} /></label></div>
            <div className="grid grid-cols-2 gap-2"><label className="text-sm">Quantity<input className="field mt-1" type="number" min="0.001" step="0.001" value={line.quantity} onChange={e=>updateLine(line.rowKey,"quantity",e.target.value)} disabled={busy} /></label><label className="text-sm">Unit price ({currency})<input className="field mt-1" type="number" min={moneyStep} step={moneyStep} value={line.unitPrice} onChange={e=>updateLine(line.rowKey,"unitPrice",e.target.value)} disabled={busy} /></label></div>
            {line.productId&&validateLocalUnitPrice(line.unitPrice, currency).minor!==validateLocalUnitPrice(line.catalogUnitPrice, currency).minor&&<label className="block text-sm">Price override reason<input className="field mt-1" value={line.overrideReason||""} onChange={e=>updateLine(line.rowKey,"overrideReason",e.target.value)} placeholder="Why does this line differ from the catalog price?" disabled={busy}/></label>}
            <div className="flex items-center justify-between text-sm"><span>Line total: {calculation.valid?formatMoney(calculation.lineTotalsMinor[index]):"—"}</span>{lines.length>1&&<button className="text-red-600" type="button" onClick={()=>{invalidatePdf();setLines(current=>removeLocalInvoiceLine(current,line.rowKey));setError("");setStatus("Invoice line removed.");}} disabled={busy}>Remove</button>}</div>
          </div>)}
        </div>
        <div className="rounded-xl bg-slate-50 p-4"><div className="flex justify-between font-bold text-lg"><span>Total</span><span>{totalLabel}</span></div>{!calculation.valid&&hasDraftInput&&<p className="mt-1 text-sm text-amber-800" role="status" aria-live="polite">{localInvoiceValidationMessage(calculation.reason)}</p>}</div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" type="button" onClick={()=>void saveDraft()} disabled={busy} aria-busy={busy&&status.startsWith("Saving draft")}>{busy&&status.startsWith("Saving draft") ? "Saving draft…" : "Save draft locally"}</button>
          <button className="btn-secondary" type="button" onClick={()=>void generatePdf()} disabled={busy}>{busy&&status.startsWith("Generating A6 PDF") ? "Generating…" : "Generate A6 PDF"}</button>
          <button className="btn-secondary" type="button" onClick={downloadPdf} disabled={!pdfFile||busy}>Download PDF</button>
          <button className="btn-secondary" type="button" onClick={()=>void sharePdf()} disabled={!pdfFile||busy}>{busy&&status.startsWith("Opening the device share") ? "Opening…" : "Share PDF"}</button>
        </div>
        {pdfFile&&<p className="muted text-xs">If file sharing is unavailable, download the PDF and attach it as a Document in WhatsApp. DokanTools cannot confirm that a message or attachment was sent or delivered.</p>}
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm"><p className="font-semibold">Completed sale is a separate stock action.</p><p>Saving or editing this draft never changes stock. Record a sale only after goods are sold; this saves the draft snapshot, updates stock and COGS locally, and does not issue an invoice.</p><button className="btn-primary mt-3" type="button" onClick={()=>void recordCompletedSale()} disabled={busy||!calculation.valid||draftHasSale}>{busy&&status.startsWith("Recording completed sale")?"Recording sale…":draftHasSale?"Sale already recorded for this draft":"Record completed sale"}</button></div>
        {!pdfFile&&<p className="muted text-xs">PDF is not stored as a stale artifact. Generate again after any content change.</p>}
      </section>

      <section className="card scroll-mt-28">
        <h2 className="text-lg font-bold">Saved drafts ({invoices.length})</h2>
        <p className="muted mt-1 text-sm">Drafts are stored in this browser profile&apos;s IndexedDB. Browser data may be cleared; export/Drive backup is essential.</p>
        <div className="mt-3 space-y-2">{invoices.map(invoice=><div key={invoice.id} className="rounded-lg border p-3">
          <div className="flex flex-wrap justify-between gap-2"><div><strong>{invoice.customer.name || "Walk-in customer"}</strong><p className="muted text-xs">{invoice.lines.length} lines · {new Date(invoice.updated_at).toLocaleString()}</p><p className="font-semibold">{formatMoney(invoice.total_minor)}</p></div><div className="flex gap-2"><button className="btn-secondary" type="button" onClick={()=>editDraft(invoice)} disabled={busy}>Edit</button><button className="text-red-600" type="button" onClick={()=>void deleteDraft(invoice.id)} disabled={busy}>Delete</button></div></div>
        </div>)}{invoices.length===0&&<p className="muted">No local drafts yet.</p>}</div>
      </section>
    </div>

    <section id="expenses" className="card mt-5 scroll-mt-28 space-y-3">
      <h2 className="text-lg font-bold">Expenses</h2>
      <p className="muted text-sm">Record day-to-day costs such as rent or utilities. Product purchases and delivery costs belong in Purchases.</p>
      <details><summary className="cursor-pointer font-semibold">Record an operating expense</summary>
      <p className="muted text-sm">Gross profit = completed-sale revenue − weighted-average COGS. Net profit = gross profit − operating expenses for the selected date range. Product purchases and direct inbound costs enter inventory cost and COGS; they are not operating expenses.</p>
      <div className="grid gap-2 sm:grid-cols-4"><label className="text-sm">Date<input className="field mt-1" type="date" value={expenseDate} onChange={e=>setExpenseDate(e.target.value)} disabled={busy}/></label><label className="text-sm">Category<input className="field mt-1" placeholder="Rent, utilities, etc." value={expenseCategory} onChange={e=>setExpenseCategory(e.target.value)} disabled={busy}/></label><label className="text-sm">Description<input className="field mt-1" value={expenseDescription} onChange={e=>setExpenseDescription(e.target.value)} disabled={busy}/></label><label className="text-sm">Amount ({currency})<input className="field mt-1" type="number" min={moneyStep} step={moneyStep} value={expenseAmount} onChange={e=>setExpenseAmount(e.target.value)} disabled={busy}/></label></div>
      <button className="btn-secondary" type="button" onClick={()=>void recordExpense()} disabled={busy}>{busy&&status.startsWith("Saving operating expense")?"Saving…":"Record operating expense"}</button>
      </details>
    </section>

    <section id="profit-overview" className="card mt-5 scroll-mt-28 space-y-3">
      <h2 className="text-lg font-bold">Profit Overview</h2>
      <p className="muted text-sm">Gross profit = completed-sale revenue − cost of goods sold (COGS). Net profit = gross profit − operating expenses.</p>
      <div className="grid gap-2 sm:grid-cols-2"><label className="text-sm">Profit period from<input className="field mt-1" type="date" value={profitFrom} onChange={e=>setProfitFrom(e.target.value)}/></label><label className="text-sm">Profit period through<input className="field mt-1" type="date" value={profitTo} onChange={e=>setProfitTo(e.target.value)}/></label></div>
      <div className="grid gap-2 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-2"><p>Completed-sale revenue: <strong>{formatMoney(profit.revenueMinor)}</strong></p><p>COGS: <strong>{formatMoney(profit.cogsMinor)}</strong></p><p>Gross profit (revenue − COGS): <strong>{formatProfitAmount(profit.grossProfitMinor)}</strong></p><p>Operating expenses: <strong>{formatMoney(profit.operatingExpensesMinor)}</strong></p><p className="sm:col-span-2">Net profit (gross profit − operating expenses): <strong>{formatProfitAmount(profit.netProfitMinor)}</strong></p></div>
      {expenses.length>0&&<div className="space-y-1">{expenses.map(expense=><p key={expense.id} className="rounded border p-2 text-sm">{expense.expense_date} · {expense.category} · {expense.description} · {formatMoney(expense.amount_minor)}</p>)}</div>}
      <h3 className="font-semibold">Completed sales ({sales.length})</h3>
      {sales.length>0?<div className="space-y-2">{sales.map(sale=><div key={sale.id} className="rounded border p-2 text-sm"><strong>{new Date(sale.completed_at).toLocaleString("en-BD")}</strong><p>Revenue {formatMoney(sale.total_minor)} · COGS {formatMoney(sale.cogs_minor)} · Invoice not issued</p></div>)}</div>:<p className="muted text-sm">No completed sales have been recorded.</p>}
    </section>

    <section id="backup" className="card mt-5 scroll-mt-28 space-y-3">
      <h2 className="text-lg font-bold">Backup</h2>
      <p className="muted text-sm">Google Drive backup uses the minimal appDataFolder scope. Access token stays in memory and is not saved in IndexedDB or backup files. Drive quota/rate limits apply; retry/backoff is built into the client.</p>
      {clientId
        ? <div className="flex flex-wrap gap-2"><button className="btn-primary" type="button" onClick={()=>void backupDrive()} disabled={busy}>Backup to my Google Drive</button><button className="btn-secondary" type="button" onClick={()=>void restoreDrive()} disabled={busy}>Restore latest Drive backup</button>{driveConnected&&<button className="btn-secondary" type="button" onClick={()=>void disconnectGoogleDrive()} disabled={busy}>Disconnect Drive</button>}</div>
        : <p className="text-sm text-amber-800">Google OAuth client ID is not configured. Drive integration requires NEXT_PUBLIC_GOOGLE_CLIENT_ID and an authorized web origin. Local export/import works without it.</p>}
      <div className="flex flex-wrap gap-2"><button className="btn-secondary" type="button" onClick={()=>void exportBackupFile()} disabled={busy}>{busy&&status.startsWith("Preparing local JSON backup") ? "Preparing…" : "Export local JSON backup"}</button><label className={`btn-secondary ${busy ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>Import / merge backup<input aria-label="Import / merge backup file" className="sr-only" type="file" accept="application/json,.json" disabled={busy} onChange={e=>{void importBackupFile(e.target.files?.[0]);e.currentTarget.value="";}} /></label></div>
      <p className="muted text-xs">Drive restore merges by record ID and preserves local records. Disconnecting Drive does not delete local data. A separate browser profile is the customer isolation boundary; do not share a browser profile for confidential multi-user work.</p>
  </section>
  </main>;
}
