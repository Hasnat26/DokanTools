import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { syntheticLogoPng } from "../../tests/fixtures/synthetic-logo.mjs";

const baseURL = (process.argv[2] || "").replace(/\/$/, "");
if (!baseURL) throw new Error("Usage: node qa/browser/quick-invoice-acceptance.mjs <base-url>");
const playwrightModule = process.env.DOKANTOOLS_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwrightModule ? pathToFileURL(playwrightModule).href : "playwright");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const artifactLabel = /localhost|127\.0\.0\.1/.test(baseURL) ? "local" : "preview";
const artifacts = process.env.DOKANTOOLS_BROWSER_ARTIFACTS || path.join(root, "qa", "browser", "artifacts");
await fs.mkdir(artifacts, { recursive: true });
const browser = await chromium.launch({ headless: true, ...(process.env.DOKANTOOLS_CHROMIUM_EXECUTABLE ? { executablePath: process.env.DOKANTOOLS_CHROMIUM_EXECUTABLE } : {}) });
const pageErrors = [];

async function freshPage(viewport) {
  const context = await browser.newContext({ viewport, acceptDownloads: true });
  const page = await context.newPage();
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto(`${baseURL}/quick-invoice/`, { waitUntil: "domcontentloaded" });
  if (/localhost|127\.0\.0\.1/.test(baseURL)) await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.getByRole("heading", { name: "Quick Invoice" }).waitFor();
  return { context, page };
}

async function setShop(page, currency = "BDT", suffix = "QA") {
  await page.getByRole("button", { name: "Shop Setup" }).click();
  if (await page.getByRole("button", { name: "Edit Shop Profile" }).count()) await page.getByRole("button", { name: "Edit Shop Profile" }).click();
  await page.getByLabel("Shop name").fill(`Synthetic ${suffix} Shop`);
  await page.getByLabel("Shop address or location").fill(`Synthetic ${suffix} Street`);
  await page.getByLabel("Shop phone").fill("555-0100");
  await page.getByLabel("Shop footer message (optional)").fill("Synthetic service desk. Thank you!");
  await page.getByLabel("Workspace currency").selectOption(currency);
  await page.getByLabel("Google Maps location URL").fill("https://maps.google.com/?q=Synthetic+QA+Shop");
}

async function saveShop(page) {
  await page.getByRole("button", { name: "Save Shop Profile" }).click();
  await page.getByRole("status").filter({ hasText: "Shop profile saved" }).waitFor();
}

async function createProduct(page, { name, unit = "Piece", price = "10.00", description = "", stock = "" }) {
  await page.getByRole("button", { name: "Product Catalogue", exact: true }).click();
  await page.getByLabel("New catalogue item name").fill(name);
  await page.getByLabel("New catalogue item unit").fill(unit);
  await page.getByLabel("Product description").fill(description);
  await page.getByLabel("New catalogue item price").fill(price);
  if (stock) await page.getByLabel("Stock quantity (optional)").fill(stock);
  await page.getByRole("button", { name: "Create product" }).click();
  await page.getByRole("status").filter({ hasText: "Catalogue item saved" }).waitFor();
}

async function openInvoice(page) { await page.getByRole("button", { name: "Generate Invoice", exact: true }).click(); }

async function addProduct(page, name, times = 1) {
  await page.getByLabel("Search catalogue to add").fill(name);
  const item = page.getByRole("button", { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&")}\\b`) });
  await item.click();
  for (let index = 1; index < times; index++) await item.click();
}

async function verifyCurrency(currency) {
  const { context, page } = await freshPage({ width: 1280, height: 900 });
  await setShop(page, currency, currency); await saveShop(page);
  await createProduct(page, { name: `Synthetic ${currency} item`, unit: "Piece", price: "12.34" }); openInvoice(page);
  await addProduct(page, `Synthetic ${currency} item`, 2);
  await page.getByText(`${currency} 24.68`, { exact: true }).first().waitFor();
  await context.close();
}

try {
  const desktop = await freshPage({ width: 1440, height: 1000 });
  const page = desktop.page;
  await setShop(page, "BDT", "Desktop");
  await page.getByLabel("Shop logo (PNG, JPEG, or WebP)").setInputFiles({ name: "synthetic-shop-logo.png", mimeType: "image/png", buffer: syntheticLogoPng(96, 64) });
  await page.getByTestId("quick-logo-preview").waitFor();
  const firstLogo = await page.getByTestId("quick-logo-preview").getAttribute("src");
  await page.getByLabel("Google Maps location URL").fill("https://example.com/fake-location");
  await page.getByRole("button", { name: "Save Shop Profile" }).click();
  await page.getByRole("alert").filter({ hasText: "valid HTTPS Google Maps location" }).waitFor();
  assert.equal(await page.getByTestId("location-qr").count(), 0);
  await page.getByLabel("Google Maps location URL").fill("https://maps.google.com/?q=Synthetic+QA+Shop");
  await page.getByLabel("Shop logo (PNG, JPEG, or WebP)").setInputFiles({ name: "synthetic-shop-logo-replacement.png", mimeType: "image/png", buffer: syntheticLogoPng(120, 72) });
  await page.getByTestId("location-qr").waitFor();
  const replacementLogo = await page.getByTestId("quick-logo-preview").getAttribute("src");
  assert.notEqual(replacementLogo, firstLogo);
  await saveShop(page);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Shop Setup" }).click();
  assert.equal(await page.getByText("Synthetic Desktop Shop", { exact: true }).count(), 1, "saved profile persists across reload");
  await page.getByRole("button", { name: "Edit Shop Profile" }).click();
  assert.equal(await page.getByLabel("Shop footer message (optional)").inputValue(), "Synthetic service desk. Thank you!");
  assert.equal(await page.getByTestId("quick-logo-preview").getAttribute("src"), replacementLogo);
  assert.equal(await page.getByRole("link", { name: "Open the saved location" }).getAttribute("href"), "https://maps.google.com/?q=Synthetic+QA+Shop");
  await page.getByRole("button", { name: "Return to default logo" }).click();
  await page.waitForFunction(source => document.querySelector('[data-testid="quick-logo-preview"]')?.getAttribute("src") !== source, replacementLogo);
  assert.notEqual(await page.getByTestId("quick-logo-preview").getAttribute("src"), replacementLogo, "returning to default removes the custom logo");
  await page.getByTestId("quick-logo-preview").waitFor();
  await saveShop(page);

  // Create three business-flavored catalogue entries, then exercise the daily register.
  await createProduct(page, { name: "Synthetic Grocery Tea", unit: "Box", price: "160.00", description: "Grocery sample", stock: "50" });
  await createProduct(page, { name: "Synthetic Service Call", unit: "Service", price: "5.50", description: "Service business sample" });
  await createProduct(page, { name: "Synthetic Pharmacy Item", unit: "Piece", price: "10.00", description: "Pharmacy sample" });
  const generatedNames = Array.from({ length: 50 }, (_, index) => `Synthetic Bulk ${String(index + 1).padStart(2, "0")}`);
  for (const name of generatedNames) await createProduct(page, { name, unit: "Piece", price: "1.00" });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Quick Invoice" }).waitFor();
  await page.getByRole("button", { name: "Product Catalogue", exact: true }).click();
  assert.equal(await page.getByTestId("catalog-product").count(), 53, "catalogue persists across page reload");
  await page.getByLabel("Search catalogue products").fill("Synthetic Bulk 50");
  assert.equal(await page.getByTestId("catalog-product").count(), 1, "50 products can be searched by name");
  page.once("dialog", dialog => dialog.accept());
  await page.getByTestId("catalog-product").getByRole("button", { name: "Archive" }).click();
  await page.getByRole("status").filter({ hasText: "archived. Existing drafts remain unchanged" }).waitFor();
  assert.equal(await page.getByTestId("catalog-product").count(), 0, "archived products leave the active catalogue after confirmation");
  await page.getByLabel("Search catalogue products").fill("");
  const beforeEditId = await page.getByTestId("catalog-product").filter({ hasText: "Synthetic Grocery Tea" }).locator("p.font-mono").textContent();
  await page.getByTestId("catalog-product").filter({ hasText: "Synthetic Grocery Tea" }).getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("New catalogue item price").fill("160.00");
  await page.getByRole("button", { name: "Save product" }).click();
  await page.getByRole("status").filter({ hasText: "Catalogue item saved" }).waitFor();
  assert.equal(await page.getByTestId("catalog-product").filter({ hasText: "Synthetic Grocery Tea" }).locator("p.font-mono").textContent(), beforeEditId, "editing retains stable product ID");

  await openInvoice(page);
  await addProduct(page, "Synthetic Grocery Tea", 2);
  await addProduct(page, "Synthetic Service Call");
  await addProduct(page, "Synthetic Pharmacy Item");
  assert.equal(await page.getByTestId("quick-invoice-line").count(), 3);
  assert.equal(await page.getByRole("spinbutton", { name: "Quantity for item 1" }).inputValue(), "2", "repeated product selection increments quantity");
  await page.getByRole("spinbutton", { name: "Quantity for item 1" }).fill("2");
  assert.equal(await page.getByRole("spinbutton", { name: "Quantity for item 1" }).inputValue(), "2");
  await page.getByLabel("Customer name (optional)").fill("Synthetic Customer");
  await page.getByLabel("Customer phone (optional)").fill("555-0101");
  await page.locator("details").locator("summary").click();
  await page.getByLabel("Order / service type").fill("Retail checkout");
  await page.getByLabel("Counter / POS reference").fill("POS-01");
  await page.getByLabel("Reference number").fill("QA-001");
  await page.getByLabel("Business-specific note").fill("Synthetic counter sale");
  await page.getByLabel("Discount amount").fill("10.00");
  await page.getByLabel("Service charge").fill("5.00");
  await page.getByLabel("VAT rate").fill("5");
  await page.getByLabel("Payment method").fill("Cash");
  await page.getByLabel("Paid amount").fill("100.00");
  for (const label of ["Subtotal", "Discount", "VAT (5%)", "Service charge", "Net total", "Paid", "Balance due"]) await page.getByText(label, { exact: true }).waitFor();
  await page.getByText("BDT 346.78", { exact: true }).waitFor();
  await page.screenshot({ path: path.join(artifacts, `quick-invoice-${artifactLabel}-desktop.png`), fullPage: true });
  await page.getByRole("button", { name: "Save Draft" }).dblclick();
  await page.getByRole("status").filter({ hasText: "No stock changed" }).waitFor();
  await page.getByRole("button", { name: "Draft History" }).click();
  assert.equal(await page.getByText(/1 saved drafts?/).count(), 1);
  await page.getByRole("button", { name: "Generate Invoice", exact: true }).click();
  await page.getByRole("button", { name: "New Invoice" }).click();
  for (const name of generatedNames.slice(0, 5)) await addProduct(page, name);
  assert.equal(await page.getByTestId("quick-invoice-line").count(), 5, "fast billing selects five saved products");
  assert.equal(await page.locator("[aria-label^='Item name for line']").count(), 0, "billing exposes no arbitrary new product entry");
  await page.getByRole("button", { name: "Open Product Catalogue" }).click();
  await page.getByLabel("New catalogue item name").fill("Synthetic Return Product");
  await page.getByLabel("New catalogue item unit").fill("Piece");
  await page.getByLabel("New catalogue item price").fill("8.00");
  await page.getByRole("button", { name: "Create product" }).click();
  await page.getByRole("status").filter({ hasText: "Catalogue item saved" }).waitFor();
  await openInvoice(page);
  assert.equal(await page.getByTestId("quick-invoice-line").count(), 5, "catalogue navigation preserves the in-progress invoice");
  await page.getByLabel("Search catalogue to add").fill("Synthetic Return Product");
  await page.getByRole("button", { name: /Synthetic Return Product/ }).click();
  await page.getByLabel("Remove item 6").click();
  assert.equal(await page.getByTestId("quick-invoice-line").count(), 5);
  await page.getByRole("button", { name: "Draft History" }).click();
  await page.getByRole("button", { name: "Reopen" }).click();
  assert.equal(await page.getByLabel("Customer name (optional)").inputValue(), "Synthetic Customer");
  await page.locator("details").locator("summary").click();
  assert.equal(await page.getByLabel("Counter / POS reference").inputValue(), "POS-01");
  assert.equal(await page.getByLabel("Reference number").inputValue(), "QA-001");
  assert.equal(await page.getByLabel("Business-specific note").inputValue(), "Synthetic counter sale");
  assert.equal(await page.getByLabel("Paid amount").inputValue(), "100.00");
  await page.getByText("BDT 346.78", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Generate PDF" }).click();
  await page.getByRole("status").filter({ hasText: "Branded A6 PDF generated" }).waitFor();
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).click();
  const download = await downloadEvent;
  const pdfPath = await download.path();
  assert.ok(pdfPath);
  assert.equal((await fs.readFile(pdfPath)).subarray(0, 5).toString("ascii"), "%PDF-");
  await fs.copyFile(pdfPath, path.join(artifacts, `quick-invoice-${artifactLabel}-desktop.pdf`));
  await page.evaluate(() => Object.defineProperty(navigator, "canShare", { configurable: true, value: () => false }));
  await page.getByRole("button", { name: "Share PDF" }).click();
  await page.getByRole("alert").filter({ hasText: "DokanTools does not send messages" }).waitFor();
  await page.getByRole("button", { name: "Backup" }).click();
  const backupEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export local backup" }).click();
  const backupDownload = await backupEvent;
  const backupPath = await backupDownload.path();
  const backup = JSON.parse(await fs.readFile(backupPath, "utf8"));
  assert.equal(backup.schemaVersion, 5);
  assert.equal(backup.workspace.currency, "BDT");
  assert.equal(backup.data.products.length, 54);
  assert.equal(backup.data.stockMovements.length, 0);
  assert.equal(backup.data.invoices[0].optional.paidMinor, 10000);
  assert.ok(backup.data.invoices[0].lines[0].catalogProductId);
  assert.equal(backup.data.invoices[0].lines[0].name, "Synthetic Grocery Tea");
  const originalSnapshot = backup.data.invoices[0].lines[0].name;
  await page.getByRole("button", { name: "Product Catalogue", exact: true }).click();
  await page.getByLabel("Search catalogue products").fill("");
  const tea = page.getByTestId("catalog-product").filter({ hasText: "Synthetic Grocery Tea" });
  await tea.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("New catalogue item name").fill("Renamed Synthetic Tea");
  await page.getByRole("button", { name: "Save product" }).click();
  await page.getByRole("status").filter({ hasText: "Catalogue item saved" }).waitFor();
  assert.equal(originalSnapshot, "Synthetic Grocery Tea", "historical draft snapshot is independent from later catalogue edits");
  const restored = await freshPage({ width: 1280, height: 900 });
  await restored.page.getByRole("button", { name: "Backup" }).click();
  await restored.page.getByLabel("Restore local backup").setInputFiles(backupPath);
  await restored.page.getByRole("status").filter({ hasText: "Backup restored" }).waitFor();
  await restored.page.getByRole("button", { name: "Draft History" }).click();
  assert.equal(await restored.page.getByText(/1 saved drafts?/).count(), 1, "restored backup includes the saved draft");
  await restored.page.getByRole("button", { name: "Reopen" }).click();
  assert.equal(await restored.page.getByLabel("Customer name (optional)").inputValue(), "Synthetic Customer");
  await restored.page.locator("details").locator("summary").click();
  assert.equal(await restored.page.getByLabel("Counter / POS reference").inputValue(), "POS-01");
  assert.equal(await restored.page.getByLabel("Reference number").inputValue(), "QA-001");
  assert.equal(await restored.page.getByLabel("Business-specific note").inputValue(), "Synthetic counter sale");
  await restored.context.close();

  // Isolated catalogue quantities: stock is display-only and must not seed invoice quantities.
  const quantityCase = await freshPage({ width: 1280, height: 900 });
  const quantityPage = quantityCase.page;
  await setShop(quantityPage, "BDT", "Quantity"); await saveShop(quantityPage);
  await createProduct(quantityPage, { name: "Synthetic Pencil", unit: "Piece", price: "2.00", stock: "3" });
  await createProduct(quantityPage, { name: "Synthetic Pen", unit: "Piece", price: "5.00", stock: "9" });
  await openInvoice(quantityPage);
  await addProduct(quantityPage, "Synthetic Pencil");
  assert.equal(await quantityPage.getByRole("spinbutton", { name: "Quantity for item 1" }).inputValue(), "1", "first selection starts at one despite stock quantity three");
  await addProduct(quantityPage, "Synthetic Pencil");
  assert.equal(await quantityPage.getByRole("spinbutton", { name: "Quantity for item 1" }).inputValue(), "2", "second selection increments by one");
  await quantityPage.getByRole("button", { name: "Increase quantity for item 1" }).click();
  assert.equal(await quantityPage.getByRole("spinbutton", { name: "Quantity for item 1" }).inputValue(), "3", "plus increments by one");
  await quantityPage.getByRole("button", { name: "Decrease quantity for item 1" }).click();
  assert.equal(await quantityPage.getByRole("spinbutton", { name: "Quantity for item 1" }).inputValue(), "2", "minus decrements by one");
  await addProduct(quantityPage, "Synthetic Pen");
  assert.equal(await quantityPage.getByRole("spinbutton", { name: "Quantity for item 2" }).inputValue(), "1", "different product starts independently at one");
  assert.equal(await quantityPage.getByRole("spinbutton", { name: "Quantity for item 1" }).inputValue(), "2", "existing Pencil quantity remains independent");
  await quantityPage.getByRole("button", { name: "Remove item 1" }).click();
  await addProduct(quantityPage, "Synthetic Pencil");
  assert.equal(await quantityPage.getByRole("spinbutton", { name: "Quantity for item 2" }).inputValue(), "1", "removed product starts at one when re-added");
  const quantityLines = quantityPage.getByTestId("quick-invoice-line");
  assert.match(await quantityLines.nth(0).innerText(), /BDT 5\.00 each · BDT 5\.00/, "Pen line total is quantity one times its rate");
  assert.match(await quantityLines.nth(1).innerText(), /BDT 2\.00 each · BDT 2\.00/, "re-added Pencil line total is quantity one times its rate");
  await quantityPage.getByText("Net total", { exact: true }).locator("..").getByText("BDT 7.00", { exact: true }).waitFor();
  await quantityPage.getByRole("button", { name: "Save Draft" }).click();
  await quantityPage.getByRole("status").filter({ hasText: "No stock changed" }).waitFor();
  await quantityPage.getByRole("button", { name: "Backup" }).click();
  const quantityBackupEvent = quantityPage.waitForEvent("download");
  await quantityPage.getByRole("button", { name: "Export local backup" }).click();
  const quantityBackupPath = await (await quantityBackupEvent).path();
  const quantityBackup = JSON.parse(await fs.readFile(quantityBackupPath, "utf8"));
  const pencilRecord = quantityBackup.data.products.find(product => product.name === "Synthetic Pencil");
  const penRecord = quantityBackup.data.products.find(product => product.name === "Synthetic Pen");
  assert.equal(pencilRecord.stock_quantity, "3", "draft actions do not deduct Pencil stock");
  assert.equal(penRecord.stock_quantity, "9", "draft actions do not deduct Pen stock");
  assert.equal(quantityBackup.data.stockMovements.length, 0, "draft actions create no stock movements");
  await quantityCase.context.close();

  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), null, { timeout: 10000 });
  await desktop.context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Quick Invoice" }).waitFor();
  await desktop.context.setOffline(false);
  await desktop.context.close();

  for (const currency of ["INR", "USD", "EUR"]) await verifyCurrency(currency);
  const mobile = await freshPage({ width: 390, height: 844 });
  await setShop(mobile.page, "EUR", "Mobile"); await saveShop(mobile.page);
  await createProduct(mobile.page, { name: "Synthetic Mobile Item", unit: "Piece", price: "9.99" }); openInvoice(mobile.page);
  await addProduct(mobile.page, "Synthetic Mobile Item");
  await mobile.page.getByText("EUR 9.99", { exact: true }).first().waitFor();
  const horizontalOverflow = await mobile.page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(horizontalOverflow, false, "mobile layout has no horizontal overflow");
  await mobile.page.screenshot({ path: path.join(artifacts, `quick-invoice-${artifactLabel}-mobile.png`), fullPage: true });
  await mobile.context.close();
  assert.deepEqual(pageErrors, [], "browser pages report no uncaught errors");
  console.log(JSON.stringify({ status: "PASS", baseURL, cases: ["two-stage setup and catalogue navigation", "shop profile persistence and logo lifecycle", "validated Maps URL and location QR", "50 product catalogue search, edit and stable IDs", "strict catalogue-only billing and five-product checkout", "first-click, repeated selection, plus/minus, independent and re-added quantities, line and invoice totals, stock preservation", "quantity increment and draft retention across catalogue visit", "optional charges and due calculation", "PDF download", "backup compatibility and no stock mutation", "WhatsApp manual fallback", "mobile layout", "BDT, INR, USD, EUR"], artifacts }, null, 2));
} finally { await browser.close(); }
