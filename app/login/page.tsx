'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Fehler');
        setLoading(false);
        return;
      }

      router.push('/');
      router.refresh();
    } catch {
      setError('Verbindungsfehler');
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <form
        onSubmit={submit}
        style={{
          width: '100%',
          maxWidth: '360px',
          backgroundColor: '#fff',
          border: '1px solid #ececec',
          borderRadius: '8px',
          padding: '32px',
        }}
      >
        <h1
          style={{
            fontSize: '20px',
            fontWeight: 600,
            letterSpacing: '-0.02em',
            marginBottom: '4px',
          }}
        >
          Kilometertagebuch
        </h1>
        <p style={{ fontSize: '13px', color: '#737373', marginBottom: '24px' }}>
          Bitte Passwort eingeben.
        </p>

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Passwort"
          autoFocus
          style={{
            width: '100%',
            padding: '10px 12px',
            backgroundColor: '#fff',
            border: '1px solid #e5e5e5',
            borderRadius: '6px',
            fontSize: '14px',
            outline: 'none',
            marginBottom: '12px',
          }}
        />

        {error && (
          <p style={{ color: '#990000', fontSize: '13px', marginBottom: '12px' }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || !password}
          style={{
            width: '100%',
            padding: '10px 18px',
            backgroundColor: '#990000',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            fontSize: '14px',
            fontWeight: 500,
            opacity: loading || !password ? 0.5 : 1,
          }}
        >
          {loading ? 'Prüfe …' : 'Anmelden'}
        </button>
      </form>
    </div>
  );
}
