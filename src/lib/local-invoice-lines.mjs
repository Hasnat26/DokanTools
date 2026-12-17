export function removeLocalInvoiceLine(lines, rowKey) {
  return lines.filter(line => line.rowKey !== rowKey);
}
