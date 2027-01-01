import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const secret = process.env.SHOPIFY_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'SHOPIFY_WEBHOOK_SECRET not configured' }, { status: 500 });
  }

  const rawBody = await req.text();
  const hmacHeader = req.headers.get('x-shopify-hmac-sha256') || '';
  const digest = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('base64');

  if (!hmacHeader || hmacHeader !== digest) {
    return NextResponse.json({ error: 'Invalid Shopify HMAC signature' }, { status: 401 });
  }

  const order = JSON.parse(rawBody);
  return NextResponse.json({ ok: true, orderId: order.id });
}
