// Synthetic fixtures based on exact historical source shapes.
// Provenance: feat/slip-format-and-logo at d33a5cce207e72addff4fd1e79a20f84022baf95.
// See docs/engineering-history/REUSABLE-CODE-INVENTORY.md for the source disposition.
const timestamp = "2026-12-17T00:00:00.000Z";

export function makeHistoricalV1AdditiveBackup(workspaceId = "synthetic-historical-workspace") {
  return {
    schemaVersion: 1,
    exportedAt: timestamp,
    workspace: {
      id: workspaceId,
      name: "Synthetic Historical Shop",
      address: "QA only",
      phone: "",
      created_at: timestamp,
      updated_at: timestamp,
      shop_type: "retail",
      tax_id: "",
      map_link: "",
      service_default: "0",
      logo_data_url: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAAJklEQVR4nO3NMQ0AAAwDoPo33arYsQQMkB6LQCAQCgUAg+BIMi1X0pjxKe0gAAAAASUVORK5CYII=",
      paper_size: "80mm",
      settings_version: 3,
    },
    data: {
      products: [{
        id: `${workspaceId}-product`, workspace_id: workspaceId,
        name: "Synthetic Rice", unit: "kg", unitPrice: "25.50",
        created_at: timestamp, updated_at: timestamp,
      }],
      customers: [{
        id: `${workspaceId}-customer`, workspace_id: workspaceId,
        name: "Synthetic Customer", phone: "",
        created_at: timestamp, updated_at: timestamp,
      }],
      invoices: [{
        id: `${workspaceId}-invoice`, workspace_id: workspaceId,
        schema_version: 1, status: "draft", revision: 1,
        created_at: timestamp, updated_at: timestamp,
        shop: { name: "Synthetic Historical Shop", address: "QA only", phone: "" },
        customer: { name: "Synthetic Customer", phone: "" },
        lines: [{ name: "Synthetic Rice", quantity: "2", unit: "kg", unitPrice: "25.50" }],
        total_minor: 5100,
        pdf_artifact: null,
        invoice_number: "INV-000007",
        invoice_number_assigned_at: timestamp,
        billing: { service_rate: "0.00", vat_rate: "0.00", discount: "", tax_id: "" },
        payment: { method: "cash", txn_id: "", paid: "" },
      }],
    },
  };
}

export function makeHistoricalBillingAdjustedBackup(workspaceId = "synthetic-billing-workspace") {
  const backup = makeHistoricalV1AdditiveBackup(workspaceId);
  // Historical local-invoice/page.tsx stores ok.calc.grandTotalMinor in total_minor.
  // This synthetic amount represents a positive service charge on the 5100 minor-unit subtotal.
  backup.data.invoices[0].billing.service_rate = "5.00";
  backup.data.invoices[0].total_minor = 5355;
  return backup;
}
