'use client';

import React, { useEffect, useState } from 'react';

type CourierName = 'Delhivery' | 'Ekart' | 'Xpressbees' | 'BlueDart' | 'Shadowfax';
type TrackingStage = 'Manifested' | 'In Transit' | 'Out for Delivery' | 'Delivered' | 'RTO Initiated';

interface TimelineEvent {
  stage: TrackingStage;
  location: string;
  timestamp: string;
  completed: boolean;
}

interface TrackedShipment {
  awb: string;
  orderId: string;
  courier: CourierName;
  status: TrackingStage;
  lastUpdated: string;
  timeline: TimelineEvent[];
}

export default function AutoTrackPage() {
  const [shipments, setShipments] = useState<TrackedShipment[]>([]);
  const [awbInput, setAwbInput] = useState('');
  const [orderIdInput, setOrderIdInput] = useState('');
  const [bulkInput, setBulkInput] = useState('');
  const [selectedAwb, setSelectedAwb] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/tracking')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.shipments)) {
          setShipments(data.shipments);
          if (data.shipments.length > 0) setSelectedAwb(data.shipments[0].awb);
        }
      })
      .catch(() => {});
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!awbInput.trim()) return;
    const res = await fetch('/api/tracking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add', awb: awbInput, orderId: orderIdInput }),
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.shipments)) {
      setShipments(data.shipments);
      setSelectedAwb(awbInput.trim());
      setAwbInput('');
      setOrderIdInput('');
      setStatusMsg('✓ Shipment added and courier auto-detected.');
    }
  };

  const handleBulkImport = async () => {
    const lines = bulkInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    const items = lines.map((line) => {
      const [awb, orderId] = line.split(',').map((s) => s.trim());
      return { awb, orderId };
    });
    const res = await fetch('/api/tracking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'import', items }),
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.shipments)) {
      setShipments(data.shipments);
      if (data.shipments.length > 0) setSelectedAwb(data.shipments[0].awb);
      setBulkInput('');
      setStatusMsg(`✓ Imported ${items.length} AWB(s).`);
    }
  };

  const handleRefresh = async (awb?: string) => {
    const res = await fetch('/api/tracking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'refresh', awb }),
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.shipments)) {
      setShipments(data.shipments);
      setStatusMsg(awb ? `✓ Updated tracking for ${awb}` : '✓ Refreshed all shipments.');
    }
  };

  const handleClear = async () => {
    const res = await fetch('/api/tracking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'clear' }),
    });
    if (res.ok) {
      setShipments([]);
      setSelectedAwb(null);
      setStatusMsg('Cleared tracked shipments.');
    }
  };

  const activeShipment = shipments.find((s) => s.awb === selectedAwb) || shipments[0] || null;
  const inTransitCount = shipments.filter((s) => s.status === 'In Transit' || s.status === 'Out for Delivery').length;
  const deliveredCount = shipments.filter((s) => s.status === 'Delivered').length;
  const rtoCount = shipments.filter((s) => s.status === 'RTO Initiated').length;

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 1200, margin: '24px auto', padding: '0 20px', color: '#0f172a' }}>
      <header style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>📍 Auto-Track System</h1>
          <p style={{ fontSize: 13, color: '#475569' }}>Automated Courier Detection &amp; Live Shipment Timeline</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <a href="/" style={{ padding: '8px 14px', border: '1px solid #cbd5e1', borderRadius: 8, textDecoration: 'none', color: '#0f172a', fontWeight: 700, fontSize: 13 }}>
            ← Dashboard
          </a>
          <button
            onClick={() => handleRefresh()}
            disabled={shipments.length === 0}
            style={{ padding: '8px 14px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: 8, cursor: shipments.length ? 'pointer' : 'not-allowed', fontWeight: 700, fontSize: 13, opacity: shipments.length ? 1 : 0.5 }}
          >
            ↻ Refresh All
          </button>
          {shipments.length > 0 && (
            <button
              onClick={handleClear}
              style={{ padding: '8px 14px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: 13 }}
            >
              Clear
            </button>
          )}
        </div>
      </header>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Total Tracked</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>{shipments.length}</div>
        </div>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>In Transit / OFD</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#2563eb' }}>{inTransitCount}</div>
        </div>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Delivered</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#059669' }}>{deliveredCount}</div>
        </div>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>RTO Initiated</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#dc2626' }}>{rtoCount}</div>
        </div>
      </section>

      <section style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, background: '#fff', marginBottom: 20 }}>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 10 }}>Add or Import AWB Numbers</h2>
        <form onSubmit={handleAdd} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <input
            value={awbInput}
            onChange={(e) => setAwbInput(e.target.value)}
            placeholder="AWB Number (e.g. FMPC123456, 1490823412, XB998811)"
            style={{ flex: '1 1 260px', padding: 8, border: '1px solid #cbd5e1', borderRadius: 8 }}
          />
          <input
            value={orderIdInput}
            onChange={(e) => setOrderIdInput(e.target.value)}
            placeholder="Order ID (optional)"
            style={{ flex: '0 1 200px', padding: 8, border: '1px solid #cbd5e1', borderRadius: 8 }}
          />
          <button
            type="submit"
            style={{ padding: '8px 16px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: 13 }}
          >
            + Track AWB
          </button>
        </form>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-start' }}>
          <textarea
            value={bulkInput}
            onChange={(e) => setBulkInput(e.target.value)}
            rows={2}
            placeholder="Bulk import (one per line: AWB or AWB,OrderID)"
            style={{ flex: '1 1 320px', padding: 8, border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 13 }}
          />
          <button
            type="button"
            onClick={handleBulkImport}
            style={{ padding: '8px 14px', border: '1px solid #cbd5e1', background: '#fff', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: 13 }}
          >
            Import List
          </button>
        </div>
        {statusMsg && <div style={{ marginTop: 10, fontSize: 13, fontWeight: 600, color: '#059669' }}>{statusMsg}</div>}
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: '1.35fr 0.65fr', gap: 16 }}>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, background: '#fff', overflowX: 'auto' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 10 }}>Tracked Shipments</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
                <th style={{ padding: 8 }}>AWB</th>
                <th style={{ padding: 8 }}>Order ID</th>
                <th style={{ padding: 8 }}>Courier</th>
                <th style={{ padding: 8 }}>Status</th>
                <th style={{ padding: 8 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {shipments.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>
                    No shipments tracked yet. Enter an AWB number above to auto-detect courier and start tracking.
                  </td>
                </tr>
              ) : (
                shipments.map((s) => (
                  <tr
                    key={s.awb}
                    onClick={() => setSelectedAwb(s.awb)}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      cursor: 'pointer',
                      background: activeShipment?.awb === s.awb ? '#f8fafc' : 'transparent',
                    }}
                  >
                    <td style={{ padding: 8, fontWeight: 700 }}>{s.awb}</td>
                    <td style={{ padding: 8 }}>{s.orderId}</td>
                    <td style={{ padding: 8 }}>
                      <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: '#f1f5f9', color: '#0f172a' }}>
                        {s.courier}
                      </span>
                    </td>
                    <td style={{ padding: 8 }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 700,
                          background:
                            s.status === 'Delivered'
                              ? '#ecfdf5'
                              : s.status === 'RTO Initiated'
                              ? '#fef2f2'
                              : '#eff6ff',
                          color:
                            s.status === 'Delivered'
                              ? '#059669'
                              : s.status === 'RTO Initiated'
                              ? '#dc2626'
                              : '#2563eb',
                        }}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td style={{ padding: 8 }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRefresh(s.awb);
                        }}
                        style={{ padding: '4px 10px', border: '1px solid #cbd5e1', background: '#fff', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                      >
                        Update
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, background: '#fff' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 10 }}>Shipment Timeline</h2>
          {!activeShipment ? (
            <p style={{ fontSize: 13, color: '#64748b' }}>Select or add a shipment to view its automated tracking timeline.</p>
          ) : (
            <div>
              <div style={{ fontSize: 13, marginBottom: 12, paddingBottom: 10, borderBottom: '1px solid #f1f5f9' }}>
                <div>
                  <strong>AWB:</strong> {activeShipment.awb}
                </div>
                <div>
                  <strong>Courier:</strong> {activeShipment.courier}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {activeShipment.timeline.map((ev) => (
                  <div key={ev.stage} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', opacity: ev.completed ? 1 : 0.45 }}>
                    <div
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 999,
                        marginTop: 5,
                        background:
                          !ev.completed
                            ? '#cbd5e1'
                            : ev.stage === 'RTO Initiated'
                            ? '#dc2626'
                            : '#059669',
                      }}
                    />
                    <div style={{ fontSize: 13 }}>
                      <div style={{ fontWeight: 700 }}>{ev.stage}</div>
                      <div style={{ fontSize: 12, color: '#475569' }}>{ev.location}</div>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>{ev.timestamp}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
