import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import QRCode from "qrcode";
import sharp from "sharp";
import { calculateQuickInvoiceTotals } from "../src/lib/local-first-invoice.mjs";
import { createDraftMemoPdf } from "../src/lib/draft-memo-pdf.mjs";
import { DEFAULT_INVOICE_CREDIT_DESTINATION } from "../src/lib/quick-invoice-branding.mjs";
import { renderDraftMemoLayoutSvg } from "../src/lib/draft-memo-layout.mjs";

const outputDir = resolve("qa/browser/artifacts");
await mkdir(outputDir, { recursive: true });
const stamp = new Date().toISOString().replaceAll(":", "-").replaceAll(".", "-");
const asset = async name => `data:image/png;base64,${(await readFile(resolve("public/invoice-assets", name))).toString("base64")}`;
const [shopLogo, creditLogo, creditQr] = await Promise.all([
  asset("DokanTools-Icon.png"), asset("DokanTools-Invoice-Credit@4x.png"),
  QRCode.toDataURL(DEFAULT_INVOICE_CREDIT_DESTINATION, { margin: 4, errorCorrectionLevel: "H", width: 420 }),
]);
const locationQr = await QRCode.toDataURL("https://maps.google.com/?q=Uttor+Badda+Dhaka", { margin: 4, errorCorrectionLevel: "H", width: 420 });
await writeFile(resolve(outputDir, "quick-invoice-a6-promotional-qr.png"), Buffer.from(creditQr.split(",")[1], "base64"));
await writeFile(resolve(outputDir, "quick-invoice-a6-shop-location-qr.png"), Buffer.from(locationQr.split(",")[1], "base64"));
const baseShop = { name: "Babu Land General Store", address: "Uttor Badda, Dhaka 1212", phone: "01717673884", bin: "SYNTHETIC-BIN", mapUrl: "https://maps.google.com/?q=Uttor+Badda+Dhaka" };
const product = (name, index, description = "") => ({ name, description, quantity: "1", unit: "Piece", unitPriceMinor: (index + 1) * 10000, lineTotalMinor: (index + 1) * 10000 });
function invoice({ ref, lines, optional = {}, customer = {}, shop = baseShop, hasLocation = false, hasCredit = true }) {
  const subtotalMinor = lines.reduce((sum, line) => sum + line.lineTotalMinor, 0);
  const totals = calculateQuickInvoiceTotals({
    subtotalMinor,
    discountMinor: optional.discount ? 500 : 0,
    serviceChargeMinor: optional.serviceCharge ? 250 : 0,
    vatRate: optional.vatRate || "",
    vatInclusive: Boolean(optional.vatInclusive),
    paidMinor: optional.paid ? Math.floor(subtotalMinor / 2) : null,
  });
  return createDraftMemoPdf({
    currency: "BDT", shop, customer, optional, lines, totals,
    shopQrDataUrl: hasLocation ? locationQr : "", creditQrDataUrl: hasCredit ? creditQr : "",
    creditLogoDataUrl: creditLogo, logoDataUrl: shopLogo,
    creditDestination: DEFAULT_INVOICE_CREDIT_DESTINATION,
    draftReference: ref, createdAt: "2026-12-19T03:00:00.000Z",
  });
}
const products = ["Rice", "Tea", "Soap", "Shirt", "Service"].map((name, index) => product(name, index));
const samples = [
  ["A-one-page", invoice({ ref: "SYN-A", lines: products })],
  ["B-optional-charges", invoice({ ref: "SYN-B", lines: products, optional: { discount: "5.00", serviceCharge: "2.50", vatRate: "5", paymentMethod: "Cash", paid: "Yes", orderType: "Retail", counterReference: "POS-01", referenceNumber: "WEB-42", businessNote: "Synthetic note" }, hasLocation: true })],
  ["C-long-customer-notes", invoice({ ref: "SYN-C", lines: products.slice(0, 3), customer: { name: "A Very Long Synthetic Customer Name Used for Layout Verification Across Multiple Lines", phone: "01700000000", address: "Suite 8, 123 Example Avenue, North Badda, Dhaka 1212, Bangladesh, beside the community center entrance" }, shop: { ...baseShop, footerMessage: "Thank you for your business. Please keep this receipt for your records and contact the store if any item details need clarification." }, optional: { businessNote: "This is a synthetic business note to confirm measured wrapping and pagination without omitting any customer or financial details." } })],
  ["D-two-page-long-description", invoice({ ref: "SYN-D", lines: [product("Long description item", 0, "Detailed synthetic product description for pagination verification. ".repeat(7)), product("Second item", 1), product("Third item", 2)] })],
  ["E-three-page", invoice({ ref: "SYN-E", lines: Array.from({ length: 13 }, (_, i) => product(`Synthetic catalogue product ${i + 1}`, i % 5, `Description for product ${i + 1} used to verify repeated table headings and page numbering.`)) })],
  ["F-single-qr", invoice({ ref: "SYN-F", lines: products.slice(0, 2), hasLocation: true, hasCredit: false })],
];

const previews = new Map();
for (const [label, pdf] of samples) {
  const bytes = pdf.output("arraybuffer");
  await writeFile(resolve(outputDir, `quick-invoice-a6-fresh-${stamp}-${label}.pdf`), new Uint8Array(bytes));
  const pageCount = pdf.getNumberOfPages();
  console.log(`${label}: ${pageCount} page(s)`);
  const scenario = pageCount === 1 ? "one-page" : pageCount === 2 ? "two-page" : "three-plus-pages";
  if (!previews.has(scenario)) previews.set(scenario, pdf.quickInvoiceLayout);
}
for (const [scenario, plan] of previews) {
  const pages = renderDraftMemoLayoutSvg(plan);
  for (let index = 0; index < pages.length; index++) {
    const svgPath = resolve(outputDir, `quick-invoice-a6-fresh-${stamp}-${scenario}-page-${index + 1}.svg`);
    const pngPath = resolve(outputDir, `quick-invoice-a6-fresh-${stamp}-${scenario}-page-${index + 1}.png`);
    await writeFile(svgPath, pages[index], "utf8");
    await sharp(Buffer.from(pages[index])).png().toFile(pngPath);
  }
}
