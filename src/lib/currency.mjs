export const SUPPORTED_CURRENCIES = Object.freeze([
  { code: "BDT", label: "Bangladeshi taka", locale: "en-BD" },
  { code: "INR", label: "Indian rupee", locale: "en-IN" },
  { code: "USD", label: "US dollar", locale: "en-US" },
  { code: "EUR", label: "Euro", locale: "en-IE" },
]);

const CURRENCY_BY_CODE = new Map(SUPPORTED_CURRENCIES.map((currency) => [currency.code, currency]));

export function isCurrencyCode(value) {
  return typeof value === "string" && CURRENCY_BY_CODE.has(value);
}

export function normalizeCurrencyCode(value) {
  return isCurrencyCode(value) ? value : "BDT";
}

export function currencyLabel(value) {
  const code = normalizeCurrencyCode(value);
  const currency = CURRENCY_BY_CODE.get(code);
  return `${code} — ${currency.label}`;
}

export function formatMoney(value, currencyCode = "BDT") {
  const code = normalizeCurrencyCode(currencyCode);
  const currency = CURRENCY_BY_CODE.get(code);
  const number = Number(value ?? 0);
  const amount = Number.isFinite(number) ? number : 0;
  const baseOptions = {
    style: "currency",
    currency: code,
    currencyDisplay: "code",
  };
  const fractionDigits = new Intl.NumberFormat(currency.locale, baseOptions).resolvedOptions().maximumFractionDigits;
  return new Intl.NumberFormat(currency.locale, {
    ...baseOptions,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount).replace(/[\u00a0\u202f]/g, " ");
}
