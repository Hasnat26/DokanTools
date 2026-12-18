import type { jsPDF } from "jspdf";
type PdfShop = { name: string; owner?: string; address?: string; phone?: string; bin?: string; footerMessage?: string; footer_message?: string; mapUrl?: string };
type PdfCustomer = { name?: string; phone?: string };
type LegacyPdfData = {
  currency?: string; shop: PdfShop; customer?: PdfCustomer;
  lines: Array<{ name: string; quantity: string; unit: string; unitPrice: string; lineTotal: string }>;
  totals: { subtotal: string; discount: string | null; tax: string | null; taxLabel: string | null; grandTotal: string; paid: string | null; due: string | null };
  qrDataUrl?: string; logoDataUrl?: string;
};
type QuickInvoicePdfData = {
  currency?: string; shop: PdfShop; customer?: PdfCustomer; optional?: Record<string, unknown>;
  lines: Array<{ name: string; quantity: string; unit: string; unitPriceMinor: number; lineTotalMinor: number }>;
  totals: { subtotalMinor: number; discountMinor: number; serviceChargeMinor: number; vatMinor: number; vatRate: string; vatInclusive: boolean; grandTotalMinor: number; paidMinor: number | null; dueMinor: number | null };
  shopQrDataUrl?: string; creditQrDataUrl?: string; creditLogoDataUrl?: string; creditDestination?: string; draftReference?: string; createdAt?: string; logoDataUrl?: string;
};
export function createDraftMemoPdf(data: LegacyPdfData | QuickInvoicePdfData): jsPDF;
