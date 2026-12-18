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
  await page.goto(`${baseURL}/quick-invoice/`, { waitUntil: "networkidle" });
  if (/localhost|127\.0\.0\.1/.test(baseURL)) await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.getByRole("heading", { name: "Quick Invoice" }).waitFor();
  return { context, page };
}

async function setShop(page, currency, suffix) {
  await page.getByLabel("Shop name").fill(`Synthetic ${suffix} Shop`);
  await page.getByLabel("Shop address or location").fill(`Synthetic ${suffix} Street`);
  await page.getByLabel("Shop phone").fill("555-0100");
  await page.getByLabel("Shop footer message (optional)").fill("Synthetic service desk. Thank you!");
  await page.getByLabel("Workspace currency").selectOption(currency);
  await page.getByLabel("Google Maps location URL").fill("https://maps.google.com/?q=Synthetic+QA+Shop");
}

async function saveShop(page) {
  await page.getByRole("button", { name: "Save shop profile" }).click();
  await page.getByRole("status").filter({ hasText: "Shop profile saved" }).waitFor();
}

async function saveCatalog(page, { name, unit, price, tracksStock = false }) {
  const details = page.locator("details").filter({ hasText: "Optional: save a catalogue item" });
  await details.locator("summary").click();
  await page.getByLabel("New catalogue item name").fill(name);
  await page.getByLabel("New catalogue item unit").fill(unit);
  await page.getByLabel("New catalogue item price").fill(price);
  if (tracksStock) await details.getByLabel("Track stock for this item").check();
  await details.getByRole("button", { name: "Save catalogue item" }).click();
  await page.getByRole("status").filter({ hasText: "Catalogue item saved" }).waitFor();
  await details.locator("summary").click();
}

async function verifyCurrency(browserInstance, currency) {
  const { context, page } = await freshPage({ width: 1280, height: 900 });
  await setShop(page, currency, currency);
  await saveShop(page);
  await page.getByLabel("Item name for line 1").fill("Synthetic custom item");
  await page.getByLabel("Unit for line 1").fill("Piece");
  await page.getByRole("spinbutton", { name: "Quantity for line 1" }).fill("2");
  await page.getByLabel("Unit price for line 1").fill("12.34");
  await page.getByText(`${currency} 24.68`, { exact: true }).waitFor();
  await context.close();
}

try {
  const desktop = await freshPage({ width: 1440, height: 1000 });
  await setShop(desktop.page, "BDT", "Desktop");
  await desktop.page.getByLabel("Shop logo (PNG, JPEG, or WebP)").setInputFiles({ name: "synthetic-shop-logo.png", mimeType: "image/png", buffer: syntheticLogoPng(96, 64) });
  await desktop.page.getByTestId("quick-logo-preview").waitFor();
  const firstLogoSource = await desktop.page.getByTestId("quick-logo-preview").getAttribute("src");
  await desktop.page.getByLabel("Google Maps location URL").fill("https://example.com/fake-location");
  await desktop.page.getByRole("button", { name: "Save shop profile" }).click();
  await desktop.page.getByRole("alert").filter({ hasText: "valid HTTPS Google Maps location" }).waitFor();
  assert.equal(await desktop.page.getByTestId("location-qr").count(), 0, "invalid destinations do not generate a QR code");
  await desktop.page.getByLabel("Google Maps location URL").fill("https://maps.google.com/?q=Synthetic+QA+Shop");
  await desktop.page.getByLabel("Shop logo (PNG, JPEG, or WebP)").setInputFiles({ name: "synthetic-shop-logo-replacement.png", mimeType: "image/png", buffer: syntheticLogoPng(120, 72) });
  await desktop.page.getByTestId("location-qr").waitFor();
  const replacementLogoSource = await desktop.page.getByTestId("quick-logo-preview").getAttribute("src");
  assert.notEqual(replacementLogoSource, firstLogoSource, "replacing a logo updates its preview");
  await desktop.page.getByTestId("location-qr").waitFor();
  assert.equal(await desktop.page.getByRole("link", { name: "Open the provided Maps link" }).getAttribute("href"), "https://maps.google.com/?q=Synthetic+QA+Shop");
  await saveShop(desktop.page);
  await desktop.page.reload({ waitUntil: "networkidle" });
  assert.equal(await desktop.page.getByLabel("Shop name").inputValue(), "Synthetic Desktop Shop");
  assert.equal(await desktop.page.getByLabel("Shop footer message (optional)").inputValue(), "Synthetic service desk. Thank you!");
  await desktop.page.getByTestId("quick-logo-preview").waitFor();
  assert.equal(await desktop.page.getByTestId("quick-logo-preview").getAttribute("src"), replacementLogoSource, "replacement logo persists after reload");
  await desktop.page.getByTestId("location-qr").waitFor();

  await saveCatalog(desktop.page, { name: "Synthetic Tea", unit: "Box", price: "160.00", tracksStock: true });
  await desktop.page.getByLabel("Search catalogue to add").fill("Synthetic Tea");
  await desktop.page.getByRole("button", { name: /Synthetic Tea/ }).click();
  await desktop.page.getByLabel("Increase quantity for line 1").click();
  assert.equal(await desktop.page.getByLabel("Item name for line 1").inputValue(), "Synthetic Tea");
  assert.equal(await desktop.page.getByLabel("Unit for line 1").inputValue(), "Box");
  assert.equal(await desktop.page.getByLabel("Unit price for line 1").inputValue(), "160.00");
  assert.equal(await desktop.page.getByLabel("Link line 1 to stock tracking").isChecked(), false, "stock linkage is opt-in");
  await desktop.page.getByRole("spinbutton", { name: "Quantity for line 1" }).fill("2");
  await desktop.page.getByRole("button", { name: "+ Add another item" }).click();
  await desktop.page.getByLabel("Item name for line 2").fill("Synthetic custom item");
  await desktop.page.getByLabel("Unit for line 2").fill("Pack");
  await desktop.page.getByRole("spinbutton", { name: "Quantity for line 2" }).fill("1");
  await desktop.page.getByLabel("Unit price for line 2").fill("5.50");
  await desktop.page.getByRole("button", { name: "+ Add another item" }).click();
  await desktop.page.getByLabel("Item name for line 3").fill("Synthetic optional item");
  await desktop.page.getByLabel("Unit for line 3").fill("Piece");
  await desktop.page.getByRole("spinbutton", { name: "Quantity for line 3" }).fill("1");
  await desktop.page.getByLabel("Unit price for line 3").fill("10.00");
  await desktop.page.getByLabel("Customer name (optional)").fill("Synthetic Customer");
  await desktop.page.getByLabel("Customer phone (optional)").fill("555-0101");
  await desktop.page.locator("details").filter({ hasText: "Optional order, charges and payment details" }).locator("summary").click();
  await desktop.page.getByLabel("Order / service type").fill("Standard service");
  await desktop.page.getByLabel("Counter number / POS").fill("POS-01");
  await desktop.page.getByLabel("Discount amount").fill("10.00");
  await desktop.page.getByLabel("Service charge").fill("5.00");
  await desktop.page.getByLabel("VAT rate").fill("5");
  await desktop.page.getByLabel("Payment method").fill("Cash");
  await desktop.page.getByLabel("Paid amount").fill("100.00");
  await desktop.page.getByText(/BDT\s*346\.78/).waitFor();
  await desktop.page.getByRole("button", { name: "Save draft locally" }).dblclick();
  await desktop.page.getByRole("status").filter({ hasText: "No stock changed" }).waitFor();
  assert.equal(await desktop.page.getByText(/1 saved draft/).count(), 1, "rapid repeat submission keeps one draft");
  await desktop.page.getByText(/Not issued/).waitFor();
  await desktop.page.reload({ waitUntil: "networkidle" });
  await desktop.page.getByRole("button", { name: "Reopen" }).click();
  assert.equal(await desktop.page.getByLabel("Customer name (optional)").inputValue(), "Synthetic Customer");
  await desktop.page.locator("details").filter({ hasText: "Optional order, charges and payment details" }).locator("summary").click();
  assert.equal(await desktop.page.getByLabel("Order / service type").inputValue(), "Standard service", "optional order details persist in drafts");
  assert.equal(await desktop.page.getByLabel("Counter number / POS").inputValue(), "POS-01");
  assert.equal(await desktop.page.getByLabel("Discount amount").inputValue(), "10.00");
  assert.equal(await desktop.page.getByLabel("Service charge").inputValue(), "5.00");
  assert.equal(await desktop.page.getByLabel("VAT rate").inputValue(), "5");
  assert.equal(await desktop.page.getByLabel("Paid amount").inputValue(), "100.00");
  assert.equal(await desktop.page.getByRole("spinbutton", { name: "Quantity for line 1" }).inputValue(), "2");
  await desktop.page.getByText("BDT 346.78", { exact: true }).waitFor();
  await desktop.page.getByLabel("Item name for line 1").fill("à¦®à¦¾à¦›");
  await desktop.page.getByRole("button", { name: "Generate branded A6 PDF" }).click();
  await desktop.page.getByRole("alert").filter({ hasText: "Enter an English version for item 1 name" }).waitFor();
  assert.equal(await desktop.page.getByLabel("Item name for line 1").inputValue(), "à¦®à¦¾à¦›", "PDF refusal preserves the entered text without inventing a translation");
  await desktop.page.getByLabel("Item name for line 1").fill("Synthetic Tea");
  await desktop.page.getByRole("button", { name: "Generate branded A6 PDF" }).click();
  await desktop.page.getByRole("status").filter({ hasText: "Branded A6 PDF generated" }).waitFor();
  const downloadEvent = desktop.page.waitForEvent("download");
  await desktop.page.getByRole("button", { name: "Download PDF" }).click();
  const pdf = await downloadEvent;
  const pdfPath = await pdf.path();
  assert.ok(pdfPath);
  assert.equal((await fs.readFile(pdfPath)).subarray(0, 5).toString("ascii"), "%PDF-");

  await desktop.page.evaluate(() => Object.defineProperty(navigator, "canShare", { configurable: true, value: () => false }));
  await desktop.page.getByRole("button", { name: "Share PDF" }).click();
  await desktop.page.getByRole("alert").filter({ hasText: "DokanTools does not send messages" }).waitFor();

  await desktop.page.locator("details").filter({ hasText: "Backup and restore" }).locator("summary").click();
  const backupDownloadEvent = desktop.page.waitForEvent("download");
  await desktop.page.getByRole("button", { name: "Export local backup" }).click();
  const backupDownload = await backupDownloadEvent;
  const backupPath = await backupDownload.path();
  const backup = JSON.parse(await fs.readFile(backupPath, "utf8"));
  assert.equal(backup.schemaVersion, 5);
  assert.equal(backup.workspace.currency, "BDT");
  assert.ok(backup.workspace.logo_data_url.startsWith("data:image/png;base64,"));
  assert.equal(backup.workspace.map_url, "https://maps.google.com/?q=Synthetic+QA+Shop");
  assert.equal(backup.data.stockMovements.length, 0, "draft workflow has no stock movements");
  assert.equal(backup.data.completedSales.length, 0, "draft workflow has no completed sales");
  assert.equal(backup.data.invoices[0].optional.orderType, "Standard service");
  assert.equal(backup.data.invoices[0].optional.counterReference, "POS-01");
  assert.equal(backup.data.invoices[0].optional.discountMinor, 1000);
  assert.equal(backup.data.invoices[0].optional.serviceChargeMinor, 500);
  assert.equal(backup.data.invoices[0].optional.vatRate, "5");
  assert.equal(backup.data.invoices[0].optional.paidMinor, 10000);
  backup.data.invoices[0].lines[0].name = "à¦®à¦¾à¦›";

  const restored = await freshPage({ width: 1280, height: 900 });
  await restored.page.getByLabel("Restore local backup").setInputFiles({ name: "synthetic-legacy-bengali-draft.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup)) });
  await restored.page.getByRole("status").filter({ hasText: "Backup restored" }).waitFor();
  assert.equal(await restored.page.getByLabel("Shop name").inputValue(), "Synthetic Desktop Shop");
  assert.equal(await restored.page.getByLabel("Google Maps location URL").inputValue(), "https://maps.google.com/?q=Synthetic+QA+Shop");
  assert.equal(await restored.page.getByLabel("Workspace currency").inputValue(), "BDT");
  await restored.page.getByTestId("quick-logo-preview").waitFor();
  assert.equal((await restored.page.getByText(/Not issued/).count()) > 0, true);
  assert.equal(await restored.page.getByText(/1 saved draft/).count(), 1);
  await restored.page.getByLabel("Restore local backup").setInputFiles({ name: "invalid-synthetic-backup.json", mimeType: "application/json", buffer: Buffer.from('{"schemaVersion":5,"workspace":{},"data":{}}') });
  await restored.page.getByRole("alert").filter({ hasText: "INVALID_BACKUP_FORMAT" }).waitFor();
  assert.equal(await restored.page.getByLabel("Shop name").inputValue(), "Synthetic Desktop Shop", "invalid restore leaves the existing profile intact");
  assert.equal(await restored.page.getByText(/1 saved draft/).count(), 1, "invalid restore leaves the existing draft intact");
  await restored.page.getByLabel("Search drafts").fill("Synthetic Customer");
  assert.equal(await restored.page.getByRole("button", { name: "Reopen" }).count(), 1);
  await restored.page.getByRole("button", { name: "Reopen" }).click();
  assert.equal(await restored.page.getByLabel("Item name for line 1").inputValue(), "à¦®à¦¾à¦›", "legacy backup restores the original Bengali text unchanged");
  await restored.page.getByRole("button", { name: "Generate branded A6 PDF" }).click();
  await restored.page.getByRole("alert").filter({ hasText: "Enter an English version for item 1 name" }).waitFor();
  assert.equal(await restored.page.getByLabel("Item name for line 1").inputValue(), "à¦®à¦¾à¦›", "PDF refusal leaves the reopened saved value unchanged");
  await restored.page.locator("details").filter({ hasText: "Backup and restore" }).locator("summary").click();
  const restoredBackupEvent = restored.page.waitForEvent("download");
  await restored.page.getByRole("button", { name: "Export local backup" }).click();
  const restoredBackupDownload = await restoredBackupEvent;
  const restoredBackupPath = await restoredBackupDownload.path();
  const preservedBackup = JSON.parse(await fs.readFile(restoredBackupPath, "utf8"));
  assert.equal(preservedBackup.data.invoices[0].lines[0].name, "à¦®à¦¾à¦›", "export preserves Bengali data when PDF generation was refused");
  await restored.page.getByRole("button", { name: "Duplicate" }).click();
  assert.equal(await restored.page.getByLabel("Customer name (optional)").inputValue(), "Synthetic Customer");
  await restored.page.getByRole("button", { name: "Save draft locally" }).click();
  await restored.page.getByText(/2 saved drafts/).waitFor();
  restored.page.once("dialog", dialog => dialog.dismiss());
  await restored.page.getByRole("button", { name: "Delete" }).first().click();
  assert.equal(await restored.page.getByText(/2 saved drafts/).count(), 1, "dismissed confirmation preserves the draft list");
  restored.page.once("dialog", dialog => dialog.accept());
  await restored.page.getByRole("button", { name: "Delete" }).first().click();
  await restored.page.getByText(/1 saved draft/).waitFor();
  assert.equal(await restored.page.getByRole("button", { name: "Reopen" }).count(), 1, "confirmed deletion removes only the selected draft");
  await desktop.page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), null, { timeout: 10000 });
  await desktop.context.setOffline(true);
  await desktop.page.reload({ waitUntil: "domcontentloaded" });
  await desktop.page.getByRole("heading", { name: "Quick Invoice" }).waitFor();
  assert.equal(await desktop.page.getByLabel("Shop name").inputValue(), "Synthetic Desktop Shop", "saved workspace remains usable offline");
  await desktop.context.setOffline(false);
  await fs.copyFile(pdfPath, path.join(artifacts, `quick-invoice-${artifactLabel}-desktop.pdf`));
  await desktop.page.screenshot({ path: path.join(artifacts, `quick-invoice-${artifactLabel}-desktop.png`), fullPage: true });
  const customLogoSrc = await desktop.page.getByTestId("quick-logo-preview").getAttribute("src");
  await desktop.page.getByRole("button", { name: "Restore default logo" }).click();
  await desktop.page.waitForFunction(src => document.querySelector('[data-testid="quick-logo-preview"]')?.getAttribute("src") !== src, customLogoSrc);
  assert.notEqual(await desktop.page.getByTestId("quick-logo-preview").getAttribute("src"), customLogoSrc, "restoring default removes the custom logo");
  await desktop.page.getByRole("button", { name: "Save shop profile" }).click();
  await desktop.page.getByRole("status").filter({ hasText: "Shop profile saved" }).waitFor();
  await desktop.page.reload({ waitUntil: "networkidle" });
  await desktop.page.getByTestId("quick-logo-preview").waitFor();
  await desktop.page.goto(`${baseURL}/local-invoice/`, { waitUntil: "networkidle" });
  await desktop.page.getByRole("heading", { name: "Local Invoice Workspace" }).waitFor();
  await desktop.page.getByText(/Synthetic Tea/).first().waitFor();
  await restored.context.close();
  await desktop.context.close();

  for (const currency of ["INR", "USD", "EUR"]) await verifyCurrency(browser, currency);

  const mobile = await freshPage({ width: 390, height: 844 });
  await setShop(mobile.page, "EUR", "Mobile");
  await saveShop(mobile.page);
  await mobile.page.getByLabel("Item name for line 1").fill("Mobile custom item");
  await mobile.page.getByRole("spinbutton", { name: "Quantity for line 1" }).fill("1");
  await mobile.page.getByLabel("Unit price for line 1").fill("9.99");
  await mobile.page.getByText("EUR 9.99", { exact: true }).waitFor();
  await mobile.page.getByRole("button", { name: "Generate branded A6 PDF" }).click();
  await mobile.page.getByRole("status").filter({ hasText: "Branded A6 PDF generated" }).waitFor();
  await mobile.page.evaluate(() => Object.defineProperty(navigator, "canShare", { configurable: true, value: () => false }));
  await mobile.page.getByRole("button", { name: "Share PDF" }).click();
  await mobile.page.getByRole("alert").filter({ hasText: "DokanTools does not send messages" }).waitFor();
  const overflow = await mobile.page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(overflow, false, "mobile viewport has no horizontal page overflow");
  await mobile.page.screenshot({ path: path.join(artifacts, `quick-invoice-${artifactLabel}-mobile.png`), fullPage: true });
  await mobile.context.close();

  assert.deepEqual(pageErrors, [], "browser pages report no uncaught errors");
  console.log(JSON.stringify({ status: "PASS", baseURL, cases: ["desktop profile/logo upload, replace, remove and persistence", "validated Maps URL and QR", "catalog/custom lines", "draft save/reload/search/duplicate/delete", "PDF generation/download", "desktop and mobile safe share fallback", "invalid backup preserves data", "backup restore", "offline repeat use", "mobile layout without overflow", "BDT", "INR", "USD", "EUR", "no stock movement", "issuance off", "advanced workspace regression"], artifacts: artifacts }, null, 2));
} finally { await browser.close(); }
