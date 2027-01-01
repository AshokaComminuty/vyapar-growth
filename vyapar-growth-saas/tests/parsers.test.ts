import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseOrdersCsv } from '../src/lib/parsers/csvParser';
import { parseThermalLabelText } from '../src/lib/parsers/pdfParser';
import { evaluateRtoRisk } from '../src/lib/rtoEngine';

test('PapaParse handles quoted commas in Indian addresses', () => {
  const ordersCsv = fs.readFileSync(path.join(__dirname, '../fixtures/flipkart_orders.csv'), 'utf-8');
  const parsed = parseOrdersCsv(ordersCsv);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.data.length, 4);
  assert.equal(parsed.data[0].pincode, '629161');
  assert.match(parsed.data[0].address ?? '', /Eanchakode, near CSI Church/);
});

test('PDF parser flags amountMissing instead of guessing ₹499 or ₹1499', () => {
  const sampleLabel = 'Delhivery E2E COD OD439497784766279100 1 FASTXUSB | OTG Adapter 629161';
  const parsed = parseThermalLabelText(sampleLabel, 1);
  assert.ok(parsed);
  assert.equal(parsed.externalOrderId, 'OD439497784766279100');
  assert.equal(parsed.amount, null);
  assert.equal(parsed.amountMissing, true);
});

test('RTO engine scores repeat-RTO pincode and high-value COD as HIGH', () => {
  const risk = evaluateRtoRisk(
    {
      externalId: 'OD339556718393288100',
      sku: 'KS_T8Smart',
      amount: 1499,
      paymentMode: 'COD',
      pincode: '756121',
      city: 'Bhadrak',
      address: 'Near Kali Temple',
    },
    { rtoPincodes: new Set(['756121']), rtoSkus: new Set(['KS_T8Smart']) }
  );
  assert.equal(risk.riskLevel, 'HIGH');
  assert.ok(risk.reasons.some((r) => r.includes('Repeat-RTO Pincode')));
});

test('PapaParse strips ₹ and commas from Indian currency amounts', () => {
  const csv = 'order_id,sku,amount,payment_mode,pincode,city,address\nOD-99,SKU-1,"₹1,499",COD,306603,Pali,"12, MG Road, Nadol"';
  const parsed = parseOrdersCsv(csv);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.data[0].amount, 1499);
  assert.equal(parsed.data[0].address, '12, MG Road, Nadol');
});
