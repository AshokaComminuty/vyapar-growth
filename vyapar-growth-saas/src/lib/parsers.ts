import { OrderInput } from './rtoEngine';

export interface ParseResult<T> {
  ok: boolean;
  data: T[];
  error?: string;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

export function parseMarketplaceOrdersCsv(csvText: string): ParseResult<OrderInput> {
  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) {
    return { ok: false, data: [], error: 'CSV is empty or missing data rows.' };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  const hasOrderId = headers.some((h) => ['order_id', 'order_item_id', 'sub_order_no'].includes(h));
  if (!hasOrderId) {
    return { ok: false, data: [], error: 'Missing required column: order_id / order_item_id / sub_order_no.' };
  }

  const orders: OrderInput[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? '';
    });

    const rawMode = (row.payment_mode || row.payment_type || 'COD').toUpperCase();
    const rawPhone = (row.phone || row.customer_phone || row.mobile || '').replace(/\D/g, '').slice(-10);

    orders.push({
      externalId: row.order_id || row.order_item_id || row.sub_order_no || `ORD-${i}`,
      sku: row.sku || row.fsn || 'UNKNOWN',
      amount: Math.round(parseFloat(row.amount || row.selling_price || row.total || '0') || 0),
      paymentMode: rawMode === 'COD' ? 'COD' : 'PREPAID',
      pincode: (row.pincode || row.pin_code || '000000').slice(0, 6),
      city: row.city || row.buyer_city || 'India',
      address: row.address || row.shipping_address,
      customerPhone: rawPhone.length === 10 ? rawPhone : undefined,
    });
  }

  return { ok: true, data: orders };
}

export function parseRtoHistoryCsv(csvText: string): ParseResult<{ pincode: string; sku: string }> {
  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) {
    return { ok: false, data: [], error: 'RTO History CSV is empty.' };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  const rows: { pincode: string; sku: string }[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? '';
    });
    const pincode = (row.pincode || row.pin_code || '').slice(0, 6);
    const sku = row.sku || row.fsn || '';
    if (pincode || sku) {
      rows.push({ pincode, sku });
    }
  }
  return { ok: true, data: rows };
}
