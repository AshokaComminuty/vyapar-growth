'use client';

import React, { useState } from 'react';
import Link from 'next/link';

interface SkuRow {
  id: string;
  sku: string;
  units: number;
  sellingPrice: number;
  cogs: number;
  feesAndRto: number;
}

export default function SkuProfitPage() {
  const [rows, setRows] = useState<SkuRow[]>([]);
  const [sku, setSku] = useState('');
  const [units, setUnits] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [cogs, setCogs] = useState('');
  const [feesAndRto, setFeesAndRto] = useState('');
  const [error, setError] = useState<string | null>(null);

  const totalSkus = rows.length;
  const grossRevenue = rows.reduce((sum, r) => sum + r.units * r.sellingPrice, 0);
  const totalDeductions = rows.reduce((sum, r) => sum + r.units * (r.cogs + r.feesAndRto), 0);
  const netProfit = grossRevenue - totalDeductions;

  const handleAddSku = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedSku = sku.trim();
    const u = Number(units);
    const sp = Number(sellingPrice);
    const c = Number(cogs || 0);
    const f = Number(feesAndRto || 0);

    if (!trimmedSku || Number.isNaN(u) || u <= 0 || Number.isNaN(sp) || sp < 0) {
      setError('Enter a valid SKU, positive Units, and Selling Price.');
      return;
    }

    setRows((prev) => [
      {
        id: `${trimmedSku}-${Date.now()}`,
        sku: trimmedSku,
        units: u,
        sellingPrice: sp,
        cogs: c,
        feesAndRto: f,
      },
      ...prev,
    ]);
    setSku('');
    setUnits('');
    setSellingPrice('');
    setCogs('');
    setFeesAndRto('');
    setError(null);
  };

  return (
    <main style={{ fontFamily: 'system-ui, -apple-system, sans-serif', maxWidth: 1000, margin: '16px auto', padding: '0 16px', color: '#0f172a' }}>
      <header style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0 }}>SKU Net Profit Reconciliation</h1>
          <p style={{ fontSize: 13, color: '#475569', margin: '4px 0 0' }}>
            True unit economics after COGS, marketplace fees &amp; RTO losses
          </p>
        </div>
        <nav style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Link href="/" style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: 8, textDecoration: 'none', color: '#0f172a', fontWeight: 700, fontSize: 13 }}>
            Dashboard
          </Link>
          <Link href="/packing" style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: 8, textDecoration: 'none', color: '#0f172a', fontWeight: 700, fontSize: 13 }}>
            Packing Staff
          </Link>
        </nav>
      </header>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 16 }}>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Total SKUs</div>
          <div style={{ fontSize: 26, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{totalSkus}</div>
        </div>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Gross Revenue</div>
          <div style={{ fontSize: 26, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>₹{grossRevenue.toLocaleString('en-IN')}</div>
        </div>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>COGS + Fees/RTO</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#dc2626', fontVariantNumeric: 'tabular-nums' }}>₹{totalDeductions.toLocaleString('en-IN')}</div>
        </div>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, background: '#fff' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Net Profit</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: netProfit >= 0 ? '#059669' : '#dc2626', fontVariantNumeric: 'tabular-nums' }}>
            ₹{netProfit.toLocaleString('en-IN')}
          </div>
        </div>
      </section>

      <section style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, background: '#fff', marginBottom: 16 }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 12px' }}>Add SKU Settlement</h2>
        <form onSubmit={handleAddSku} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
          <input
            type="text"
            placeholder="SKU Code"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            style={{ padding: 10, border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 14, minHeight: 44 }}
          />
          <input
            type="number"
            min="1"
            placeholder="Units Sold"
            value={units}
            onChange={(e) => setUnits(e.target.value)}
            style={{ padding: 10, border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 14, minHeight: 44 }}
          />
          <input
            type="number"
            min="0"
            placeholder="Selling Price (₹)"
            value={sellingPrice}
            onChange={(e) => setSellingPrice(e.target.value)}
            style={{ padding: 10, border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 14, minHeight: 44 }}
          />
          <input
            type="number"
            min="0"
            placeholder="COGS / Unit (₹)"
            value={cogs}
            onChange={(e) => setCogs(e.target.value)}
            style={{ padding: 10, border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 14, minHeight: 44 }}
          />
          <input
            type="number"
            min="0"
            placeholder="Fees + RTO / Unit (₹)"
            value={feesAndRto}
            onChange={(e) => setFeesAndRto(e.target.value)}
            style={{ padding: 10, border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 14, minHeight: 44 }}
          />
          <button
            type="submit"
            style={{ padding: '10px 16px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 14, cursor: 'pointer', minHeight: 44 }}
          >
            + Reconcile SKU
          </button>
        </form>
        {error && <p style={{ marginTop: 10, fontSize: 13, fontWeight: 600, color: '#dc2626' }}>{error}</p>}
      </section>

      <section style={{ border: '1px solid #e2e8f0', borderRadius: 12, background: '#fff', overflowX: 'auto' }}>
        {rows.length === 0 ? (
          <div style={{ padding: 28, textAlign: 'center', color: '#64748b', fontSize: 14 }}>
            No SKU settlements added yet. All KPIs start at 0 until you reconcile a SKU.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e2e8f0', background: '#f8fafc', color: '#475569' }}>
                <th style={{ padding: 12 }}>SKU</th>
                <th style={{ padding: 12 }}>Units</th>
                <th style={{ padding: 12 }}>Revenue</th>
                <th style={{ padding: 12 }}>Deductions</th>
                <th style={{ padding: 12 }}>Net Profit</th>
                <th style={{ padding: 12 }}>Margin</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const rev = r.units * r.sellingPrice;
                const ded = r.units * (r.cogs + r.feesAndRto);
                const net = rev - ded;
                const margin = rev > 0 ? ((net / rev) * 100).toFixed(1) : '0.0';
                return (
                  <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: 12, fontWeight: 700 }}>{r.sku}</td>
                    <td style={{ padding: 12, fontVariantNumeric: 'tabular-nums' }}>{r.units}</td>
                    <td style={{ padding: 12, fontVariantNumeric: 'tabular-nums' }}>₹{rev.toLocaleString('en-IN')}</td>
                    <td style={{ padding: 12, color: '#dc2626', fontVariantNumeric: 'tabular-nums' }}>₹{ded.toLocaleString('en-IN')}</td>
                    <td style={{ padding: 12, fontWeight: 700, color: net >= 0 ? '#059669' : '#dc2626', fontVariantNumeric: 'tabular-nums' }}>
                      ₹{net.toLocaleString('en-IN')}
                    </td>
                    <td style={{ padding: 12, fontVariantNumeric: 'tabular-nums' }}>{margin}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
