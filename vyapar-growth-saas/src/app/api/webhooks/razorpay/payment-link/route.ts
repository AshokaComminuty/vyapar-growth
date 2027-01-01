import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'RAZORPAY_WEBHOOK_SECRET not configured' }, { status: 500 });
  }

  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') || '';
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

  if (!signature || signature !== expected) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  const event = JSON.parse(rawBody);
  if (event.event === 'payment_link.paid') {
    const paymentLinkId = event.payload?.payment_link?.entity?.id;
    // In production: update D2cNudge.paymentStatus = 'PAID' & Order.paymentMode = 'PREPAID' in Prisma
    return NextResponse.json({ ok: true, convertedPaymentLinkId: paymentLinkId });
  }

  return NextResponse.json({ ok: true, ignored: event.event });
}
