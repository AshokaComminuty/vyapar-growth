export interface ParsedPdfOrder {
  externalOrderId: string;
  awb?: string;
  sku: string;
  pincode: string;
  paymentMode: 'COD' | 'PREPAID';
  amount: number | null;
  amountMissing: boolean;
}

export function parseThermalLabelText(txt: string, pageIndex = 1): ParsedPdfOrder | null {
  const oid = (txt.match(/(OD\d{10,25})/) || [])[1];
  const awb = (txt.match(/AWB\s*No\.?\s*(\d{10,20})/i) || [])[1];
  const pin = (txt.match(/\b(\d{6})\b/) || [])[1] || '000000';
  const isCOD = /\bCOD\b/i.test(txt);
  const skuMatch = txt.match(/1\s+([A-Za-z0-9_-]{3,24})\s*\|/);
  const totalMatch = txt.match(/Total\s+[\d.]+\s+[\d.]+\s+[\d.]+\s+[\d.]+\s+([\d.]+)/i);

  if (!oid && !skuMatch) return null;

  const parsedAmt = totalMatch ? Math.round(parseFloat(totalMatch[1])) : null;
  return {
    externalOrderId: oid || `PDF-PAGE-${pageIndex}`,
    awb,
    sku: skuMatch ? skuMatch[1] : 'UNKNOWN-SKU',
    pincode: pin,
    paymentMode: isCOD ? 'COD' : 'PREPAID',
    amount: parsedAmt,
    amountMissing: parsedAmt === null,
  };
}
