import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

test("Next.js is configured for static export and Cloudflare Pages output", () => {
  const config = readFileSync("next.config.mjs", "utf8");
  const wrangler = readFileSync("wrangler.toml", "utf8");
  assert.match(config, /output:\s*"export"/);
  assert.match(config, /trailingSlash:\s*true/);
  assert.match(wrangler, /pages_build_output_dir\s*=\s*"\.\/out"/);
});

test("static app has no invoice API route handlers or dynamic public shop route", () => {
  assert.equal(existsSync("src/app/api/invoices/route.ts"), false);
  assert.equal(existsSync("src/app/api/invoices/[invoiceId]/route.ts"), false);
  assert.equal(existsSync("src/app/shop/[shopId]/page.tsx"), false);
  assert.equal(existsSync("src/app/shop/page.tsx"), true);
});

test("local invoice route is browser-only and keeps issuance disabled", () => {
  const page = readFileSync("src/app/local-invoice/page.tsx", "utf8");
  const guard = readFileSync("src/lib/invoice-issuance-guard.mjs", "utf8");
  assert.doesNotMatch(page, /@\/lib\/supabase|\/api\/invoices/);
  assert.match(page, /localFirstStore\.saveInvoice/);
  assert.match(page, /createDraftMemoPdf/);
  assert.match(page, /sharePdfFile/);
  assert.match(guard, /INVOICE_ISSUANCE_ENABLED = false/);
});

test("Quick Invoice is primary, browser-local, branded and draft-only", () => {
  const page = readFileSync("src/app/quick-invoice/page.tsx", "utf8");
  const header = readFileSync("src/components/Header.tsx", "utf8");
  const home = readFileSync("src/app/page.tsx", "utf8");
  const store = readFileSync("src/lib/local-first-store.mjs", "utf8");
  assert.doesNotMatch(page, /@\/lib\/supabase|\/api\/invoices|recordCompletedSale|recordPurchaseReceipt/);
  assert.match(page, /normalizeLogoInBrowser/);
  assert.match(page, /validateGoogleMapsUrl/);
  assert.match(page, /QRCode\.toDataURL\(validUrl/);
  assert.match(page, /createDraftMemoPdf/);
  assert.match(page, /localFirstStore\.saveInvoice/);
  assert.match(page, /Quick Invoice stages/);
  for (const screen of ["Shop Setup", "Product Catalogue", "Generate Invoice", "Draft History", "Backup"]) assert.ok(page.includes(screen), `Missing workflow screen ${screen}`);
  assert.match(page, /Select products from the catalogue before creating a new invoice/);
  assert.match(page, /Share Shop Catalogue \(unavailable\)/);
  assert.match(page, /Public hosting is not enabled/);
  assert.match(page, /Search drafts/);
  assert.match(page, /duplicateDraft/);
  assert.match(page, /Delete this saved draft\?/);
  assert.match(store, /const DB_VERSION = 3;/, "Phase A keeps the existing IndexedDB version and record stores");
  assert.match(page, /stock_tracking: catalogTracksStock/);
  assert.match(page, /DRAFT ONLY · ISSUANCE OFF/);
  assert.match(header, /pathname === "\/quick-invoice"/);
  assert.match(home, /href="\/quick-invoice\/"/);
});

test("browser-local route skips shared-header Supabase authentication requests", () => {
  const header = readFileSync("src/components/Header.tsx", "utf8");
  assert.match(header, /pathname === "\/local-invoice" \|\| pathname === "\/local-invoice\/" \|\| pathname === "\/quick-invoice"/);
  assert.match(header, /if \(isLocalWorkspace\) \{[\s\S]*?return;[\s\S]*?supabase\.auth\.getUser\(\)/);
});

test("local invoice action feedback is visible, live, and reports async progress", () => {
  const page = readFileSync("src/app/local-invoice/page.tsx", "utf8");
  assert.match(page, /role="status" className="text-sm text-green-800"/);
  assert.match(page, /aria-live="polite" aria-atomic="true"/);
  assert.match(page, /role="alert" aria-live="assertive" aria-atomic="true"/);
  for (const message of [
    "Saving shop profile…",
    "Creating product…",
    "Creating customer…",
    "Saving draft to this browser…",
    "Generating A6 PDF…",
    "Preparing local JSON backup…",
    "Reading and validating backup…",
  ]) assert.ok(page.includes(message), `Missing in-progress announcement: ${message}`);
  for (const action of ["shopProfile", "product", "customer", "draft", "pdfGeneration", "pdfDownload", "pdfShare", "backupExport", "backupImport"]) {
    assert.ok(page.includes(`formatLocalInvoiceFailure("${action}"`), `Missing visible failure handling for ${action}`);
  }
  assert.match(page, /disabled=\{busy\}/);
});

test("local PDF fallback gives manual WhatsApp attachment guidance without claiming delivery", () => {
  const page = readFileSync("src/app/local-invoice/page.tsx", "utf8");
  assert.match(page, /Download the PDF, open WhatsApp, choose a chat, attach it as a Document/);
  assert.match(page, /DokanTools cannot confirm delivery/);
  assert.match(page, /DokanTools cannot confirm that a message or attachment was sent or delivered/);
});

test("local invoice rows keep stable identities and show calculation validation", () => {
  const page = readFileSync("src/app/local-invoice/page.tsx", "utf8");
  assert.match(page, /key=\{line\.rowKey\}/);
  assert.match(page, /updateLine\(line\.rowKey,/);
  assert.match(page, /removeLocalInvoiceLine\(current,\s*line\.rowKey\)/);
  assert.match(page, /localInvoiceValidationMessage\(calculation\.reason\)/);
});

test("PWA manifest and service worker are present", () => {
  assert.equal(existsSync("public/manifest.webmanifest"), true);
  assert.equal(existsSync("public/sw.js"), true);
  assert.equal(existsSync("public/offline.html"), true);
  const worker = readFileSync("public/sw.js", "utf8");
  assert.match(worker, /dokantools-shell-v1/);
  assert.match(worker, /\/local-invoice\//);
  assert.match(worker, /\/quick-invoice\//);
  const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));
  assert.equal(manifest.start_url, "/quick-invoice/");
  const previewSmoke = readFileSync("scripts/verify-cloudflare-preview.mjs", "utf8");
  assert.match(previewSmoke, /path: "quick-invoice\/", label: "Quick Invoice route"/);
  assert.match(previewSmoke, /manifest\.start_url !== "\/quick-invoice\/"/);
  assert.match(previewSmoke, /manifest\.scope !== "\/"/);
  assert.match(previewSmoke, /offline fallback/);
});
