'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { parseOrdersCsv, exportOrdersCsv } from '../lib/parsers/csvParser';
import { evaluateRtoRisk, OrderInput, RiskLevel } from '../lib/rtoEngine';

interface UiOrder extends OrderInput {
  riskLevel: RiskLevel;
  reasons: string[];
  videoOk: boolean;
  weightOk: boolean;
  isDemo?: boolean;
}

export default function VyaparGrowthApp() {
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; email: string; role: 'OWNER' | 'STAFF' } | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [mode, setMode] = useState<'MARKETPLACE' | 'D2C'>('MARKETPLACE');
  const [storeName, setStoreName] = useState('KASTU DYNAMIC');
  const [upiId, setUpiId] = useState('bharatflow@okaxis');
  const [sellerPhone, setSellerPhone] = useState('919876543210');
  const [discountAmt, setDiscountAmt] = useState(50);
  const [orders, setOrders] = useState<UiOrder[]>([]);
  const [rtoPincodes, setRtoPincodes] = useState<Set<string>>(new Set());
  const [rtoSkus, setRtoSkus] = useState<Set<string>>(new Set());
  const [status, setStatus] = useState<{ msg: string; err?: boolean } | null>(null);
  const [previewText, setPreviewText] = useState(
    'Marketplace Mode Active:\n• Record 360° packing video showing AWB & SKU.\n• Verify parcel weight matches invoice.\n• Off-platform UPI nudges are disabled on Flipkart/Meesho.'
  );
  const [waHref, setWaHref] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth')
      .then((res) => res.json())
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
        } else {
          router.push('/login');
        }
      })
      .catch(() => router.push('/login'))
      .finally(() => setAuthLoading(false));
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    router.push('/login');
  };

  const rescore = (list: UiOrder[], pins = rtoPincodes, skus = rtoSkus): UiOrder[] =>
    list.map((o) => {
      const res = evaluateRtoRisk(o, { rtoPincodes: pins, rtoSkus: skus });
      return { ...o, riskLevel: res.riskLevel, reasons: res.reasons };
    });

  const handleModeChange = (next: 'MARKETPLACE' | 'D2C') => {
    setMode(next);
    setWaHref(null);
    setPreviewText(
      next === 'MARKETPLACE'
        ? 'Marketplace Mode Active:\n• Record 360° packing video showing AWB & SKU.\n• Verify parcel weight matches invoice.\n• Off-platform UPI nudges are disabled on Flipkart/Meesho.'
        : "D2C Mode Active:\nClick 'Preview / Send' on any COD order with a valid 10-digit phone number to generate a WhatsApp + UPI payment link."
    );
  };

  const handleOrdersCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseOrdersCsv(text);
    if (!parsed.ok) {
      setStatus({ msg: parsed.error || 'Invalid CSV', err: true });
      return;
    }
    const uiOrders = rescore(
      parsed.data.map((o) => ({
        ...o,
        riskLevel: 'LOW',
        reasons: [],
        videoOk: false,
        weightOk: false,
      }))
    );
    setOrders(uiOrders);
    setStatus({ msg: `✓ Loaded ${uiOrders.length} orders from ${file.name}` });
  };

  const handleOrdersPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatus({ msg: 'Parsing PDF...' });
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/parse-pdf', { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) {
      setStatus({ msg: data.error || 'Failed to parse PDF', err: true });
      return;
    }
    const uiOrders = rescore(
      data.orders.map((o: { externalOrderId: string; sku: string; amount: number | null; paymentMode: 'COD' | 'PREPAID'; pincode: string }) => ({
        externalId: o.externalOrderId,
        sku: o.sku,
        amount: o.amount ?? 0,
        paymentMode: o.paymentMode,
        pincode: o.pincode,
        city: `PIN ${o.pincode}`,
        riskLevel: 'LOW' as RiskLevel,
        reasons: [],
        videoOk: false,
        weightOk: false,
      }))
    );
    setOrders(uiOrders);
    setStatus({ msg: `✓ Loaded ${uiOrders.length} orders from ${file.name}` });
  };

  const handleRtoHistoryCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) {
      setStatus({ msg: 'RTO History CSV is empty.', err: true });
      return;
    }
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
    const nextPins = new Set(rtoPincodes);
    const nextSkus = new Set(rtoSkus);
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',');
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => (row[h] = (cols[idx] || '').trim()));
      if (row.pincode || row.pin_code) nextPins.add((row.pincode || row.pin_code).slice(0, 6));
      if (row.sku || row.fsn) nextSkus.add(row.sku || row.fsn);
    }
    setRtoPincodes(nextPins);
    setRtoSkus(nextSkus);
    setOrders((prev) => rescore(prev, nextPins, nextSkus));
    setStatus({ msg: `✓ Loaded RTO History (${nextPins.size} pincodes, ${nextSkus.size} SKUs)` });
  };

  const loadSandbox = () => {
    const demo: OrderInput[] = [
      { externalId: 'OD439497784766279100', sku: 'FASTXUSB', amount: 499, paymentMode: 'COD', pincode: '629161', city: 'Kanniyakumari', address: 'Eanchakode, near CSI Church, Mangalam', customerPhone: '9876543210' },
      { externalId: 'OD339556718393288100', sku: 'KS_T8Smart', amount: 1499, paymentMode: 'COD', pincode: '756121', city: 'Bhadrak', address: 'Near Kali Temple', customerPhone: '9876501234' },
      { externalId: 'FK-9013', sku: 'SAREE-SLK-09', amount: 1999, paymentMode: 'PREPAID', pincode: '452001', city: 'Indore', address: 'MG Road, Indore, MP', customerPhone: '9811122233' },
    ];
    setOrders(
      rescore(
        demo.map((o) => ({
          ...o,
          riskLevel: 'LOW',
          reasons: [],
          videoOk: false,
          weightOk: false,
          isDemo: true,
        }))
      )
    );
    setStatus({ msg: 'Loaded 3 sample sandbox orders.' });
  };

  const exportReport = () => {
    if (orders.length === 0) {
      setStatus({ msg: 'No orders to export.', err: true });
      return;
    }
    const csv = exportOrdersCsv(
      orders.map((o) => ({
        OrderID: o.externalId,
        City: o.city,
        Pincode: o.pincode,
        SKU: o.sku,
        Amount: o.amount,
        PaymentMode: o.paymentMode,
        RiskLevel: o.riskLevel,
        Reasons: o.reasons.join('; '),
        VideoRecorded: o.videoOk ? 'Yes' : 'No',
        WeightVerified: o.weightOk ? 'Yes' : 'No',
      }))
    );
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'vyapar_growth_dispatch_risk_report.csv';
    a.click();
  };

  const previewD2c = (o: UiOrder) => {
    const payAmt = Math.max(1, o.amount - discountAmt);
    const msg = `Namaste! ${storeName} se aapka COD order ${o.externalId} (${o.sku}, ₹${o.amount}) confirm karne ke liye message hai.\n\nAgar aap abhi UPI se prepaid karte hain toh ₹${discountAmt} discount milega (Pay ₹${payAmt}):\nupi://pay?pa=${upiId}&am=${payAmt}\n\nSupport / Callback: ${sellerPhone || 'Reply here'}`;
    setPreviewText(msg);
    setWaHref(`https://wa.me/91${o.customerPhone}?text=${encodeURIComponent(msg)}`);
  };

  const highMedCount = orders.filter((o) => o.paymentMode === 'COD' && o.riskLevel !== 'LOW').length;
  const codAtRisk = orders
    .filter((o) => o.paymentMode === 'COD' && o.riskLevel !== 'LOW')
    .reduce((sum, o) => sum + o.amount, 0);
  const kpi4 =
    mode === 'MARKETPLACE'
      ? orders.filter((o) => o.videoOk && o.weightOk).length
      : orders.filter((o) => o.paymentMode === 'COD' && o.customerPhone?.length === 10).length;

  if (authLoading) {
    return (
      <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 1200, margin: '48px auto', padding: '0 20px', color: '#475569' }}>
        Loading workspace...
      </main>
    );
  }

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 1200, margin: '24px auto', padding: '0 20px', color: '#0f172a' }}>
      <header style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>BharatFlow AI — Vyapar Growth</h1>
          <p style={{ fontSize: 13, color: '#475569' }}>Multi-Tenant RTO, SPF &amp; D2C COD-to-Prepaid Platform</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <a href="/packing" style={{ padding: '8px 14px', border: '1px solid #cbd5e1', borderRadius: 8, textDecoration: 'none', color: '#0f172a', fontWeight: 700, fontSize: 13 }}>
            📦 Packing Staff
          </a>
          <a href="/tracking" style={{ padding: '8px 14px', border: '1px solid #cbd5e1', borderRadius: 8, textDecoration: 'none', color: '#0f172a', fontWeight: 700, fontSize: 13 }}>
            📍 Auto-Track
          </a>
          {user?.role === 'OWNER' && (
            <a href="/profit" style={{ padding: '8px 14px', border: '1px solid #cbd5e1', borderRadius: 8, textDecoration: 'none', color: '#0f172a', fontWeight: 700, fontSize: 13 }}>
              💰 SKU Profit
            </a>
          )}
          {user && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 13 }}>
              <span style={{ fontWeight: 700 }}>{user.name}</span>
              <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: user.role === 'OWNER' ? '#dbeafe' : '#fef3c7', color: user.role === 'OWNER' ? '#1d4ed8' : '#b45309' }}>
                {user.role}
              </span>
              <button
                onClick={handleLogout}
                style={{ padding: '4px 10px', border: '1px solid #cbd5e1', background: '#fff', borderRadius: 6, cursor: 'pointer', fontWeight: 600, fontSize: 12 }}
              >
                Logout
              </button>
            </div>
          )}
        </div>
        {user?.role === 'OWNER' && (
          <div style={{ display: 'flex', gap: 8, background: '#f1f5f9', padding: 4, borderRadius: 10 }}>
            <button
              onClick={() => handleModeChange('MARKETPLACE')}
              style={{
                padding: '8px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13,
                background: mode === 'MARKETPLACE' ? '#ffffff' : 'transparent',
              }}
            >
              Mode A: Marketplace (Flipkart / Meesho)
            </button>
            <button
              onClick={() => handleModeChange('D2C')}
              style={{
                padding: '8px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13,
                background: mode === 'D2C' ? '#ffffff' : 'transparent',
              }}
            >
              Mode B: D2C / WhatsApp Store
            </button>
          </div>
        )}
      </header>

      {user?.role === 'STAFF' ? (
        <section style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 24, background: '#fff' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 8 }}>Staff Packing Portal</h2>
          <p style={{ fontSize: 14, color: '#475569', marginBottom: 16 }}>
            You are signed in as <strong>STAFF</strong>. Open the Packing Staff workspace to record 360° packing videos and verify parcel weights.
          </p>
          <a
            href="/packing"
            style={{ display: 'inline-block', padding: '10px 18px', background: '#0f172a', color: '#fff', borderRadius: 8, textDecoration: 'none', fontWeight: 700, fontSize: 14 }}
          >
            📦 Go to Packing Staff
          </a>
        </section>
      ) : (
      <>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Total Orders</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>{orders.length}</div>
        </div>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>High / Med Risk COD</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#dc2626' }}>{highMedCount}</div>
        </div>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>COD Value at Risk</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>₹{codAtRisk.toLocaleString('en-IN')}</div>
        </div>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>
            {mode === 'MARKETPLACE' ? 'SPF / Packing Verified' : 'D2C Nudges Ready'}
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#059669' }}>{kpi4}</div>
        </div>
      </section>

      <section style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, background: '#fff', marginBottom: 20 }}>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 10 }}>Step 1: Store Setup &amp; Order Upload</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>Store Name</label>
            <input value={storeName} onChange={(e) => setStoreName(e.target.value)} style={{ width: '100%', padding: 8, border: '1px solid #cbd5e1', borderRadius: 8 }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>Merchant UPI ID</label>
            <input value={upiId} disabled={mode === 'MARKETPLACE'} onChange={(e) => setUpiId(e.target.value)} style={{ width: '100%', padding: 8, border: '1px solid #cbd5e1', borderRadius: 8 }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>Support / Callback WhatsApp</label>
            <input value={sellerPhone} disabled={mode === 'MARKETPLACE'} onChange={(e) => setSellerPhone(e.target.value)} style={{ width: '100%', padding: 8, border: '1px solid #cbd5e1', borderRadius: 8 }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>Prepaid Discount (₹)</label>
            <input type="number" value={discountAmt} disabled={mode === 'MARKETPLACE'} onChange={(e) => setDiscountAmt(Number(e.target.value))} style={{ width: '100%', padding: 8, border: '1px solid #cbd5e1', borderRadius: 8 }} />
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <label style={{ padding: '8px 14px', background: '#0f172a', color: '#fff', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
            📄 Upload Orders PDF
            <input type="file" accept=".pdf" onChange={handleOrdersPdf} style={{ display: 'none' }} />
          </label>
          <label style={{ padding: '8px 14px', border: '1px solid #cbd5e1', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
            📊 Upload Orders CSV
            <input type="file" accept=".csv" onChange={handleOrdersCsv} style={{ display: 'none' }} />
          </label>
          {mode === 'MARKETPLACE' && (
            <label style={{ padding: '8px 14px', border: '1px solid #cbd5e1', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
              🔁 Upload Past RTO History CSV
              <input type="file" accept=".csv" onChange={handleRtoHistoryCsv} style={{ display: 'none' }} />
            </label>
          )}
          <button onClick={loadSandbox} style={{ padding: '8px 14px', border: '1px solid #cbd5e1', background: '#fff', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
            Load Sample Sandbox
          </button>
          <button onClick={exportReport} style={{ padding: '8px 14px', background: '#059669', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
            ⬇ Export Dispatch Risk Report
          </button>
          {status && (
            <span style={{ fontSize: 13, fontWeight: 600, color: status.err ? '#dc2626' : '#059669' }}>{status.msg}</span>
          )}
        </div>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: '1.45fr 0.55fr', gap: 16 }}>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, background: '#fff', overflowX: 'auto' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 10 }}>
            {mode === 'MARKETPLACE' ? 'Step 2: Pre-Dispatch RTO & SPF Protection' : 'Step 2: D2C COD-to-Prepaid Queue'}
          </h2>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
                <th style={{ padding: 8 }}>Order ID</th>
                <th style={{ padding: 8 }}>Destination</th>
                <th style={{ padding: 8 }}>SKU</th>
                <th style={{ padding: 8 }}>Amount</th>
                <th style={{ padding: 8 }}>Risk &amp; Reasons</th>
                <th style={{ padding: 8 }}>{mode === 'MARKETPLACE' ? 'SPF Proof' : 'D2C Nudge'}</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>
                    No orders loaded. Upload a CSV or click &quot;Load Sample Sandbox&quot;.
                  </td>
                </tr>
              ) : (
                orders.map((o, idx) => (
                  <tr key={o.externalId + idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: 8, fontWeight: 700 }}>{o.externalId}</td>
                    <td style={{ padding: 8 }}>
                      {o.city} ({o.pincode})
                      {mode === 'D2C' && (
                        <div style={{ fontSize: 11, color: '#64748b' }}>
                          {o.customerPhone ? `+91 ${o.customerPhone}` : 'Missing 10-digit phone'}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: 8 }}>{o.sku}</td>
                    <td style={{ padding: 8 }}>
                      ₹{o.amount}
                      <div style={{ fontSize: 11, color: '#64748b' }}>{o.paymentMode}</div>
                    </td>
                    <td style={{ padding: 8 }}>
                      <span
                        style={{
                          padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 700,
                          background: o.riskLevel === 'HIGH' ? '#fef2f2' : o.riskLevel === 'MEDIUM' ? '#fffbeb' : '#ecfdf5',
                          color: o.riskLevel === 'HIGH' ? '#dc2626' : o.riskLevel === 'MEDIUM' ? '#d97706' : '#059669',
                        }}
                      >
                        {o.riskLevel}
                      </span>
                      <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>{o.reasons.join(' • ')}</div>
                    </td>
                    <td style={{ padding: 8 }}>
                      {mode === 'MARKETPLACE' ? (
                        <div style={{ fontSize: 12 }}>
                          <label style={{ display: 'block' }}>
                            <input
                              type="checkbox"
                              checked={o.videoOk}
                              onChange={(e) =>
                                setOrders((prev) => prev.map((it, i) => (i === idx ? { ...it, videoOk: e.target.checked } : it)))
                              }
                            />{' '}
                            Video
                          </label>
                          <label style={{ display: 'block' }}>
                            <input
                              type="checkbox"
                              checked={o.weightOk}
                              onChange={(e) =>
                                setOrders((prev) => prev.map((it, i) => (i === idx ? { ...it, weightOk: e.target.checked } : it)))
                              }
                            />{' '}
                            Weight
                          </label>
                        </div>
                      ) : o.paymentMode !== 'COD' ? (
                        <span style={{ color: '#059669', fontWeight: 700 }}>Prepaid</span>
                      ) : o.customerPhone?.length === 10 ? (
                        <button
                          onClick={() => previewD2c(o)}
                          style={{ padding: '6px 10px', background: '#ea580c', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                        >
                          Preview / Send
                        </button>
                      ) : (
                        <span style={{ color: '#dc2626', fontSize: 11 }}>No 10-digit phone</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, background: '#fff' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 10 }}>
            {mode === 'MARKETPLACE' ? 'Step 3: SPF Checklist' : 'Step 3: Message Preview'}
          </h2>
          <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 13, background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 12 }}>
            {previewText}
          </pre>
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              style={{ display: 'block', textAlign: 'center', padding: '10px 14px', background: '#059669', color: '#fff', borderRadius: 8, textDecoration: 'none', fontWeight: 700, fontSize: 13, marginBottom: 8 }}
            >
              📲 Open in WhatsApp
            </a>
          )}
          <button
            onClick={() => navigator.clipboard.writeText(previewText)}
            style={{ width: '100%', padding: '8px 14px', border: '1px solid #cbd5e1', background: '#fff', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: 13 }}
          >
            📋 Copy Text
          </button>
        </div>
      </section>
      </>
      )}
    </main>
  );
}
