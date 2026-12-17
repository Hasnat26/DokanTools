export type CurrencyCode = "BDT" | "INR" | "USD" | "EUR";

export const SUPPORTED_CURRENCIES: readonly {
  code: CurrencyCode;
  label: string;
  locale: string;
}[];

export function isCurrencyCode(value: unknown): value is CurrencyCode;
export function normalizeCurrencyCode(value: unknown): CurrencyCode;
export function currencyLabel(value: unknown): string;
export function formatMoney(value: number | string | null | undefined, currencyCode?: unknown): string;
