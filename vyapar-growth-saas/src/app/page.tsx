import React from 'react';

export default function HomePage() {
  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 960, margin: '40px auto', padding: '0 20px' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Vyapar Growth SaaS</h1>
      <p style={{ color: '#475569', marginTop: 8 }}>
        Multi-tenant RTO, SPF &amp; D2C COD-to-Prepaid automation for Indian e-commerce sellers.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginTop: 24 }}>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Total Orders</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>0</div>
        </div>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>High-Risk COD</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>0</div>
        </div>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>COD Value at Risk</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>₹0</div>
        </div>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>SPF Verified</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>0</div>
        </div>
      </div>
    </main>
  );
}
