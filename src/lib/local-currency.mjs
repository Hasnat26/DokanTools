export const LOCAL_CURRENCIES = ["BDT", "INR", "PKR", "USD", "EUR", "GBP", "AED", "SAR", "CAD", "AUD", "JPY", "KWD"];

export function isLocalCurrency(value) {
  return LOCAL_CURRENCIES.includes(value);
}

export function currencyFractionDigits(currency = "BDT") {
  if (!isLocalCurrency(currency)) throw new Error("UNSUPPORTED_CURRENCY");
  return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits;
}

export function currencyMinorFactor(currency = "BDT") {
  return 10 ** currencyFractionDigits(currency);
}

export function parseCurrencyMinor(value, currency = "BDT") {
  if (!isLocalCurrency(currency)) return null;
  const digits = currencyFractionDigits(currency);
  const text = String(value ?? "").trim();
  const pattern = digits ? new RegExp(`^(?:0|[1-9]\\d*)(?:\\.\\d{1,${digits}})?$`) : /^(?:0|[1-9]\d*)$/;
  if (!pattern.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  const minor = Number(whole) * currencyMinorFactor(currency) + Number((fraction + "0".repeat(digits)).slice(0, digits) || 0);
  return Number.isSafeInteger(minor) ? minor : null;
}

export function formatLocalCurrency(minor, currency = "BDT") {
  if (!isLocalCurrency(currency)) throw new Error("UNSUPPORTED_CURRENCY");
  if (!Number.isSafeInteger(minor)) return "—";
  const factor = currencyMinorFactor(currency);
  return new Intl.NumberFormat("en", { style: "currency", currency, currencyDisplay: "code" }).format(minor / factor).replace(/[\u00a0\u202f]/g, " ");
}

export function formatCurrencyInput(minor, currency = "BDT") {
  if (!Number.isSafeInteger(minor) || !isLocalCurrency(currency)) return "";
  return (minor / currencyMinorFactor(currency)).toFixed(currencyFractionDigits(currency));
}
