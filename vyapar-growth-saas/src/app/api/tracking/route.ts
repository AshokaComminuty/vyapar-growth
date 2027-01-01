import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

export type CourierName = 'Delhivery' | 'Ekart' | 'Xpressbees' | 'BlueDart' | 'Shadowfax';
export type TrackingStage = 'Manifested' | 'In Transit' | 'Out for Delivery' | 'Delivered' | 'RTO Initiated';

export interface TimelineEvent {
  stage: TrackingStage;
  location: string;
  timestamp: string;
  completed: boolean;
}

export interface TrackedShipment {
  awb: string;
  orderId: string;
  courier: CourierName;
  status: TrackingStage;
  lastUpdated: string;
  timeline: TimelineEvent[];
}

const TRACKING_FILE = path.join(process.cwd(), '.vg_tracking.json');

function loadShipments(): TrackedShipment[] {
  try {
    if (!fs.existsSync(TRACKING_FILE)) return [];
    const raw = fs.readFileSync(TRACKING_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveShipments(shipments: TrackedShipment[]): void {
  fs.writeFileSync(TRACKING_FILE, JSON.stringify(shipments, null, 2), 'utf8');
}

function detectCourier(awb: string): CourierName {
  const code = awb.trim().toUpperCase();
  if (code.startsWith('FMPC') || code.startsWith('FMPP') || code.startsWith('EK') || code.startsWith('OD')) {
    return 'Ekart';
  }
  if (code.startsWith('SF') || code.startsWith('SFX')) {
    return 'Shadowfax';
  }
  if (code.startsWith('XB') || code.startsWith('13') || code.startsWith('12')) {
    return 'Xpressbees';
  }
  if (code.startsWith('BD') || code.startsWith('7') || code.startsWith('8')) {
    return 'BlueDart';
  }
  return 'Delhivery';
}

function buildTimeline(stage: TrackingStage, courier: CourierName): TimelineEvent[] {
  const now = new Date();
  const fmt = (minsAgo: number) =>
    new Date(now.getTime() - minsAgo * 60_000).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

  const isRto = stage === 'RTO Initiated';
  const order: TrackingStage[] = ['Manifested', 'In Transit', 'Out for Delivery', isRto ? 'RTO Initiated' : 'Delivered'];
  const activeIdx = order.indexOf(stage);

  const locations: Record<TrackingStage, string> = {
    Manifested: `Seller Warehouse (${courier} Pickup Scheduled)`,
    'In Transit': `${courier} Regional Sortation Hub`,
    'Out for Delivery': 'Destination Delivery Center',
    Delivered: 'Delivered to Customer',
    'RTO Initiated': 'RTO Initiated — Returning to Origin',
  };

  return order.map((s, idx) => ({
    stage: s,
    location: locations[s],
    timestamp: idx <= activeIdx ? fmt((activeIdx - idx) * 180) : 'Pending',
    completed: idx <= activeIdx,
  }));
}

function nextStage(current: TrackingStage, awb: string): TrackingStage {
  if (current === 'Manifested') return 'In Transit';
  if (current === 'In Transit') return 'Out for Delivery';
  if (current === 'Out for Delivery') {
    const lastChar = awb.trim().slice(-1);
    return lastChar === '9' || lastChar === '0' ? 'RTO Initiated' : 'Delivered';
  }
  return current;
}

export async function GET() {
  const shipments = loadShipments();
  return NextResponse.json({ shipments });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { action, awb, orderId, items } = body as {
    action: 'add' | 'import' | 'refresh' | 'clear';
    awb?: string;
    orderId?: string;
    items?: { awb: string; orderId?: string }[];
  };

  if (action === 'clear') {
    saveShipments([]);
    return NextResponse.json({ shipments: [] });
  }

  const shipments = loadShipments();

  if (action === 'add') {
    const cleanAwb = awb?.trim();
    if (!cleanAwb) {
      return NextResponse.json({ error: 'AWB number is required' }, { status: 400 });
    }
    const existing = shipments.find((s) => s.awb.toLowerCase() === cleanAwb.toLowerCase());
    if (existing) {
      return NextResponse.json({ shipments });
    }
    const courier = detectCourier(cleanAwb);
    const status: TrackingStage = 'Manifested';
    const created: TrackedShipment = {
      awb: cleanAwb,
      orderId: orderId?.trim() || `ORD-${cleanAwb.slice(-6)}`,
      courier,
      status,
      lastUpdated: new Date().toLocaleString('en-IN'),
      timeline: buildTimeline(status, courier),
    };
    const updated = [created, ...shipments];
    saveShipments(updated);
    return NextResponse.json({ shipments: updated });
  }

  if (action === 'import' && Array.isArray(items)) {
    const existingSet = new Set(shipments.map((s) => s.awb.toLowerCase()));
    const added: TrackedShipment[] = [];
    for (const item of items) {
      const cleanAwb = item.awb?.trim();
      if (!cleanAwb || existingSet.has(cleanAwb.toLowerCase())) continue;
      existingSet.add(cleanAwb.toLowerCase());
      const courier = detectCourier(cleanAwb);
      const status: TrackingStage = 'Manifested';
      added.push({
        awb: cleanAwb,
        orderId: item.orderId?.trim() || `ORD-${cleanAwb.slice(-6)}`,
        courier,
        status,
        lastUpdated: new Date().toLocaleString('en-IN'),
        timeline: buildTimeline(status, courier),
      });
    }
    const updated = [...added, ...shipments];
    saveShipments(updated);
    return NextResponse.json({ shipments: updated });
  }

  if (action === 'refresh') {
    const updated = shipments.map((s) => {
      if (awb && s.awb !== awb) return s;
      const next = nextStage(s.status, s.awb);
      return {
        ...s,
        status: next,
        lastUpdated: new Date().toLocaleString('en-IN'),
        timeline: buildTimeline(next, s.courier),
      };
    });
    saveShipments(updated);
    return NextResponse.json({ shipments: updated });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
