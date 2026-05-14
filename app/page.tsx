'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Trash2,
  TrendingUp,
  AlertCircle,
  Calendar,
  Gauge,
  Download,
  Upload,
  LogOut,
} from 'lucide-react';

interface Entry {
  id: string;
  date: string;
  kilometers: number;
  note: string;
}

const MONTHLY_LIMIT = 1000;
const ACCENT = '#990000';

export default function MileageTracker() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [kilometers, setKilometers] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Load entries on mount
  useEffect(() => {
    fetch('/api/entries')
      .then((r) => r.json())
      .then((data) => {
        if (data.entries) setEntries(data.entries);
      })
      .catch(() => setError('Laden fehlgeschlagen'))
      .finally(() => setLoading(false));
  }, []);

  const addEntry = async () => {
    setError('');
    const km = parseFloat(kilometers);
    if (!date || isNaN(km) || km < 0) {
      setError('Bitte Datum und gültigen Kilometerstand eingeben');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, kilometers: km, note: note.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Speichern fehlgeschlagen');
        return;
      }
      setEntries(data.entries);
      setKilometers('');
      setNote('');
      setDate(new Date().toISOString().split('T')[0]);
    } catch {
      setError('Verbindungsfehler');
    } finally {
      setSaving(false);
    }
  };

  const deleteEntry = async (id: string) => {
    try {
      const res = await fetch(`/api/entries/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) setEntries(data.entries);
    } catch {
      setError('Löschen fehlgeschlagen');
    }
  };

  const logout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    window.location.href = '/login';
  };

  const monthlyStats = useMemo(() => {
    if (entries.length < 2) return [];

    const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
    const monthMap = new Map<string, number>();

    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1];
      const curr = sorted[i];
      const distance = curr.kilometers - prev.kilometers;
      if (distance <= 0) continue;

      const prevDate = new Date(prev.date);
      const currDate = new Date(curr.date);
      const totalDays =
        (currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24);
      if (totalDays <= 0) continue;

      const kmPerDay = distance / totalDays;

      const cursor = new Date(prevDate);
      while (cursor < currDate) {
        const monthKey = `${cursor.getFullYear()}-${String(
          cursor.getMonth() + 1
        ).padStart(2, '0')}`;
        monthMap.set(monthKey, (monthMap.get(monthKey) || 0) + kmPerDay);
        cursor.setDate(cursor.getDate() + 1);
      }
    }

    return Array.from(monthMap.entries())
      .map(([month, km]) => ({ month, km: Math.round(km) }))
      .sort((a, b) => b.month.localeCompare(a.month));
  }, [entries]);

  const averageMonthly = useMemo(() => {
    if (monthlyStats.length === 0) return 0;
    const sum = monthlyStats.reduce((acc, m) => acc + m.km, 0);
    return Math.round(sum / monthlyStats.length);
  }, [monthlyStats]);

  const totalKm =
    entries.length > 1
      ? Math.max(...entries.map((e) => e.kilometers)) -
        Math.min(...entries.map((e) => e.kilometers))
      : 0;

  const formatMonth = (key: string) => {
    const [year, month] = key.split('-');
    const monthNames = [
      'Januar',
      'Februar',
      'März',
      'April',
      'Mai',
      'Juni',
      'Juli',
      'August',
      'September',
      'Oktober',
      'November',
      'Dezember',
    ];
    return `${monthNames[parseInt(month) - 1]} ${year}`;
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const exportCSV = () => {
    if (entries.length === 0) return;
    const header = 'Datum;Kilometerstand;Notiz';
    const rows = [...entries]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(
        (e) => `${e.date};${e.kilometers};"${(e.note || '').replace(/"/g, '""')}"`
      );
    const csv = '\uFEFF' + [header, ...rows].join('\r\n');
    download(csv, `kilometertagebuch_${today()}.csv`, 'text/csv;charset=utf-8');
  };

  const exportJSON = () => {
    if (entries.length === 0) return;
    download(
      JSON.stringify(entries, null, 2),
      `kilometertagebuch_${today()}.json`,
      'application/json'
    );
  };

  const importJSON = async (event: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error('Invalid');

      const importDates = new Set(parsed.map((e: Entry) => e.date));
      const kept = entries.filter((e) => !importDates.has(e.date));
      const merged = [...kept, ...parsed].sort((a, b) =>
        a.date.localeCompare(b.date)
      );

      // Push all to server: simplest is bulk replace via repeated POST,
      // but cleaner is a dedicated endpoint. For now, save state and tell user.
      // We'll do a quick replace via direct KV write through a bulk endpoint.
      const res = await fetch('/api/entries/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries: merged }),
      });

      if (res.ok) {
        const data = await res.json();
        setEntries(data.entries);
      } else {
        setError('Import fehlgeschlagen');
      }
    } catch {
      setError('Import fehlgeschlagen – ungültige JSON-Datei');
    }
    event.target.value = '';
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#999',
          fontSize: '14px',
        }}
      >
        Lade …
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', padding: '48px 24px' }}>
      <div style={{ maxWidth: '880px', margin: '0 auto' }}>
        {/* Header */}
        <header
          style={{
            marginBottom: '40px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div>
            <h1
              style={{
                fontSize: '28px',
                fontWeight: 600,
                letterSpacing: '-0.02em',
                marginBottom: '6px',
              }}
            >
              Kilometertagebuch
            </h1>
            <p style={{ fontSize: '14px', color: '#737373' }}>
              Limit:{' '}
              <span style={{ color: ACCENT, fontWeight: 500 }}>
                {MONTHLY_LIMIT} km
              </span>{' '}
              pro Monat
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              onClick={exportCSV}
              disabled={entries.length === 0}
              style={secondaryButtonStyle(entries.length === 0)}
              title="Als CSV exportieren"
            >
              <Download size={14} strokeWidth={1.75} /> CSV
            </button>
            <button
              onClick={exportJSON}
              disabled={entries.length === 0}
              style={secondaryButtonStyle(entries.length === 0)}
              title="Als JSON exportieren"
            >
              <Download size={14} strokeWidth={1.75} /> JSON
            </button>
            <label
              style={{ ...secondaryButtonStyle(false), cursor: 'pointer' }}
              title="JSON-Backup importieren"
            >
              <Upload size={14} strokeWidth={1.75} /> Import
              <input
                type="file"
                accept="application/json,.json"
                onChange={importJSON}
                style={{ display: 'none' }}
              />
            </label>
            <button
              onClick={logout}
              style={secondaryButtonStyle(false)}
              title="Abmelden"
            >
              <LogOut size={14} strokeWidth={1.75} />
            </button>
          </div>
        </header>

        {/* Stats */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
            marginBottom: '32px',
          }}
        >
          <StatCard
            label="Einträge"
            value={entries.length.toString()}
            icon={<Calendar size={14} strokeWidth={1.75} />}
          />
          <StatCard
            label="Gesamtstrecke"
            value={totalKm.toLocaleString('de-DE')}
            suffix="km"
            icon={<Gauge size={14} strokeWidth={1.75} />}
          />
          <StatCard
            label="Ø pro Monat"
            value={averageMonthly.toLocaleString('de-DE')}
            suffix="km"
            icon={<TrendingUp size={14} strokeWidth={1.75} />}
            highlight={averageMonthly > MONTHLY_LIMIT}
          />
        </section>

        {/* Add entry */}
        <section
          style={{
            backgroundColor: '#fff',
            border: '1px solid #ececec',
            borderRadius: '8px',
            padding: '24px',
            marginBottom: '32px',
          }}
        >
          <h2 style={sectionLabel}>Neuer Eintrag</h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
              marginBottom: '12px',
            }}
          >
            <FormField label="Datum">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                style={inputStyle}
              />
            </FormField>
            <FormField label="Kilometerstand">
              <input
                type="number"
                value={kilometers}
                onChange={(e) => setKilometers(e.target.value)}
                placeholder="z. B. 45200"
                style={inputStyle}
              />
            </FormField>
          </div>
          <FormField label="Notiz (optional)">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="z. B. Tankstopp, Urlaubsfahrt"
              style={inputStyle}
            />
          </FormField>

          {error && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                marginTop: '12px',
                color: ACCENT,
                fontSize: '13px',
              }}
            >
              <AlertCircle size={14} strokeWidth={2} /> {error}
            </div>
          )}

          <button
            onClick={addEntry}
            disabled={saving}
            style={{
              marginTop: '20px',
              padding: '10px 18px',
              backgroundColor: ACCENT,
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: 500,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              opacity: saving ? 0.6 : 1,
            }}
          >
            <Plus size={16} strokeWidth={2} /> {saving ? 'Speichere …' : 'Hinzufügen'}
          </button>
        </section>

        {/* Monthly */}
        {monthlyStats.length > 0 && (
          <section style={{ marginBottom: '32px' }}>
            <h2 style={sectionLabel}>Monatsverbrauch</h2>
            <div
              style={{
                backgroundColor: '#fff',
                border: '1px solid #ececec',
                borderRadius: '8px',
                overflow: 'hidden',
              }}
            >
              {monthlyStats.map(({ month, km }, idx) => {
                const percentage = (km / MONTHLY_LIMIT) * 100;
                const over = km > MONTHLY_LIMIT;
                return (
                  <div
                    key={month}
                    style={{
                      padding: '16px 20px',
                      borderBottom:
                        idx < monthlyStats.length - 1
                          ? '1px solid #f0f0f0'
                          : 'none',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '10px',
                      }}
                    >
                      <span style={{ fontSize: '14px', fontWeight: 500 }}>
                        {formatMonth(month)}
                      </span>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'baseline',
                          gap: '8px',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '15px',
                            fontWeight: 600,
                            color: over ? ACCENT : '#1a1a1a',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {km.toLocaleString('de-DE')}
                        </span>
                        <span style={{ fontSize: '12px', color: '#999' }}>
                          km
                        </span>
                        <span
                          style={{
                            fontSize: '12px',
                            color: over ? ACCENT : '#999',
                            fontVariantNumeric: 'tabular-nums',
                            marginLeft: '4px',
                            fontWeight: over ? 500 : 400,
                          }}
                        >
                          {Math.round(percentage)}%
                        </span>
                      </div>
                    </div>
                    <div
                      style={{
                        height: '4px',
                        backgroundColor: '#f0f0f0',
                        borderRadius: '2px',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.min(percentage, 100)}%`,
                          backgroundColor: over ? ACCENT : '#1a1a1a',
                          transition: 'width 0.4s ease',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Entries */}
        {entries.length > 0 && (
          <section>
            <h2 style={sectionLabel}>Alle Einträge</h2>
            <div
              style={{
                backgroundColor: '#fff',
                border: '1px solid #ececec',
                borderRadius: '8px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '120px 120px 1fr 40px',
                  gap: '16px',
                  padding: '12px 20px',
                  fontSize: '11px',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  color: '#999',
                  fontWeight: 500,
                  borderBottom: '1px solid #f0f0f0',
                }}
              >
                <span>Datum</span>
                <span style={{ textAlign: 'right' }}>Stand</span>
                <span>Notiz</span>
                <span></span>
              </div>
              {[...entries].reverse().map((entry, idx) => (
                <div
                  key={entry.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '120px 120px 1fr 40px',
                    gap: '16px',
                    padding: '14px 20px',
                    borderBottom:
                      idx < entries.length - 1 ? '1px solid #f5f5f5' : 'none',
                    fontSize: '14px',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {formatDate(entry.date)}
                  </span>
                  <span
                    style={{
                      textAlign: 'right',
                      fontVariantNumeric: 'tabular-nums',
                      fontWeight: 500,
                    }}
                  >
                    {entry.kilometers.toLocaleString('de-DE')} km
                  </span>
                  <span style={{ color: entry.note ? '#525252' : '#bbb' }}>
                    {entry.note || '—'}
                  </span>
                  <button
                    onClick={() => deleteEntry(entry.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#ccc',
                      padding: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                    }}
                    title="Löschen"
                  >
                    <Trash2 size={14} strokeWidth={1.75} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {entries.length === 0 && (
          <div
            style={{
              textAlign: 'center',
              padding: '48px 20px',
              color: '#999',
              fontSize: '14px',
            }}
          >
            Noch keine Einträge. Trage deinen ersten Kilometerstand oben ein.
          </div>
        )}
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  backgroundColor: '#fff',
  border: '1px solid #e5e5e5',
  borderRadius: '6px',
  color: '#1a1a1a',
  fontSize: '14px',
  outline: 'none',
};

const sectionLabel: React.CSSProperties = {
  fontSize: '12px',
  fontWeight: 500,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: '#999',
  marginBottom: '12px',
};

const secondaryButtonStyle = (disabled: boolean): React.CSSProperties => ({
  padding: '8px 14px',
  backgroundColor: '#fff',
  color: disabled ? '#bbb' : '#1a1a1a',
  border: '1px solid #e5e5e5',
  borderRadius: '6px',
  fontSize: '13px',
  fontWeight: 500,
  cursor: disabled ? 'not-allowed' : 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  opacity: disabled ? 0.5 : 1,
});

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: 'block' }}>
      <span
        style={{
          display: 'block',
          fontSize: '12px',
          color: '#737373',
          marginBottom: '6px',
          fontWeight: 500,
        }}
      >
        {label}
      </span>
      {children}
    </label>
  );
}

function StatCard({
  label,
  value,
  suffix,
  icon,
  highlight,
}: {
  label: string;
  value: string;
  suffix?: string;
  icon: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <div
      style={{
        backgroundColor: '#fff',
        border: '1px solid #ececec',
        borderRadius: '8px',
        padding: '18px 20px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '12px',
          color: '#737373',
          marginBottom: '10px',
          fontWeight: 500,
        }}
      >
        {icon} {label}
      </div>
      <div
        style={{
          fontSize: '24px',
          fontWeight: 600,
          color: highlight ? ACCENT : '#1a1a1a',
          fontVariantNumeric: 'tabular-nums',
          letterSpacing: '-0.01em',
        }}
      >
        {value}
        {suffix && (
          <span
            style={{
              fontSize: '13px',
              color: '#999',
              marginLeft: '4px',
              fontWeight: 400,
            }}
          >
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

function today() {
  return new Date().toISOString().split('T')[0];
}

function download(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
