'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { parseOrdersCsv } from '../../lib/parsers/csvParser';

interface PackingItem {
  id: string;
  externalId: string;
  sku: string;
  weightGrams: string;
  videoRecorded: boolean;
  weightVerified: boolean;
}

export default function PackingStaffPage() {
  const [items, setItems] = useState<PackingItem[]>([]);
  const [awbInput, setAwbInput] = useState('');
  const [skuInput, setSkuInput] = useState('');
  const [weightInput, setWeightInput] = useState('');
  const [status, setStatus] = useState<{ msg: string; err?: boolean } | null>(null);

  const totalParcels = items.length;
  const videoCount = items.filter((i) => i.videoRecorded).length;
  const weightCount = items.filter((i) => i.weightVerified).length;
  const readyCount = items.filter((i) => i.videoRecorded && i.weightVerified).length;

  const handleAddParcel = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedId = awbInput.trim();
    const trimmedSku = skuInput.trim();
    if (!trimmedId || !trimmedSku) {
      setStatus({ msg: 'Enter both Order / AWB ID and SKU.', err: true });
      return;
    }
    setItems((prev) => [
      {
        id: `${trimmedId}-${Date.now()}`,
        externalId: trimmedId,
        sku: trimmedSku,
        weightGrams: weightInput.trim() || '0',
        videoRecorded: false,
        weightVerified: false,
      },
      ...prev,
    ]);
    setAwbInput('');
    setSkuInput('');
    setWeightInput('');
    setStatus({ msg: `Added ${trimmedId} to packing queue.` });
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseOrdersCsv(text);
    if (!parsed.ok) {
      setStatus({ msg: parsed.error || 'Invalid CSV file.', err: true });
      return;
    }
    const loaded: PackingItem[] = parsed.data.map((o, idx) => ({
      id: `${o.externalId}-${idx}-${Date.now()}`,
      externalId: o.externalId,
      sku: o.sku,
      weightGrams: '0',
      videoRecorded: false,
      weightVerified: false,
    }));
    setItems((prev) => [...loaded, ...prev]);
    setStatus({ msg: `Loaded ${loaded.length} parcels from ${file.name}.` });
  };

  const toggleField = (id: string, field: 'videoRecorded' | 'weightVerified') => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: !item[field] } : item))
    );
  };

  return (
    <main style={{ fontFamily: 'system-ui, -apple-system, sans-serif', maxWidth: 960, margin: '16px auto', padding: '0 16px', color: '#0f172a' }}>
      <header style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0 }}>Packing Staff Station</h1>
          <p style={{ fontSize: 13, color: '#475569', margin: '4px 0 0' }}>
            360° SPF Video &amp; Weight Verification
          </p>
        </div>
        <nav style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Link href="/" style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: 8, textDecoration: 'none', color: '#0f172a', fontWeight: 700, fontSize: 13 }}>
            Dashboard
          </Link>
          <Link href="/profit" style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: 8, textDecoration: 'none', color: '#0f172a', fontWeight: 700, fontSize: 13 }}>
            SKU Profit
          </Link>
        </nav>
      </header>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginBottom: 16 }}>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Queue Total</div>
          <div style={{ fontSize: 26, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{totalParcels}</div>
        </div>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>360° Video</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#2563eb', fontVariantNumeric: 'tabular-nums' }}>{videoCount}</div>
        </div>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Weight Verified</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#d97706', fontVariantNumeric: 'tabular-nums' }}>{weightCount}</div>
        </div>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Dispatch Ready</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#059669', fontVariantNumeric: 'tabular-nums' }}>{readyCount}</div>
        </div>
      </section>

      <section style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, background: '#fff', marginBottom: 16 }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 12px' }}>Scan / Add Parcel</h2>
        <form onSubmit={handleAddParcel} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
          <input
            type="text"
            placeholder="Order ID or AWB"
            value={awbInput}
            onChange={(e) => setAwbInput(e.target.value)}
            style={{ padding: '12px', border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 14, minHeight: 44 }}
          />
          <input
            type="text"
            placeholder="SKU"
            value={skuInput}
            onChange={(e) => setSkuInput(e.target.value)}
            style={{ padding: '12px', border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 14, minHeight: 44 }}
          />
          <input
            type="number"
            min="0"
            placeholder="Weight (g)"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            style={{ padding: '12px', border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 14, minHeight: 44 }}
          />
          <button
            type="submit"
            style={{ padding: '12px 16px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 14, cursor: 'pointer', minHeight: 44 }}
          >
            + Add Parcel
          </button>
        </form>
        <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#475569' }}>
            Or import Orders CSV:
            <input type="file" accept=".csv" onChange={handleCsvUpload} style={{ marginLeft: 8, fontSize: 13 }} />
          </label>
        </div>
        {status && (
          <p style={{ marginTop: 10, fontSize: 13, fontWeight: 600, color: status.err ? '#dc2626' : '#059669' }}>
            {status.msg}
          </p>
        )}
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.length === 0 ? (
          <div style={{ border: '1px dashed #cbd5e1', borderRadius: 12, padding: 28, textAlign: 'center', color: '#64748b', background: '#f8fafc', fontSize: 14 }}>
            No parcels in queue. Scan an Order/AWB or upload an Orders CSV to begin.
          </div>
        ) : (
          items.map((item) => {
            const isReady = item.videoRecorded && item.weightVerified;
            return (
              <div
                key={item.id}
                style={{
                  border: `1px solid ${isReady ? '#059669' : '#e2e8f0'}`,
                  borderRadius: 12,
                  padding: 14,
                  background: isReady ? '#f0fdf4' : '#fff',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>{item.externalId}</div>
                  <div style={{ fontSize: 13, color: '#475569', marginTop: 2 }}>
                    SKU: <strong>{item.sku}</strong> · Weight: {item.weightGrams}g
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => toggleField(item.id, 'videoRecorded')}
                    style={{
                      minHeight: 44,
                      padding: '10px 14px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: 'pointer',
                      background: item.videoRecorded ? '#2563eb' : '#f8fafc',
                      color: item.videoRecorded ? '#fff' : '#0f172a',
                    }}
                  >
                    {item.videoRecorded ? '✓ 360° Video OK' : 'Record 360° Video'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleField(item.id, 'weightVerified')}
                    style={{
                      minHeight: 44,
                      padding: '10px 14px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: 'pointer',
                      background: item.weightVerified ? '#059669' : '#f8fafc',
                      color: item.weightVerified ? '#fff' : '#0f172a',
                    }}
                  >
                    {item.weightVerified ? '✓ Weight OK' : 'Verify Weight'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </section>
    </main>
  );
}
