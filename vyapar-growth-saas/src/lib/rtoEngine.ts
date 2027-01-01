export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface OrderInput {
  externalId: string;
  sku: string;
  amount: number;
  paymentMode: 'COD' | 'PREPAID';
  pincode: string;
  city: string;
  address?: string;
  customerPhone?: string;
}

export interface RtoContext {
  rtoPincodes: Set<string>;
  rtoSkus: Set<string>;
  highCodThreshold?: number;
}

export interface RiskResult {
  riskLevel: RiskLevel;
  score: number;
  reasons: string[];
}

export function evaluateRtoRisk(order: OrderInput, ctx: RtoContext): RiskResult {
  if (order.paymentMode === 'PREPAID') {
    return { riskLevel: 'LOW', score: 0, reasons: ['Prepaid order'] };
  }

  const threshold = ctx.highCodThreshold ?? 1200;
  const reasons: string[] = [];
  let score = 0;

  if (order.amount >= threshold) {
    score += 35;
    reasons.push(`High-value COD (₹${order.amount})`);
  }
  if (ctx.rtoPincodes.has(order.pincode)) {
    score += 40;
    reasons.push(`Repeat-RTO Pincode (${order.pincode})`);
  }
  if (ctx.rtoSkus.has(order.sku)) {
    score += 30;
    reasons.push(`High-RTO SKU (${order.sku})`);
  }
  if (!/^\d{6}$/.test(order.pincode) || order.pincode === '000000') {
    score += 25;
    reasons.push('Missing/invalid 6-digit pincode');
  }
  if (order.address !== undefined && order.address.trim().length < 20) {
    score += 25;
    reasons.push('Incomplete/short address');
  }

  if (reasons.length === 0) {
    reasons.push('Standard COD order');
  }

  const riskLevel: RiskLevel = score >= 60 ? 'HIGH' : score >= 30 ? 'MEDIUM' : 'LOW';
  return { riskLevel, score, reasons };
}
