"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import RatePicker from "@/components/RatePicker";
import { NonEnglishTextError } from "@/lib/draft-memo-pdf.mjs";
import { createInvoicePdf, InvoiceOverflowError, PAPER_IDS, PAPER_SIZES, normalizePaper, type PaperId } from "@/lib/invoice-slip-pdf.mjs";
import { logoMessageBn, validateStoredLogo } from "@/lib/shop-logo.mjs";
import { normalizeLogoInBrowser } from "@/lib/shop-logo-canvas";
import { buildInvoicePdfData, computeInvoiceBilling, findEnglishProblems, PAYMENT_METHODS, paymentMethodById, SERVICE_CHARGE_QUICK, VAT_QUICK, parseRate } from "@/lib/billing.mjs";
import { isOrderable, normalizeMenuItem, planRestoreDefaults, seedRecordsFromPresets, validateMenuItem } from "@/lib/menu.mjs";
import { formatLocalBDT } from "@/lib/local-first-invoice.mjs";
import { localFirstStore, getOrCreateLocalWorkspace, saveLocalWorkspace } from "@/lib/local-first-store.mjs";
import { englishNameFor, englishUnitFor, FOOD_CATALOGUE, SHOP_TYPES } from "@/lib/product-presets";
import { validateGoogleMapsUrl } from "@/lib/shop-branding.mjs";
import { backupToDrive, restoreFromDrive, disconnectDrive } from "@/lib/google-drive-backup.mjs";
import { requestGoogleDriveAccessToken } from "@/lib/google-drive-oauth.mjs";
import { sharePdfFile } from "@/lib/pdf-sharing.mjs";
import { getNativeBridge, savePdfNative, sharePdfNative } from "@/lib/native-pdf.mjs";

// Shopkeeper UI is Bangla; the invoice PDF is English only (see draft-memo-pdf.mjs).
type Line = { name: string; englishName: string; englishAuto?: boolean; quantity: string; unit: string; englishUnit: string; unitPrice: string };
type Invoice = {
  id: string; workspace_id: string; status: "draft"; created_at: string; updated_at: string; revision: number;
  shop: { name: string; address: string; phone: string }; customer: { name: string; phone: string }; lines: Line[]; total_minor: number; pdf_artifact: null;
  invoice_number?: string; billing?: { service_rate: string; vat_rate: string; discount: string; tax_id: string }; payment?: { method: string; txn_id: string; paid: string };
};
type Workspace = { id: string; name: string; address?: string; phone?: string; shop_type?: string; tax_id?: string; map_link?: string; service_default?: string; logo_data_url?: string; paper_size?: string; created_at: string; updated_at: string };
type MenuItem = { id: string; workspace_id: string; name: string; english_name?: string; unit: string; english_unit?: string; unitPrice: string; needs_price?: boolean; active?: boolean; preset_key?: string; updated_at?: string };
type MenuForm = { id: string; name: string; english_name: string; english_auto: boolean; unit: string; english_unit: string; unitPrice: string };

const emptyLine: Line = { name: "", englishName: "", quantity: "1", unit: "", englishUnit: "", unitPrice: "" };
const emptyMenuForm: MenuForm = { id: "", name: "", english_name: "", english_auto: false, unit: "", english_unit: "", unitPrice: "" };
const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
const NO_BIN_HINT = "ভ্যাট নিবন্ধিত হলে BIN দিন; নিবন্ধন না থাকলে ০% রাখুন";

const billingErrors: Record<string, string> = {
  INVALID_SERVICE_CHARGE_RATE: "সার্ভিস চার্জ ০ থেকে ৩০ এর মধ্যে হতে হবে (সর্বোচ্চ দুই দশমিক)।",
  INVALID_TAX_RATE: "ভ্যাটের হার ০ থেকে ১০০ এর মধ্যে হতে হবে (সর্বোচ্চ দুই দশমিক)।",
  VAT_REQUIRES_BIN: NO_BIN_HINT,
  INVALID_UNIT_PRICE: "প্রতিটি পণ্যের একক দাম শূন্যের বেশি হতে হবে।",
  INVALID_QUANTITY: "পরিমাণ শূন্যের বেশি হতে হবে (সর্বোচ্চ তিন দশমিক)।",
  INVALID_DISCOUNT: "ছাড়ের পরিমাণ সঠিক সংখ্যা হতে হবে (সর্বোচ্চ দুই দশমিক)।",
  DISCOUNT_EXCEEDS_SUBTOTAL: "ছাড় মোট দামের চেয়ে বেশি হতে পারবে না।",
  DISCOUNT_MUST_BE_LESS_THAN_SUBTOTAL: "ছাড় মোট দামের সমান হতে পারবে না।",
  INVALID_PAID_AMOUNT: "পরিশোধিত টাকা সঠিক সংখ্যা হতে হবে।",
  PAID_EXCEEDS_GRAND_TOTAL: "পরিশোধিত টাকা সর্বমোট বিলের চেয়ে বেশি হতে পারবে না।",
  EMPTY_DRAFT: "অন্তত একটি পণ্য যোগ করুন।",
  INVALID_PRODUCT: "পণ্যের নাম ও দাম সঠিকভাবে দিন।",
  TOTAL_OVERFLOW: "বিলের অঙ্ক অত্যন্ত বড়।",
  LINE_OVERFLOW: "একটি লাইনের অঙ্ক অত্যন্ত বড়।",
};
const menuErrors: Record<string, string> = {
  NAME_REQUIRED: "পণ্যের নাম (বাংলা) লিখুন।",
  ENGLISH_NAME_REQUIRED: "ইংরেজি নাম লিখুন — ইনভয়েসে ইংরেজি নাম ছাপা হয়।",
  ENGLISH_NAME_NOT_ENGLISH: "ইংরেজি নাম ইংরেজি অক্ষরে লিখুন।",
  UNIT_REQUIRED: "ইউনিট লিখুন (যেমন প্লেট)।",
  ENGLISH_UNIT_REQUIRED: "ইংরেজি ইউনিট লিখুন (যেমন plate)।",
  ENGLISH_UNIT_NOT_ENGLISH: "ইংরেজি ইউনিট ইংরেজি অক্ষরে লিখুন।",
  INVALID_PRICE: "দাম শূন্যের বেশি হতে হবে (সর্বোচ্চ দুই দশমিক)।",
};
const suggestUnit = (unit: string) => englishUnitFor(unit) || (/^[\x20-\x7E]+$/.test(unit.trim()) ? unit.trim() : "");

export default function LocalInvoicePage() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; workspace_id: string; name: string; phone: string }>>([]);
  const [draftId, setDraftId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [shopName, setShopName] = useState("");
  const [shopAddress, setShopAddress] = useState("");
  const [shopPhone, setShopPhone] = useState("");
  const [shopType, setShopType] = useState("");
  const [shopTaxId, setShopTaxId] = useState("");
  const [shopMapLink, setShopMapLink] = useState("");
  const [serviceDefault, setServiceDefault] = useState("0");
  const [logoDataUrl, setLogoDataUrl] = useState("");
  const [paper, setPaper] = useState<PaperId>("slip80");
  const [logoError, setLogoError] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [lines, setLines] = useState<Line[]>([{ ...emptyLine }]);
  const [discount, setDiscount] = useState("");
  const [serviceRate, setServiceRate] = useState("0");
  const [vatRate, setVatRate] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [txnId, setTxnId] = useState("");
  const [paid, setPaid] = useState("");
  const [menuForm, setMenuForm] = useState<MenuForm>({ ...emptyMenuForm });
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
  const generating = useRef(false);

  const hasBin = shopTaxId.trim() !== "";
  const method = paymentMethodById(paymentMethod);
  const billing = useMemo(() => computeInvoiceBilling({ lines, discount, serviceRate, vatRate: hasBin ? vatRate : "0", taxId: shopTaxId, paymentMethod, paid }),
    [lines, discount, serviceRate, vatRate, hasBin, shopTaxId, paymentMethod, paid]);
  const ok = billing.valid ? (billing as Extract<typeof billing, { calc: unknown }>) : null;
  const totalLabel = ok ? formatLocalBDT(ok.calc.grandTotalMinor) : "—";
  const englishProblems = useMemo(() => findEnglishProblems({
    shop: { name: shopName, address: shopAddress, phone: shopPhone }, customerName, lines, txnId, taxId: Number(vatRate) > 0 ? shopTaxId : "",
  }), [shopName, shopAddress, shopPhone, customerName, lines, txnId, vatRate, shopTaxId]);
  const shopNameMissing = shopName.trim() === "";
  const canGenerate = billing.valid && englishProblems.length === 0 && !shopNameMissing && !busy;

  const reload = useCallback(async (ws: Workspace) => {
    const [savedInvoices, savedProducts, savedCustomers] = await Promise.all([
      localFirstStore.listInvoices(ws.id), localFirstStore.listProducts(ws.id), localFirstStore.listCustomers(ws.id),
    ]);
    setInvoices(savedInvoices as Invoice[]);
    setMenu((savedProducts as MenuItem[]).sort((a, b) => a.name.localeCompare(b.name, "bn")));
    setCustomers(savedCustomers as typeof customers);
  }, []);

  const applyWorkspace = useCallback((ws: Workspace) => {
    setWorkspace(ws);
    setShopName(ws.name === "My shop" ? "" : ws.name || "");
    setShopAddress(ws.address || ""); setShopPhone(ws.phone || "");
    setShopType(ws.shop_type || ""); setShopTaxId(ws.tax_id || ""); setShopMapLink(ws.map_link || "");
    const def = ws.service_default && parseRate(ws.service_default, 30) ? String(Number(ws.service_default)) : "0";
    setServiceDefault(def);
    setLogoDataUrl(ws.logo_data_url && validateStoredLogo(ws.logo_data_url).ok ? ws.logo_data_url : "");
    setPaper(normalizePaper(ws.paper_size));
    return def;
  }, []);

  const seedFoodMenu = useCallback(async (ws: Workspace) => {
    if (ws.shop_type !== "food") return false;
    return localFirstStore.seedMenuOnce(ws.id, seedRecordsFromPresets(ws.id, FOOD_CATALOGUE));
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const ws = await getOrCreateLocalWorkspace() as Workspace;
        if (!alive) return;
        const def = applyWorkspace(ws);
        setServiceRate(def);
        await seedFoodMenu(ws);
        await reload(ws);
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : "LOCAL_STORAGE_UNAVAILABLE");
      }
    })();
    return () => { alive = false; };
  }, [reload, applyWorkspace, seedFoodMenu]);

  function invalidatePdf() { setPdfFile(null); setStatus(""); }

  function updateLine(index: number, field: keyof Line, value: string) {
    invalidatePdf();
    setLines(current => current.map((line, i) => {
      if (i !== index) return line;
      const next = { ...line, [field]: value };
      // English name / unit are auto-filled from the presets until the owner types their own.
      if (field === "name" && (line.englishAuto || !line.englishName)) {
        const suggestion = englishNameFor(value, shopType || undefined);
        next.englishName = suggestion || ""; next.englishAuto = Boolean(suggestion);
      }
      if (field === "englishName") next.englishAuto = false;
      if (field === "unit" && !line.englishUnit.trim()) next.englishUnit = suggestUnit(value);
      return next;
    }));
  }

  function startNew() {
    setDraftId(""); setInvoiceNumber(""); setCustomerName(""); setCustomerPhone("");
    setLines([{ ...emptyLine }]); setDiscount(""); setServiceRate(serviceDefault); setVatRate("0");
    setPaymentMethod("cash"); setTxnId(""); setPaid("");
    invalidatePdf(); setError(""); setStatus("নতুন ড্রাফট শুরু হয়েছে।");
  }

  function shopSnapshot() { return { name: shopName.trim(), address: shopAddress.trim(), phone: shopPhone.trim() }; }
  function workspaceFromForm(): Workspace {
    return { ...workspace!, name: shopName.trim(), address: shopAddress.trim(), phone: shopPhone.trim(), shop_type: shopType, tax_id: shopTaxId.trim(), map_link: shopMapLink.trim(), service_default: serviceDefault, logo_data_url: logoDataUrl || undefined, paper_size: paper };
  }

  async function saveShop() {
    if (!workspace) return;
    if (shopMapLink.trim() && !validateGoogleMapsUrl(shopMapLink)) { setError("গুগল ম্যাপ লিংকটি সঠিক নয়। maps.google.com বা maps.app.goo.gl লিংক দিন, অথবা ঘরটি খালি রাখুন।"); return; }
    setError("");
    try {
      const next = workspaceFromForm();
      await saveLocalWorkspace(next);
      const seeded = await seedFoodMenu(next);
      setWorkspace(next);
      await reload(next);
      setStatus(seeded ? "দোকানের তথ্য সংরক্ষিত হয়েছে। খাবারের ডিফল্ট মেনু যোগ হয়েছে — প্রতিটি আইটেমের দাম দিন।" : "দোকানের তথ্য এই ডিভাইসে সংরক্ষিত হয়েছে।");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "SHOP_SAVE_FAILED"); }
  }

  async function makeServiceDefault() {
    const parsed = parseRate(serviceRate, 30);
    if (!workspace || parsed === null) return;
    const next = { ...workspaceFromForm(), service_default: String(Number(parsed)) };
    await saveLocalWorkspace(next);
    setWorkspace(next); setServiceDefault(next.service_default!);
    setStatus(`সার্ভিস চার্জ ${next.service_default}% দোকানের ডিফল্ট হিসেবে সংরক্ষিত হয়েছে।`);
  }

  async function uploadLogo(file?: File) {
    if (!workspace || !file) return;
    setLogoError(""); setError("");
    try {
      const result = await normalizeLogoInBrowser(file);
      if (!result.ok) { setLogoError(logoMessageBn(result.reason)); return; }
      const next = { ...workspaceFromForm(), logo_data_url: result.dataUrl };
      await saveLocalWorkspace(next);
      setWorkspace(next); setLogoDataUrl(result.dataUrl); invalidatePdf();
      setStatus(`লোগো সংরক্ষিত হয়েছে (${result.width}×${result.height} px, ${Math.round(result.bytes / 1024)} KB)। এখন থেকে প্রতিটি ইনভয়েসে স্বয়ংক্রিয়ভাবে ছাপা হবে।`);
    } catch (cause) { setLogoError(logoMessageBn(cause instanceof Error ? cause.message : "")); }
  }
  async function removeLogo() {
    if (!workspace || !window.confirm("লোগো মুছবেন? পরের ইনভয়েসে আর লোগো ছাপা হবে না।")) return;
    const next = { ...workspaceFromForm(), logo_data_url: undefined };
    await saveLocalWorkspace(next);
    setWorkspace(next); setLogoDataUrl(""); setLogoError(""); invalidatePdf();
    setStatus("লোগো মুছে ফেলা হয়েছে।");
  }
  async function choosePaper(id: string) {
    const next = normalizePaper(id);
    setPaper(next); invalidatePdf();
    if (!workspace) return;
    try { await saveLocalWorkspace({ ...workspaceFromForm(), paper_size: next }); setWorkspace(w => (w ? { ...w, paper_size: next } : w)); setStatus(`কাগজের মাপ "${PAPER_SIZES[next].bn}" দোকানের ডিফল্ট হিসেবে সংরক্ষিত হয়েছে।`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "SHOP_SAVE_FAILED"); }
  }

  /** Persists the current form as a draft (revision-safe; keeps any invoice number already assigned). */
  async function persistDraft(): Promise<Invoice> {
    if (!workspace || !ok) throw new Error("INVALID_DRAFT");
    const existing = draftId ? await localFirstStore.getInvoice(draftId) as Invoice | null : null;
    const now = new Date().toISOString();
    const updatedWorkspace = workspaceFromForm();
    await saveLocalWorkspace(updatedWorkspace);
    setWorkspace(updatedWorkspace);
    const invoice = {
      id: draftId || crypto.randomUUID(), workspace_id: workspace.id, status: "draft" as const,
      created_at: existing?.created_at || now, updated_at: now, revision: existing?.revision || 1,
      shop: shopSnapshot(), customer: { name: customerName.trim(), phone: customerPhone.trim() },
      // Each line is a full copy (names, units, price): later menu edits or deletions never change a saved invoice.
      lines: lines.map(({ englishAuto, ...line }) => { void englishAuto; return line; }),
      total_minor: ok.calc.grandTotalMinor,
      billing: { service_rate: ok.serviceRate, vat_rate: ok.vatRate, discount: discount.trim(), tax_id: Number(ok.vatRate) > 0 ? ok.taxId : "" },
      payment: { method: paymentMethod, txn_id: txnId.trim(), paid: paid.trim() },
      pdf_artifact: null,
    };
    await localFirstStore.saveInvoice(invoice, workspace.id);
    setDraftId(invoice.id);
    return invoice as Invoice;
  }

  async function saveDraft() {
    if (!workspace || !billing.valid) return;
    setBusy(true); setError("");
    try {
      await persistDraft();
      await reload(workspace);
      invalidatePdf();
      setStatus("ড্রাফট এই ডিভাইসে (IndexedDB) সংরক্ষিত হয়েছে। ইনভয়েস ইস্যু বন্ধ আছে।");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "LOCAL_DRAFT_SAVE_FAILED"); }
    finally { setBusy(false); }
  }

  function editDraft(invoice: Invoice) {
    setDraftId(invoice.id); setInvoiceNumber(invoice.invoice_number || "");
    setShopName(invoice.shop.name || ""); setShopAddress(invoice.shop.address || ""); setShopPhone(invoice.shop.phone || "");
    setCustomerName(invoice.customer.name || ""); setCustomerPhone(invoice.customer.phone || "");
    setLines(invoice.lines.map(line => ({ ...line, englishName: line.englishName || "", englishUnit: line.englishUnit || "" })));
    setDiscount(invoice.billing?.discount || ""); setServiceRate(invoice.billing?.service_rate ? String(Number(invoice.billing.service_rate)) : "0");
    setVatRate(invoice.billing?.vat_rate ? String(Number(invoice.billing.vat_rate)) : "0");
    setPaymentMethod(invoice.payment?.method || "cash"); setTxnId(invoice.payment?.txn_id || ""); setPaid(invoice.payment?.paid || "");
    invalidatePdf(); setError(""); setStatus("ড্রাফট লোড হয়েছে। পরিবর্তন এই ডিভাইসে সংরক্ষিত হবে।");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteDraft(id: string) {
    if (!workspace || !window.confirm("এই ড্রাফট মুছবেন? ব্যাকআপ না থাকলে ফেরত পাওয়া যাবে না।")) return;
    await localFirstStore.deleteInvoice(id, workspace.id);
    if (draftId === id) startNew();
    await reload(workspace);
    setStatus("ড্রাফট মুছে ফেলা হয়েছে।");
  }

  // ---- menu (editable; seeded once for food shops)
  function menuFormName(value: string) {
    setMenuForm(f => {
      const next = { ...f, name: value };
      if (f.english_auto || !f.english_name) { const s = englishNameFor(value, shopType || undefined); next.english_name = s || ""; next.english_auto = Boolean(s); }
      return next;
    });
  }
  async function saveMenuItem() {
    if (!workspace) return;
    const existing = menu.find(m => m.id === menuForm.id);
    const candidate = normalizeMenuItem({ ...(existing || {}), id: menuForm.id || crypto.randomUUID(), workspace_id: workspace.id, name: menuForm.name, english_name: menuForm.english_name,
      unit: menuForm.unit, english_unit: menuForm.english_unit || suggestUnit(menuForm.unit), unitPrice: menuForm.unitPrice, needs_price: existing?.needs_price, active: existing?.active ?? true });
    const check = validateMenuItem(candidate);
    if (!check.valid) { setError(menuErrors[check.reason || ""] || "মেনু আইটেম সঠিক নয়।"); return; }
    setBusy(true); setError("");
    try {
      if (existing) await localFirstStore.updateProduct(candidate, workspace.id); else await localFirstStore.saveProduct(candidate, workspace.id);
      setMenuForm({ ...emptyMenuForm });
      await reload(workspace); setStatus(existing ? "মেনু আইটেম হালনাগাদ হয়েছে। আগের ইনভয়েস বদলায়নি।" : "মেনু আইটেম যোগ হয়েছে।");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "PRODUCT_SAVE_FAILED"); }
    finally { setBusy(false); }
  }
  function editMenuItem(item: MenuItem) {
    setMenuForm({ id: item.id, name: item.name, english_name: item.english_name || "", english_auto: false, unit: item.unit, english_unit: item.english_unit || "", unitPrice: item.unitPrice || "" });
    setError(""); setStatus("মেনু আইটেম সম্পাদনা চলছে।");
  }
  async function toggleMenuItem(item: MenuItem) {
    if (!workspace) return;
    try { await localFirstStore.updateProduct({ ...item, active: item.active === false }, workspace.id); await reload(workspace); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "PRODUCT_SAVE_FAILED"); }
  }
  async function deleteMenuItem(id: string) {
    if (!workspace || !window.confirm("এই আইটেম মেনু থেকে মুছবেন? আগের ইনভয়েস বদলাবে না।")) return;
    try { await localFirstStore.deleteProduct(id, workspace.id); if (menuForm.id === id) setMenuForm({ ...emptyMenuForm }); await reload(workspace); setStatus("আইটেম মেনু থেকে মুছে ফেলা হয়েছে। আগের ইনভয়েস অপরিবর্তিত।"); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "PRODUCT_DELETE_FAILED"); }
  }
  async function restoreMenuDefaults() {
    if (!workspace || shopType !== "food") return;
    if (!window.confirm("ডিফল্ট মেনু ফিরিয়ে আনবেন? মুছে ফেলা ডিফল্ট আইটেম ফিরবে, বদলানো ডিফল্ট আইটেমের নাম ও ইউনিট আগের মতো হবে (দাম থাকবে)। আপনার নিজের যোগ করা আইটেম অপরিবর্তিত থাকবে।")) return;
    try {
      const plan = planRestoreDefaults(menu, FOOD_CATALOGUE, workspace.id);
      if (plan.length) await localFirstStore.putProducts(plan, workspace.id);
      await reload(workspace); setStatus(plan.length ? `${plan.length}টি ডিফল্ট আইটেম পুনরুদ্ধার হয়েছে।` : "সব ডিফল্ট আইটেম আগে থেকেই আছে।");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "MENU_RESTORE_FAILED"); }
  }
  function addMenuItemToInvoice(item: MenuItem) {
    invalidatePdf();
    const newLine: Line = { name: item.name, englishName: item.english_name || englishNameFor(item.name, shopType || undefined) || "", quantity: "1", unit: item.unit, englishUnit: item.english_unit || suggestUnit(item.unit), unitPrice: item.unitPrice };
    setLines(current => current.length === 1 && !current[0].name && !current[0].unitPrice ? [newLine] : [...current, newLine]);
  }

  // ---- customer catalogue (optional convenience; an invoice never requires a customer)
  async function saveCustomer() {
    if (!workspace || !customerFormName.trim()) { setError("গ্রাহকের নাম লিখুন।"); return; }
    const phone = customerFormPhone.trim();
    const duplicates = customers.filter(c => c.id !== customerEditId && ((phone && c.phone.trim() === phone) || c.name.trim().toLowerCase() === customerFormName.trim().toLowerCase()));
    if (!customerEditId && duplicates.length && !window.confirm("একই নাম বা ফোনের গ্রাহক আছে। তবুও আলাদা গ্রাহক তৈরি করবেন?")) return;
    setBusy(true); setError("");
    try {
      const record = { id: customerEditId || crypto.randomUUID(), workspace_id: workspace.id, name: customerFormName.trim(), phone };
      if (customerEditId) await localFirstStore.updateCustomer(record, workspace.id); else await localFirstStore.saveCustomer(record, workspace.id);
      const wasEdit = customerEditId;
      setCustomerEditId(""); setCustomerFormName(""); setCustomerFormPhone("");
      await reload(workspace); setStatus(wasEdit ? "গ্রাহকের তথ্য হালনাগাদ হয়েছে।" : "গ্রাহক যোগ হয়েছে।");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "CUSTOMER_SAVE_FAILED"); }
    finally { setBusy(false); }
  }
  function editCustomer(c: { id: string; name: string; phone: string }) { setCustomerEditId(c.id); setCustomerFormName(c.name); setCustomerFormPhone(c.phone); setError(""); setStatus("গ্রাহকের তথ্য সম্পাদনা চলছে।"); }
  async function deleteCustomer(id: string) {
    if (!workspace || !window.confirm("এই গ্রাহক তালিকা থেকে মুছবেন? সংরক্ষিত ড্রাফট বদলাবে না।")) return;
    try { await localFirstStore.deleteCustomer(id, workspace.id); if (customerEditId === id) { setCustomerEditId(""); setCustomerFormName(""); setCustomerFormPhone(""); }
      await reload(workspace); setStatus("গ্রাহক মুছে ফেলা হয়েছে। সংরক্ষিত ড্রাফট অপরিবর্তিত।");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "CUSTOMER_DELETE_FAILED"); }
  }
  function selectCustomer(id: string) { const c = customers.find(x => x.id === id); if (!c) return; setCustomerName(c.name); setCustomerPhone(c.phone); invalidatePdf(); }

  function choosePayment(id: string) { invalidatePdf(); setPaymentMethod(id); if (paymentMethodById(id).cash) { setTxnId(""); } }

  async function generatePdf() {
    if (!workspace || !ok || generating.current) return;
    if (englishProblems.length || shopNameMissing) { setError(shopNameMissing ? "দোকানের নাম লিখুন।" : "ইনভয়েস তৈরির আগে নিচের লাল বার্তাগুলো ঠিক করুন।"); return; }
    generating.current = true; setBusy(true); setError("");
    try {
      // 1) all validation above runs BEFORE a number is consumed; 2) draft is saved; 3) number assigned once, atomically.
      const saved = await persistDraft();
      const { number } = await localFirstStore.assignInvoiceNumber(saved.id, workspace.id);
      const mapUrl = validateGoogleMapsUrl(shopMapLink) || "";
      const qrDataUrl = mapUrl ? await QRCode.toDataURL(mapUrl, { margin: 1, width: 240 }) : "";
      const data = buildInvoicePdfData({ shop: { ...shopSnapshot(), mapUrl, taxId: shopTaxId.trim() }, invoiceNumber: number, issuedAt: new Date(), customerName, lines, billing: ok, paymentMethod, txnId, qrDataUrl, logoDataUrl });
      const pdf = createInvoicePdf(data, { paper });
      const blob = pdf.output("blob");
      if (blob.size < 100 || blob.type !== "application/pdf") throw new Error("LOCAL_PDF_GENERATION_FAILED");
      setPdfFile(new File([blob], `DokanTools-${number}.pdf`, { type: "application/pdf" }));
      setInvoiceNumber(number);
      await reload(workspace);
      setStatus(`ইনভয়েস ${number} এই ব্রাউজারে তৈরি হয়েছে (${PAPER_SIZES[paper].bn}, ১ পৃষ্ঠা)। এটি ড্রাফট; ইনভয়েস ইস্যু বন্ধ আছে।`);
    } catch (cause) {
      setPdfFile(null);
      if (cause instanceof InvoiceOverflowError) setError(cause.code === "A6_OVERFLOW" ? "এই বিল A6 কাগজে ধরছে না। কাগজের মাপ \"৮০ মিমি স্লিপ\" বেছে নিন — স্লিপ বিলের দৈর্ঘ্য অনুযায়ী লম্বা হয় এবং সবসময় এক পৃষ্ঠা থাকে।" : "বিলটি স্লিপের জন্য অত্যন্ত লম্বা। পণ্যের সংখ্যা কমান।");
      else if (cause instanceof NonEnglishTextError) setError(`"${cause.field}" ইংরেজিতে লিখুন — ইনভয়েস শুধু ইংরেজিতে ছাপা হয়।`);
      else setError(cause instanceof Error ? cause.message : "LOCAL_PDF_GENERATION_FAILED");
    } finally { generating.current = false; setBusy(false); }
  }

  async function downloadPdf() {
    if (!pdfFile) return;
    const native = await getNativeBridge();
    if (native) {
      try { const saved = await savePdfNative(pdfFile, native); setStatus("PDF সংরক্ষিত হয়েছে: " + saved.uri); }
      catch { setStatus("PDF সংরক্ষণ করা যায়নি। শেয়ার বাটন ব্যবহার করুন।"); }
      return;
    }
    const url = URL.createObjectURL(pdfFile);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = pdfFile.name; anchor.click(); URL.revokeObjectURL(url);
    setStatus("PDF ডাউনলোড শুরু হয়েছে।");
  }

  async function sharePdf() {
    if (!pdfFile) return;
    const native = await getNativeBridge();
    const result = native ? await sharePdfNative(pdfFile, native) : await sharePdfFile(pdfFile, navigator);
    setStatus(result.shared ? "শেয়ার মেনু খুলেছে। একটি অ্যাপ বেছে নিন।"
      : result.reason === "unsupported" ? "এই ব্রাউজার/ডিভাইসে ফাইল শেয়ার সমর্থিত নয়। PDF ডাউনলোড করে নিজে পাঠান।"
      : result.reason === "cancelled" ? "শেয়ার বাতিল হয়েছে; PDF এখনও আছে।" : "শেয়ার ব্যর্থ হয়েছে। PDF ডাউনলোড করে নিজে পাঠান।");
  }

  // ---- backup / restore
  async function getDriveToken() {
    if (driveToken && Date.now() < driveTokenExpiresAt - 60000) return driveToken;
    const result = await requestGoogleDriveAccessToken(clientId);
    setDriveToken(result.accessToken); setDriveTokenExpiresAt(result.expiresAt); setDriveConnected(true);
    return result.accessToken;
  }
  async function afterRestore() {
    const restored = await getOrCreateLocalWorkspace() as Workspace;
    applyWorkspace(restored);
    await reload(restored);
  }
  async function backupDrive() {
    if (!workspace) return;
    setBusy(true); setError("");
    try {
      const token = await getDriveToken();
      const backup = await localFirstStore.exportBackup(workspace);
      const result = await backupToDrive(token, backup);
      setStatus(result.duplicateBackupCount > 0 ? `গুগল ড্রাইভ ব্যাকআপ হালনাগাদ হয়েছে। ${result.duplicateBackupCount}টি পুরনো কপি রয়ে গেছে; সবচেয়ে নতুনটি হালনাগাদ হয়েছে।` : "গুগল ড্রাইভে ম্যানুয়াল ব্যাকআপ সম্পন্ন হয়েছে।");
    } catch (cause) {
      if (cause instanceof Error && /DRIVE_AUTH_EXPIRED/.test(cause.message)) { setDriveToken(""); setDriveConnected(false); }
      setError(cause instanceof Error ? cause.message : "DRIVE_BACKUP_FAILED");
    } finally { setBusy(false); }
  }
  async function restoreDrive() {
    if (!workspace || !window.confirm("সর্বশেষ গুগল ড্রাইভ ব্যাকআপ এই ব্রাউজারে মার্জ করবেন? একই আইডির স্থানীয় রেকর্ড হালনাগাদ হতে পারে।")) return;
    setBusy(true); setError("");
    try {
      const token = await getDriveToken();
      const { backup } = await restoreFromDrive(token);
      await localFirstStore.restoreBackup(backup, workspace, "merge");
      await afterRestore();
      setStatus("সর্বশেষ ড্রাইভ ব্যাকআপ মার্জ হয়েছে। নতুন স্থানীয় রেকর্ড অক্ষত আছে।");
    } catch (cause) {
      if (cause instanceof Error && /DRIVE_AUTH_EXPIRED/.test(cause.message)) { setDriveToken(""); setDriveConnected(false); }
      setError(cause instanceof Error ? cause.message : "DRIVE_RESTORE_FAILED");
    } finally { setBusy(false); }
  }
  async function exportBackupFile() {
    if (!workspace) return;
    const backup = await localFirstStore.exportBackup(workspace);
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "dokantools-local-backup.json"; anchor.click(); URL.revokeObjectURL(url);
    setStatus("JSON ব্যাকআপ ডাউনলোড শুরু হয়েছে।");
  }
  async function disconnectGoogleDrive() {
    if (!driveToken) { setDriveConnected(false); return; }
    if (!window.confirm("গুগল ড্রাইভের অনুমতি বাতিল করবেন? স্থানীয় ডেটা থাকবে।")) return;
    try { await disconnectDrive(driveToken); setDriveToken(""); setDriveTokenExpiresAt(0); setDriveConnected(false); setStatus("গুগল ড্রাইভের অনুমতি বাতিল হয়েছে। স্থানীয় ডেটা অক্ষত।"); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "DRIVE_DISCONNECT_FAILED"); }
  }
  async function importBackupFile(file?: File) {
    if (!workspace || !file) return;
    if (!window.confirm("এই JSON ব্যাকআপ মার্জ করবেন? নতুন রেকর্ড জিতবে; স্থানীয় ডেটা মুছবে না।")) return;
    setBusy(true);
    try {
      const backup = JSON.parse(await file.text());
      await localFirstStore.restoreBackup(backup, workspace, "merge");
      await afterRestore();
      setStatus("স্থানীয় ব্যাকআপ সফলভাবে মার্জ হয়েছে।");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "BACKUP_IMPORT_FAILED"); }
    finally { setBusy(false); }
  }

  if (!workspace) return <main className="container-page py-8"><p>স্থানীয় ওয়ার্কস্পেস খোলা হচ্ছে…</p>{error && <p role="alert">{error}</p>}</main>;

  const c = ok ? ok.calc : null;
  const activeMenu = menu.filter(item => item.active !== false);
  const unpricedCount = menu.filter(item => item.needs_price).length;

  return <main className="container-page max-w-5xl py-8">
    <Link href="/" className="text-sm font-semibold text-brand-700">← হোম</Link>
    <h1 className="mt-3 text-3xl font-extrabold">স্থানীয় ইনভয়েস ওয়ার্কস্পেস</h1>
    <p className="muted mt-2">শুধু এই ব্রাউজারে চলে: ড্রাফট, হিসাব, IndexedDB সংরক্ষণ ও স্লিপ/A6 PDF। কোনো সার্ভার বা ইনভয়েস API ব্যবহার হয় না। ইনভয়েস PDF শুধু ইংরেজিতে ছাপা হয়।</p>
    <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
      <strong>শুধু ড্রাফট — ইনভয়েস ইস্যু বন্ধ।</strong> সার্ভিস চার্জ ও ভ্যাটের হার আপনি যা লিখবেন শুধু সেটাই রেকর্ড হয়; এই অ্যাপ কর-পরামর্শ দেয় না।
    </div>

    <section className="card mt-5 space-y-3" data-testid="shop-settings">
      <h2 className="text-lg font-bold">দোকানের তথ্য</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm">দোকানের নাম (ইংরেজিতে)<input className="field mt-1" value={shopName} onChange={e => { setShopName(e.target.value); invalidatePdf(); }} /></label>
        <label className="text-sm">ঠিকানা (ইংরেজিতে)<input className="field mt-1" value={shopAddress} onChange={e => { setShopAddress(e.target.value); invalidatePdf(); }} /></label>
        <label className="text-sm">ফোন<input className="field mt-1" value={shopPhone} onChange={e => { setShopPhone(e.target.value); invalidatePdf(); }} /></label>
        <label className="text-sm">দোকানের ধরন<select className="field mt-1" value={shopType} onChange={e => setShopType(e.target.value)}><option value="">বেছে নিন…</option>{SHOP_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></label>
        <label className="text-sm">BIN / ট্যাক্স নম্বর (ঐচ্ছিক)<input className="field mt-1" value={shopTaxId} onChange={e => { setShopTaxId(e.target.value); invalidatePdf(); }} placeholder="নিবন্ধিত হলে নিজে লিখুন" /></label>
        <label className="text-sm">গুগল ম্যাপ লিংক (ঐচ্ছিক, QR-এর জন্য)<input className="field mt-1" value={shopMapLink} onChange={e => { setShopMapLink(e.target.value); invalidatePdf(); }} /></label>
      </div>
      <div className="grid gap-3 border-t pt-3 sm:grid-cols-2" data-testid="logo-and-paper">
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">দোকানের লোগো (ঐচ্ছিক)</h3>
          <p className="muted text-xs">PNG, JPEG বা WebP। ছবিটি ফোনেই ছোট করে (সর্বোচ্চ ২৫৬ পিক্সেল, ৬৪ KB-এর মধ্যে) সংরক্ষিত হবে এবং প্রতিটি ইনভয়েসের মাথায় নিজে থেকেই ছাপা হবে। লোগো না দিলে কিছুই ছাপা হয় না।</p>
          {logoDataUrl && <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoDataUrl} alt="দোকানের লোগো" className="max-h-16 max-w-[8rem] rounded border bg-white p-1" />
          </div>}
          <div className="flex flex-wrap gap-2">
            <label className="btn-secondary cursor-pointer">{logoDataUrl ? "লোগো বদলান" : "লোগো আপলোড করুন"}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" data-testid="logo-input" onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; void uploadLogo(f); }} /></label>
            {logoDataUrl && <button className="btn-secondary text-red-600" type="button" onClick={() => void removeLogo()}>লোগো মুছুন</button>}
          </div>
          {logoError && <p role="alert" className="text-sm text-red-700" data-testid="logo-error">{logoError}</p>}
        </div>
        <fieldset className="space-y-2" data-testid="paper-size">
          <legend className="text-sm font-semibold">ইনভয়েসের কাগজের মাপ</legend>
          {PAPER_IDS.map(id => <label key={id} className="flex items-center gap-2 text-sm"><input type="radio" name="paper" value={id} checked={paper === id} onChange={() => void choosePaper(id)} />{PAPER_SIZES[id].bn}</label>)}
          <p className="muted text-xs">স্লিপ (৮০/৫৮ মিমি) বিলের দৈর্ঘ্য অনুযায়ী লম্বা হয়, সবসময় এক পৃষ্ঠা। A6 স্থির মাপের, খুব লম্বা বিল ধরবে না। আপনার বাছাই এই দোকানের ডিফল্ট হিসেবে মনে রাখা হয়।</p>
        </fieldset>
      </div>
      <p className="muted text-xs">খাবারের দোকান বেছে সংরক্ষণ করলে ডিফল্ট খাবারের মেনু একবার আপনার ডিভাইসে কপি হবে; তারপর সব বদলানো যাবে। ডিফল্ট সার্ভিস চার্জ: <strong>{serviceDefault}%</strong> (নিচে ইনভয়েস ফর্মে বদলাতে পারবেন)।</p>
      <button className="btn-secondary" type="button" onClick={() => void saveShop()}>দোকানের তথ্য সংরক্ষণ করুন</button>
    </section>

    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">{draftId ? "ড্রাফট সম্পাদনা" : "নতুন ইনভয়েস ড্রাফট"}{invoiceNumber && <span className="ml-2 text-sm font-semibold text-slate-600">({invoiceNumber})</span>}</h2>
          <button className="btn-secondary" type="button" onClick={startNew}>নতুন ড্রাফট</button>
        </div>
        <label className="text-sm">সংরক্ষিত গ্রাহক (ঐচ্ছিক)<select className="field mt-1" value="" onChange={e => selectCustomer(e.target.value)}><option value="">গ্রাহক বেছে নিন…</option>{customers.map(cu => <option key={cu.id} value={cu.id}>{cu.name}{cu.phone ? " · " + cu.phone : ""}</option>)}</select></label>
        <label className="text-sm">গ্রাহকের নাম (ঐচ্ছিক — ফাঁকা রাখলে ইনভয়েসে গ্রাহকের লাইন থাকবে না)<input className="field mt-1" value={customerName} onChange={e => { setCustomerName(e.target.value); invalidatePdf(); }} /></label>
        <label className="text-sm">গ্রাহকের ফোন (ঐচ্ছিক)<input className="field mt-1" value={customerPhone} onChange={e => { setCustomerPhone(e.target.value); invalidatePdf(); }} /></label>

        <div className="border-t pt-3">
          <div className="flex items-center justify-between"><h3 className="font-semibold">ইনভয়েসের পণ্য</h3><button className="btn-secondary" type="button" onClick={() => { invalidatePdf(); setLines(current => [...current, { ...emptyLine }]); }}>+ লাইন</button></div>
          {activeMenu.some(isOrderable) && <label className="mt-2 block text-sm">মেনু থেকে যোগ করুন<select className="field mt-1" value="" onChange={e => { const item = menu.find(m => m.id === e.target.value); if (item) addMenuItemToInvoice(item); }}><option value="">আইটেম বেছে নিন…</option>{activeMenu.filter(isOrderable).map(m => <option key={m.id} value={m.id}>{m.name} — {m.unitPrice} টাকা</option>)}</select></label>}
          {lines.map((line, index) => <div key={index} data-testid="local-invoice-line" className="mt-3 space-y-2 rounded-lg border p-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="text-sm">পণ্য<input className="field mt-1" value={line.name} onChange={e => updateLine(index, "name", e.target.value)} /></label>
              <label className="text-sm">ইংরেজি নাম (ইনভয়েসে ছাপা হবে)<input className="field mt-1" value={line.englishName} onChange={e => updateLine(index, "englishName", e.target.value)} placeholder="যেমন Steamed Rice" /></label>
            </div>
            {!line.englishName.trim() && line.name.trim() && <p className="text-xs text-amber-800">এই পণ্যের ইংরেজি নাম জানা নেই — ইংরেজিতে লিখে দিন।</p>}
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="text-sm">ইউনিট<input className="field mt-1" value={line.unit} onChange={e => updateLine(index, "unit", e.target.value)} /></label>
              <label className="text-sm">ইংরেজি ইউনিট<input className="field mt-1" value={line.englishUnit} onChange={e => updateLine(index, "englishUnit", e.target.value)} placeholder="plate / pc / kg" /></label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-sm">পরিমাণ<input className="field mt-1" type="number" min="0.001" step="0.001" value={line.quantity} onChange={e => updateLine(index, "quantity", e.target.value)} /></label>
              <label className="text-sm">একক দাম (টাকা)<input className="field mt-1" type="number" min="0.01" step="0.01" value={line.unitPrice} onChange={e => updateLine(index, "unitPrice", e.target.value)} /></label>
            </div>
            <div className="flex items-center justify-between text-sm"><span>লাইন মোট: {c ? formatLocalBDT(c.lineTotals[index]) : "—"}</span>{lines.length > 1 && <button className="text-red-600" type="button" onClick={() => { invalidatePdf(); setLines(current => current.filter((_, i) => i !== index)); }}>সরান</button>}</div>
          </div>)}
        </div>

        <div className="space-y-4 border-t pt-3" data-testid="billing-options">
          <h3 className="font-semibold">বিলের অপশন</h3>
          <label className="block text-sm">ছাড় (টাকা, ঐচ্ছিক)<input className="field mt-1" type="number" min="0" step="0.01" value={discount} onChange={e => { setDiscount(e.target.value); invalidatePdf(); }} /></label>
          <RatePicker testId="service-charge" label="সার্ভিস চার্জ" quick={SERVICE_CHARGE_QUICK} max={30} value={serviceRate} onChange={v => { setServiceRate(v); invalidatePdf(); }}
            hint="ডিফল্ট ০%। শুধু ০ এর বেশি হলে ইনভয়েসে লাইনটি ছাপা হবে।" onMakeDefault={() => void makeServiceDefault()} defaultLabel="এই হারটি দোকানের ডিফল্ট করুন" />
          <RatePicker testId="vat" label="ভ্যাট (সার্ভিস চার্জ থেকে আলাদা)" quick={VAT_QUICK} max={100} value={hasBin ? vatRate : "0"} onChange={v => { setVatRate(v); invalidatePdf(); }}
            disabled={!hasBin} hint={hasBin ? "ইনভয়েসের নাম \"INVOICE\" থাকবে। ভ্যাট > ০ হলে \"VAT (x%)\" ও আপনার দেওয়া BIN ছাপা হবে।" : NO_BIN_HINT} />
          <label className="block text-sm">পেমেন্টের মাধ্যম
            <select className="field mt-1" value={paymentMethod} onChange={e => choosePayment(e.target.value)}>{PAYMENT_METHODS.map(m => <option key={m.id} value={m.id}>{m.bn}</option>)}</select>
          </label>
          {!method.cash && <label className="block text-sm">ট্রান্সঅ্যাকশন / রেফারেন্স আইডি (ঐচ্ছিক)<input className="field mt-1" value={txnId} onChange={e => { setTxnId(e.target.value); invalidatePdf(); }} /></label>}
          <label className="block text-sm">পরিশোধিত টাকা {method.cash ? "(ঐচ্ছিক — দিলে বাকি দেখাবে)" : "(ফাঁকা = সম্পূর্ণ বিল পরিশোধিত)"}<input className="field mt-1" type="number" min="0" step="0.01" value={paid} onChange={e => { setPaid(e.target.value); invalidatePdf(); }} /></label>
          <p className="muted text-xs">পেমেন্ট মাধ্যম শুধু রেকর্ড হয়; কোনো পেমেন্ট গেটওয়ে যুক্ত নেই।</p>
        </div>

        <div className="rounded-xl bg-slate-50 p-4 text-sm" data-testid="totals">
          {c && <div className="space-y-1 pb-2">
            <div className="flex justify-between"><span>সাবটোটাল</span><span>{formatLocalBDT(c.subtotalMinor)}</span></div>
            {c.discountMinor > 0 && <div className="flex justify-between"><span>ছাড়</span><span>- {formatLocalBDT(c.discountMinor)}</span></div>}
            {c.serviceChargeMinor > 0 && <div className="flex justify-between"><span>সার্ভিস চার্জ ({Number(ok?.serviceRate)}%)</span><span>{formatLocalBDT(c.serviceChargeMinor)}</span></div>}
            {c.taxMinor > 0 && <div className="flex justify-between"><span>ভ্যাট ({Number(ok?.vatRate)}%)</span><span>{formatLocalBDT(c.taxMinor)}</span></div>}
          </div>}
          <div className="flex justify-between text-lg font-bold"><span>মোট</span><span>BDT {totalLabel}</span></div>
          {c && (c.paidMinor > 0 || !method.cash) && <div className="mt-1 flex justify-between"><span>বাকি</span><span>{formatLocalBDT(c.dueMinor)}</span></div>}
        </div>
        {!billing.valid && billing.reason && billing.reason !== "EMPTY_DRAFT" && <p className="text-sm text-amber-800" data-testid="billing-hint">{billingErrors[billing.reason] || "বিলের তথ্য সঠিক নয়।"}</p>}
        {englishProblems.length > 0 && <ul role="alert" data-testid="english-problems" className="list-disc space-y-1 rounded-lg border border-red-200 bg-red-50 p-3 pl-6 text-sm text-red-800">{englishProblems.map(p => <li key={p.field}>{p.message}</li>)}</ul>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {status && <p role="status" className="text-sm text-green-800">{status}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" type="button" onClick={() => void saveDraft()} disabled={!billing.valid || busy}>ড্রাফট সংরক্ষণ করুন</button>
          <button className="btn-secondary" type="button" onClick={() => void generatePdf()} disabled={!canGenerate}>PDF তৈরি করুন ({PAPER_SIZES[paper].bn})</button>
          <button className="btn-secondary" type="button" onClick={() => void downloadPdf()} disabled={!pdfFile}>PDF ডাউনলোড</button>
          <button className="btn-secondary" type="button" onClick={() => void sharePdf()} disabled={!pdfFile}>PDF শেয়ার</button>
        </div>
        <p className="muted text-xs">ইনভয়েস নম্বর (INV-000001…) PDF তৈরির সময় একবারই বরাদ্দ হয় এবং আর ব্যবহার হয় না। স্লিপ PDF বিলের দৈর্ঘ্য অনুযায়ী লম্বা হয়, তবু সবসময় একটি পৃষ্ঠাই থাকে। থার্মাল প্রিন্টারে ফোন/ব্রাউজার থেকে প্রিন্ট এখনও যাচাই করা হয়নি — আগে একটি পরীক্ষামূলক প্রিন্ট নিন। বিষয়বস্তু বদলালে আবার PDF তৈরি করুন।</p>
      </section>

      <section className="card">
        <h2 className="text-lg font-bold">সংরক্ষিত ড্রাফট ({invoices.length})</h2>
        <p className="muted mt-1 text-sm">ড্রাফট এই ব্রাউজার প্রোফাইলের IndexedDB-তে থাকে। ব্রাউজার ডেটা মুছে গেলে হারাতে পারে; ব্যাকআপ জরুরি।</p>
        <div className="mt-3 space-y-2">{invoices.map(invoice => <div key={invoice.id} className="rounded-lg border p-3">
          <div className="flex flex-wrap justify-between gap-2"><div><strong>{invoice.customer.name || "গ্রাহকের নাম নেই"}</strong>{invoice.invoice_number && <span className="ml-2 text-xs font-semibold">{invoice.invoice_number}</span>}<p className="muted text-xs">{invoice.lines.length}টি লাইন · {new Date(invoice.updated_at).toLocaleString()}</p><p className="font-semibold">BDT {formatLocalBDT(invoice.total_minor)}</p></div><div className="flex gap-2"><button className="btn-secondary" type="button" onClick={() => editDraft(invoice)}>সম্পাদনা</button><button className="text-red-600" type="button" onClick={() => void deleteDraft(invoice.id)}>মুছুন</button></div></div>
        </div>)}{invoices.length === 0 && <p className="muted">এখনও কোনো ড্রাফট নেই।</p>}</div>
      </section>
    </div>

    <section className="card mt-5 space-y-3" data-testid="menu-manager">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">মেনু / পণ্যের তালিকা ({menu.length})</h2>
        {shopType === "food" && <button className="btn-secondary" type="button" onClick={() => void restoreMenuDefaults()}>ডিফল্ট মেনু ফিরিয়ে আনুন</button>}</div>
      <p className="muted text-xs">প্রতিটি আইটেমের ইংরেজি নাম আবশ্যক। মেনু বদলালে বা মুছলে আগের ইনভয়েস বদলায় না (ইনভয়েসে নিজস্ব কপি থাকে).{unpricedCount > 0 && <> দাম ঠিক করা বাকি: <strong>{unpricedCount}</strong>টি আইটেম — দাম না দেওয়া পর্যন্ত সেগুলো ইনভয়েসে যোগ করা যাবে না।</>}</p>
      <div className="grid gap-2 sm:grid-cols-6">
        <input className="field sm:col-span-2" aria-label="মেনু আইটেমের নাম (বাংলা)" placeholder="নাম (বাংলা)" value={menuForm.name} onChange={e => menuFormName(e.target.value)} />
        <input className="field sm:col-span-2" aria-label="মেনু আইটেমের ইংরেজি নাম" placeholder="English name" value={menuForm.english_name} onChange={e => setMenuForm(f => ({ ...f, english_name: e.target.value, english_auto: false }))} />
        <input className="field" aria-label="মেনু আইটেমের ইউনিট" placeholder="ইউনিট" value={menuForm.unit} onChange={e => setMenuForm(f => ({ ...f, unit: e.target.value, english_unit: f.english_unit || suggestUnit(e.target.value) }))} />
        <input className="field" aria-label="মেনু আইটেমের ইংরেজি ইউনিট" placeholder="unit (plate)" value={menuForm.english_unit} onChange={e => setMenuForm(f => ({ ...f, english_unit: e.target.value }))} />
        <input className="field" aria-label="মেনু আইটেমের দাম" type="number" min="0.01" step="0.01" placeholder="দাম (টাকা)" value={menuForm.unitPrice} onChange={e => setMenuForm(f => ({ ...f, unitPrice: e.target.value }))} />
        <div className="flex gap-2 sm:col-span-2"><button className="btn-secondary" type="button" onClick={() => void saveMenuItem()} disabled={busy}>{menuForm.id ? "আইটেম হালনাগাদ" : "আইটেম যোগ করুন"}</button>{menuForm.id && <button className="btn-secondary" type="button" onClick={() => setMenuForm({ ...emptyMenuForm })}>বাতিল</button>}</div>
      </div>
      {menuForm.name.trim() && !menuForm.english_name.trim() && <p className="text-xs text-amber-800">এই আইটেমের ইংরেজি নাম জানা নেই — ইংরেজিতে লিখে দিন (ইনভয়েসে ইংরেজি নাম ছাপা হয়)।</p>}
      <div className="space-y-2">{menu.map(item => <div key={item.id} data-testid="menu-item" className={"flex flex-wrap items-center justify-between gap-2 rounded border p-2 " + (item.active === false ? "opacity-60" : "")}>
        <div><strong>{item.name}</strong> <span className="text-xs">/ {item.english_name || "ইংরেজি নাম নেই"}</span><p className="text-xs">{item.unit} · {item.needs_price || !item.unitPrice ? "দাম দিন" : `${item.unitPrice} টাকা`}{item.active === false ? " · নিষ্ক্রিয়" : ""}</p></div>
        <div className="flex gap-2">
          {isOrderable(item) && <button className="btn-secondary" type="button" onClick={() => addMenuItemToInvoice(item)}>ইনভয়েসে যোগ</button>}
          <button className="btn-secondary" type="button" onClick={() => editMenuItem(item)}>সম্পাদনা</button>
          <button className="btn-secondary" type="button" onClick={() => void toggleMenuItem(item)}>{item.active === false ? "সক্রিয় করুন" : "নিষ্ক্রিয়"}</button>
          <button className="text-red-600" type="button" onClick={() => void deleteMenuItem(item.id)}>মুছুন</button>
        </div></div>)}{menu.length === 0 && <p className="muted">মেনু খালি। খাবারের দোকান বেছে দোকানের তথ্য সংরক্ষণ করলে ডিফল্ট মেনু আসবে, অথবা নিজে আইটেম যোগ করুন।</p>}</div>
    </section>

    <section className="card mt-5 space-y-3">
      <h3 className="font-semibold">গ্রাহক তালিকা (ঐচ্ছিক)</h3>
      <div className="grid gap-2 sm:grid-cols-3"><input className="field" aria-label="গ্রাহক তালিকার নাম" placeholder="গ্রাহকের নাম" value={customerFormName} onChange={e => setCustomerFormName(e.target.value)} /><input className="field" aria-label="গ্রাহক তালিকার ফোন" placeholder="ফোন (ঐচ্ছিক)" value={customerFormPhone} onChange={e => setCustomerFormPhone(e.target.value)} /><button className="btn-secondary" type="button" onClick={() => void saveCustomer()} disabled={!customerFormName.trim() || busy}>{customerEditId ? "গ্রাহক হালনাগাদ" : "গ্রাহক যোগ করুন"}</button></div>
      {customerEditId && <button className="text-sm underline" type="button" onClick={() => { setCustomerEditId(""); setCustomerFormName(""); setCustomerFormPhone(""); }}>সম্পাদনা বাতিল</button>}
      {customers.length > 0 && <div className="space-y-2">{customers.map(cu => <div key={cu.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-2"><div><strong>{cu.name}</strong><p className="text-xs">{cu.phone || "ফোন নেই"}</p></div><div className="flex gap-2"><button className="btn-secondary" type="button" onClick={() => selectCustomer(cu.id)}>ব্যবহার</button><button className="btn-secondary" type="button" onClick={() => editCustomer(cu)}>সম্পাদনা</button><button className="text-red-600" type="button" onClick={() => void deleteCustomer(cu.id)}>মুছুন</button></div></div>)}</div>}
    </section>

    <section className="card mt-5 space-y-3">
      <h2 className="text-lg font-bold">ব্যাকআপ ও পুনরুদ্ধার</h2>
      <p className="muted text-sm">গুগল ড্রাইভ ব্যাকআপ শুধু appDataFolder স্কোপ ব্যবহার করে। অ্যাক্সেস টোকেন মেমরিতে থাকে, IndexedDB বা ব্যাকআপ ফাইলে সংরক্ষিত হয় না।</p>
      {clientId
        ? <div className="flex flex-wrap gap-2"><button className="btn-primary" type="button" onClick={() => void backupDrive()} disabled={busy}>গুগল ড্রাইভে ব্যাকআপ</button><button className="btn-secondary" type="button" onClick={() => void restoreDrive()} disabled={busy}>সর্বশেষ ড্রাইভ ব্যাকআপ পুনরুদ্ধার</button>{driveConnected && <button className="btn-secondary" type="button" onClick={() => void disconnectGoogleDrive()}>ড্রাইভ সংযোগ বিচ্ছিন্ন</button>}</div>
        : <p className="text-sm text-amber-800">গুগল OAuth ক্লায়েন্ট আইডি সেট করা নেই (NEXT_PUBLIC_GOOGLE_CLIENT_ID)। স্থানীয় এক্সপোর্ট/ইমপোর্ট এটি ছাড়াই কাজ করে।</p>}
      <div className="flex flex-wrap gap-2"><button className="btn-secondary" type="button" onClick={() => void exportBackupFile()}>JSON ব্যাকআপ এক্সপোর্ট</button><label className="btn-secondary cursor-pointer">ব্যাকআপ ইমপোর্ট / মার্জ<input className="hidden" type="file" accept="application/json,.json" onChange={e => void importBackupFile(e.target.files?.[0])} /></label></div>
      <p className="muted text-xs">ড্রাইভ পুনরুদ্ধার আইডি ধরে মার্জ করে এবং স্থানীয় রেকর্ড রাখে। ইনভয়েস নম্বরের কাউন্টার পুনরুদ্ধারে কখনও কমে না। গোপনীয় কাজের জন্য আলাদা ব্রাউজার প্রোফাইল ব্যবহার করুন।</p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </section>
  </main>;
}
