const ACTION_LABELS = {
  shopProfile: "save the shop profile",
  product: "save the product",
  customer: "save the customer",
  draft: "save the draft",
  draftDelete: "delete the draft",
  productDelete: "delete the product",
  customerDelete: "delete the customer",
  pdfGeneration: "generate the PDF",
  pdfDownload: "start the PDF download",
  pdfShare: "share the PDF",
  backupExport: "export the backup",
  backupImport: "import the backup",
  backupToDrive: "back up to Google Drive",
  driveRestore: "restore the Google Drive backup",
  driveDisconnect: "disconnect Google Drive",
};

const ERROR_DETAILS = {
  LOCAL_STORAGE_UNAVAILABLE: "IndexedDB is not available in this browser.",
  LOCAL_DB_OPEN_FAILED: "The browser could not open local storage.",
  LOCAL_DB_UPGRADE_BLOCKED: "Another open DokanTools tab is blocking the local storage upgrade. Close other tabs and retry.",
  LOCAL_DB_TRANSACTION_FAILED: "The browser could not finish the local storage transaction.",
  LOCAL_RECORD_READ_FAILED: "The browser could not read the saved record.",
  LOCAL_RECORD_LIST_FAILED: "The browser could not load saved records.",
  LOCAL_RECORD_NOT_FOUND: "The saved record could not be found.",
  WORKSPACE_READ_FAILED: "The browser could not load the local shop profile.",
  WORKSPACE_ID_REQUIRED: "The local shop profile is missing its identifier.",
  WORKSPACE_MISMATCH: "The record belongs to a different local workspace.",
  SECURE_RANDOM_UNAVAILABLE: "This browser cannot create a secure local identifier.",
  INVALID_PRODUCT: "Check the product name, unit, and positive price, then try again.",
  INVALID_BACKUP_FORMAT: "The selected file is not a valid DokanTools backup.",
  INVALID_BACKUP_RECORD: "The backup contains an invalid or duplicate record.",
  INVALID_BACKUP_PRODUCT: "The backup contains a product with invalid details.",
  INVALID_BACKUP_CUSTOMER: "The backup contains a customer with invalid details.",
  INVALID_BACKUP_INVOICE: "The backup contains a draft with invalid details or totals.",
  RESTORE_OPTIONS_INVALID: "The backup could not be merged with the selected restore options.",
  DRIVE_AUTH_REQUIRED: "Google Drive authorization is required.",
  DRIVE_AUTH_EXPIRED: "Google Drive authorization expired. Reconnect and try again.",
  DRIVE_ACCESS_DENIED: "Google Drive denied access to the backup.",
  DRIVE_FILE_NOT_FOUND: "The Google Drive backup could not be found.",
  DRIVE_BACKUP_NOT_FOUND: "No Google Drive backup was found.",
  DRIVE_BACKUP_INVALID_JSON: "The Google Drive backup could not be read as JSON.",
  DRIVE_NETWORK_ERROR: "Google Drive could not be reached. Check the connection and retry.",
  DRIVE_QUOTA_OR_RATE_LIMIT: "Google Drive is temporarily limiting requests. Wait and retry.",
  DRIVE_RATE_LIMITED: "Google Drive is temporarily limiting requests. Wait and retry.",
  DRIVE_SERVICE_UNAVAILABLE: "Google Drive is temporarily unavailable. Retry later.",
  DRIVE_REQUEST_FAILED: "Google Drive did not complete the request.",
  DRIVE_DISCONNECT_FAILED: "Google Drive authorization could not be revoked.",
  DRIVE_DISCONNECT_NETWORK_ERROR: "Google Drive could not be reached to revoke authorization.",
  LOCAL_PDF_GENERATION_FAILED: "The browser did not create a valid PDF file.",
  PDF_STALE_CONTENT: "The PDF content changed during generation. Generate it again.",
};

export function formatLocalInvoiceFailure(action, cause) {
  const label = ACTION_LABELS[action] || "complete this action";
  const rawDetail = cause instanceof Error ? cause.message.trim() : "";
  const detail = ERROR_DETAILS[rawDetail] || (/^[A-Z0-9]+(?:_[A-Z0-9]+)+$/.test(rawDetail)
    ? "The browser reported an internal error. Try again, and check that local storage is available."
    : rawDetail);
  return detail
    ? `Could not ${label}. ${detail}`
    : `Could not ${label}. Please try again.`;
}

const VALIDATION_MESSAGES = {
  EMPTY_INVOICE: "Add at least one complete invoice line to calculate a total.",
  ITEM_NAME_REQUIRED: "Enter an item name on each line, or remove unused lines.",
  INVALID_QUANTITY: "Enter a quantity greater than zero with up to 3 decimal places.",
  INVALID_LINE: "Enter a valid quantity and a positive unit price with up to 2 decimal places.",
  INVALID_LINE_AMOUNT: "This line total is outside the supported range.",
  TOTAL_OVERFLOW: "The invoice total is outside the supported range.",
};

export function localInvoiceValidationMessage(reason) {
  return VALIDATION_MESSAGES[reason] ||
    "Complete each invoice line with an item name, valid quantity, and positive unit price.";
}
