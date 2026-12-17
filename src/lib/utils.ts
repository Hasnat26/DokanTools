import { formatMoney, type CurrencyCode } from "./currency.mjs";

export { SUPPORTED_CURRENCIES, currencyLabel, isCurrencyCode, normalizeCurrencyCode } from "./currency.mjs";
export type { CurrencyCode } from "./currency.mjs";

export const money = (value: number | string | null | undefined, currencyCode: CurrencyCode = "BDT") =>
  formatMoney(value, currencyCode);

export function normalizeBdPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return `88${digits}`;
  return `88${digits}`;
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}
