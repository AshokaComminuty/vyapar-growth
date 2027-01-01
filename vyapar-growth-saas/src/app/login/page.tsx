'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'OWNER' | 'STAFF'>('OWNER');
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: isSignup ? 'signup' : 'login',
        email,
        password,
        name,
        role,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Authentication failed');
      return;
    }
    router.push('/');
  };

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 420, margin: '64px auto', padding: 24, border: '1px solid #e2e8f0', borderRadius: 14, background: '#fff' }}>
      <h1 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: 6 }}>
        {isSignup ? 'Create Vyapar Growth Account' : 'Sign In to Vyapar Growth'}
      </h1>
      <p style={{ fontSize: 13, color: '#64748b', marginBottom: 18 }}>
        Multi-user workspace access for Owners &amp; Packing Staff.
      </p>
      <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
        {isSignup && (
          <>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name" required style={{ padding: 10, border: '1px solid #cbd5e1', borderRadius: 8 }} />
            <select value={role} onChange={(e) => setRole(e.target.value as 'OWNER' | 'STAFF')} style={{ padding: 10, border: '1px solid #cbd5e1', borderRadius: 8 }}>
              <option value="OWNER">Store Owner / Admin</option>
              <option value="STAFF">Packing Staff</option>
            </select>
          </>
        )}
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" required style={{ padding: 10, border: '1px solid #cbd5e1', borderRadius: 8 }} />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" required style={{ padding: 10, border: '1px solid #cbd5e1', borderRadius: 8 }} />
        {error && <div style={{ color: '#dc2626', fontSize: 13, fontWeight: 600 }}>{error}</div>}
        <button type="submit" style={{ padding: 10, background: '#ea580c', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>
          {isSignup ? 'Create Account' : 'Sign In'}
        </button>
      </form>
      <button
        onClick={() => setIsSignup(!isSignup)}
        style={{ marginTop: 14, background: 'none', border: 'none', color: '#475569', fontSize: 13, cursor: 'pointer', textDecoration: 'underline' }}
      >
        {isSignup ? 'Already have an account? Sign In' : 'New user? Create an account'}
      </button>
    </main>
  );
}
