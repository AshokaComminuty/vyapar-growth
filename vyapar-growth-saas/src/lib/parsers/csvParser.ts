import Papa from 'papaparse';
import { OrderInput } from '../rtoEngine';

export interface CsvParseResult<T> {
  ok: boolean;
  data: T[];
  error?: string;
}

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, '_');
}

export function parseOrdersCsv(csvText: string): CsvParseResult<OrderInput> {
  const parsed = Papa.parse<Record<string, string>>(csvText.trim(), {
    header: true,
    skipEmptyLines: true,
    transformHeader: normalizeHeader,
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    return { ok: false, data: [], error: `CSV parse error: ${parsed.errors[0].message}` };
  }

  const headers = parsed.meta.fields ?? [];
  const hasOrderId = headers.some((h) => ['order_id', 'order_item_id', 'sub_order_no'].includes(h));
  if (!hasOrderId) {
    return {
      ok: false,
      data: [],
      error: 'Missing required column: order_id / order_item_id / sub_order_no.',
    };
  }

  const orders: OrderInput[] = parsed.data.map((row, idx) => {
    const rawMode = (row.payment_mode || row.payment_type || 'COD').toUpperCase();
    const rawPhone = (row.phone || row.customer_phone || row.mobile || '').replace(/\D/g, '').slice(-10);
    const rawAmtStr = (row.amount || row.selling_price || row.total_amount || row.total || '').replace(/[₹,\s]/g, '');
    const rawAmt = parseFloat(rawAmtStr);
    const amount = Number.isFinite(rawAmt) ? Math.round(rawAmt) : 0;

    return {
      externalId: row.order_id || row.order_item_id || row.sub_order_no || `ORD-${idx + 1}`,
      sku: row.sku || row.supplier_sku || row.fsn || 'UNKNOWN',
      amount,
      paymentMode: rawMode === 'COD' ? 'COD' : 'PREPAID',
      pincode: (row.pincode || row.pin_code || '000000').replace(/\D/g, '').slice(0, 6) || '000000',
      city: row.city || row.buyer_city || 'India',
      address: row.address || row.shipping_address || '',
      customerPhone: rawPhone.length === 10 ? rawPhone : undefined,
    };
  });

  return { ok: true, data: orders };
}

export function exportOrdersCsv(rows: Record<string, unknown>[]): string {
  return Papa.unparse(rows);
}
