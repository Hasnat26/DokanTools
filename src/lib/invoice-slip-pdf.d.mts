import type { jsPDF } from "jspdf";
import type { DraftMemoPdfData } from "./draft-memo-pdf.mjs";
export type PaperId = "slip80" | "slip58" | "a6";
export type PaperSpec = { id: PaperId; label: string; bn: string; width: number; height?: number; margin: number };
export const PAPER_SIZES: Record<PaperId, PaperSpec>;
export const PAPER_IDS: PaperId[];
export const DEFAULT_PAPER: PaperId;
export const MIN_SLIP_HEIGHT_MM: number;
export const MAX_SLIP_HEIGHT_MM: number;
export function normalizePaper(id: unknown): PaperId;
export class InvoiceOverflowError extends Error { code: "A6_OVERFLOW" | "SLIP_TOO_LONG"; paper: string }
export { NonEnglishTextError } from "./draft-memo-pdf.mjs";
/** `allowContinuation` is intentionally not honoured: this generator can never produce a second page. */
export function createInvoicePdf(data: Omit<DraftMemoPdfData, "allowContinuation">, options?: { paper?: PaperId }): jsPDF;
