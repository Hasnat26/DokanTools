import type { jsPDF } from "jspdf";
export type DraftMemoPdfData = {
  shop: { name: string; owner?: string; address?: string; phone?: string; mapUrl?: string; /** Owner-entered VAT/BIN. Printed only when present; never invented. */ taxId?: string; taxIdLabel?: string };
  invoice?: { number?: string; issuedAt?: Date | string | number; table?: string; customer?: string };
  lines: Array<{ name: string; englishName?: string; quantity: string; unit: string; englishUnit?: string; unitPrice: string; lineTotal: string }>;
  totals: { subtotal: string; discount: string | null; serviceCharge?: string | null; serviceChargeLabel?: string | null; tax: string | null; taxLabel: string | null; grandTotal: string; paid: string | null; due: string | null };
  payment?: { method?: string; txnId?: string };
  qrDataUrl?: string; logoDataUrl?: string;
  /** Defaults to true (prints a DRAFT notice). Pass false only for an issued invoice. */
  draft?: boolean;
  /** LEGACY A6 path only (dashboard/draft-memo). The local invoice path uses createInvoicePdf, which can never produce a second page. Opt-in: continue the item table on extra A6 pages instead of throwing an overflow error. Default false (one A6 slip). */
  allowContinuation?: boolean;
};
export class NonEnglishTextError extends Error { field: string; value: string }
export function formatInvoiceDateTime(value: Date | string | number, timeZone?: string): { date: string; time: string };
export function formatInvoiceNumber(sequence: number, prefix?: string): string;
export function createDraftMemoPdf(data: DraftMemoPdfData): jsPDF;
export function safe(value: unknown): string;
export const PRINTABLE: RegExp;
export function english(value: unknown, field: string): string;
