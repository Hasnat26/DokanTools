import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { currencyLabel, formatMoney, isCurrencyCode, normalizeCurrencyCode, SUPPORTED_CURRENCIES } from "../src/lib/currency.mjs";

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");

test("the supported shop currencies and two-decimal display are explicit", () => {
  assert.deepEqual(SUPPORTED_CURRENCIES.map(({ code }) => code), ["BDT", "INR", "USD", "EUR"]);
  assert.deepEqual(
    SUPPORTED_CURRENCIES.map(({ code }) => formatMoney(123456.5, code)),
    ["BDT 123,456.50", "INR 1,23,456.50", "USD 123,456.50", "EUR 123,456.50"],
  );
  assert.equal(formatMoney(1, "EUR"), "EUR 1.00");
  assert.equal(formatMoney("1.239", "USD"), "USD 1.24");
});

test("legacy and invalid currency values safely retain the BDT default", () => {
  assert.equal(isCurrencyCode("BDT"), true);
  assert.equal(isCurrencyCode("CAD"), false);
  assert.equal(normalizeCurrencyCode(undefined), "BDT");
  assert.equal(formatMoney(1234.5), "BDT 1,234.50");
  assert.equal(formatMoney(1234.5, "CAD"), "BDT 1,234.50");
  assert.equal(currencyLabel("INR"), "INR — Indian rupee");
});

test("shop creation persists the selected base currency and existing shops default to BDT", () => {
  const setup = read("../src/app/dashboard/page.tsx");
  const shopTypes = read("../src/lib/supabase.ts");
  const schema = read("../supabase/schema.sql");
  const migration = read("../supabase/migrations/20261218_shop_base_currency.sql");

  assert.match(setup, /currency_code:\s*"BDT"/);
  assert.match(setup, /currency_code:data\.currency_code\|\|"BDT"/);
  assert.match(setup, /\.from\("shops"\)\.insert\(\{\.\.\.form,user_id:userId\}\)/);
  assert.match(setup, /SUPPORTED_CURRENCIES\.map/);
  assert.match(shopTypes, /currency_code:\s*CurrencyCode/);
  assert.match(schema, /currency_code text not null default 'BDT' check \(currency_code in \('BDT','INR','USD','EUR'\)\)/i);
  assert.match(migration, /add column if not exists currency_code text not null default 'BDT'/i);
  assert.match(migration, /set currency_code = 'BDT'\s+where currency_code is null/i);
});

test("currency cannot be edited after shop creation or reinterpret existing stored amounts", () => {
  const migration = read("../supabase/migrations/20261218_shop_base_currency.sql");
  const setup = read("../src/app/dashboard/page.tsx");

  assert.match(migration, /create trigger shops_currency_immutable\s+before update of currency_code on public\.shops/i);
  assert.match(migration, /Shop currency is locked after creation/i);
  assert.doesNotMatch(migration, /grant update\s*\([^)]*currency_code/i);
  assert.doesNotMatch(migration, /update public\.(?:memos|baki_entries|stock_items|item_catalog)/i);
  assert.match(setup, /It is locked after shop creation/);
  assert.match(setup, /Base currency is locked after shop creation/);
});

test("all existing monetary screens pass the shop currency to the formatter", () => {
  const files = [
    "../src/app/dashboard/baki/page.tsx",
    "../src/app/dashboard/stock/page.tsx",
    "../src/app/dashboard/memo/page.tsx",
    "../src/app/shop/[shopId]/page.tsx",
  ];
  for (const file of files) {
    const source = read(file);
    assert.match(source, /const currencyCode=shop\?\.currency_code\?\?"BDT"/);
    const calls = [...source.matchAll(/money\(/g)];
    assert.ok(calls.length > 0, `${file} has money displays`);
    for (const call of calls) {
      let depth = 1;
      let commaAtTop = false;
      const start = call.index + "money(".length;
      for (let i = start; i < source.length; i++) {
        if (source[i] === "(") depth++;
        else if (source[i] === ")") {
          depth--;
          if (depth === 0) break;
        } else if (source[i] === "," && depth === 1) commaAtTop = true;
      }
      assert.equal(commaAtTop, true, `${file} money call at ${call.index} must include currencyCode`);
      assert.match(source.slice(start, start + 180), /currencyCode/);
    }
  }
});

test("public shop view and memo PDF/share include the stored ISO currency code", () => {
  const schema = read("../supabase/schema.sql");
  const migration = read("../supabase/migrations/20261218_shop_base_currency.sql");
  const publicPage = read("../src/app/shop/[shopId]/page.tsx");
  const memoPage = read("../src/app/dashboard/memo/page.tsx");

  assert.match(schema, /created_at, currency_code\s+from public\.shops/i);
  assert.match(migration, /created_at, currency_code\s+from public\.shops/i);
  assert.match(publicPage, /created_at,currency_code/);
  assert.match(publicPage, /Currency: \{currencyCode\}/);
  assert.match(memoPage, /Currency: \$\{currencyCode\}/);
  assert.match(memoPage, /money\(m\.total_amount,currencyCode\)/);
  assert.match(memoPage, /money\(m\.due_amount,currencyCode\)/);
});
