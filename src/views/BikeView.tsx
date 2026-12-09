import { useState } from 'react';
import type { BikeBlock, RunSession } from '../types';
import { I } from '../components/icons';
import { BIKE_TEMPLATES, DEFAULT_FTP } from '../data/program';
import { store } from '../lib/store';
import { btnG, btnP, btnS, inputLabel, topBar } from '../styles/shared';

interface Props {
  session: RunSession;
  kind: 'threshold' | 'steady';
  saved: RunSession | undefined;
  lastRide: RunSession | undefined;
  onSave: (data: Partial<RunSession>) => void;
  onBack: () => void;
}

const FIELDS: { key: keyof BikeBlock; label: string }[] = [
  { key: 'minutes', label: 'MIN' },
  { key: 'target', label: 'TARGET W' },
  { key: 'avgW', label: 'AVG W' },
  { key: 'avgHr', label: 'AVG HR' },
  { key: 'peakHr', label: 'PEAK HR' },
  { key: 'cadence', label: 'RPM' },
  { key: 'pes', label: 'PES' },
];

const cell: React.CSSProperties = {
  width: '100%', height: 36, background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--border)',
  borderRadius: 8, padding: '0 6px', fontFamily: "'JetBrains Mono', monospace", fontSize: 14, fontWeight: 600,
  outline: 'none', textAlign: 'center',
};

export function BikeView({ session, kind, saved, lastRide, onSave, onBack }: Props) {
  const [ftp, setFtp] = useState<string>(() => String(saved?.ftp ?? store.get<number>('ftp', DEFAULT_FTP) ?? DEFAULT_FTP));
  const [blocks, setBlocks] = useState<BikeBlock[]>(() => {
    if (saved?.bikeBlocks?.length) return saved.bikeBlocks;
    const src = lastRide?.bikeBlocks?.length ? lastRide.bikeBlocks : BIKE_TEMPLATES[kind] ?? [{ label: 'Ride', minutes: '45', target: '' }];
    return src.map((b) => ({ label: b.label, minutes: b.minutes, target: b.target }));
  });
  const [notes, setNotes] = useState(saved?.notes ?? '');

  const update = (i: number, key: keyof BikeBlock, value: string) =>
    setBlocks((prev) => prev.map((b, j) => (j === i ? { ...b, [key]: value } : b)));

  const ftpNum = parseFloat(ftp);
  const pct = (w?: string) => {
    const n = parseFloat(w ?? '');
    return ftpNum > 0 && !isNaN(n) ? `${Math.round((n / ftpNum) * 100)}%` : '';
  };
  const totalMin = blocks.reduce((s, b) => s + (parseFloat(b.minutes ?? '') || 0), 0);

  const save = () => {
    if (ftpNum > 0) store.set('ftp', ftpNum);
    onSave({ bikeBlocks: blocks, ftp: ftpNum > 0 ? ftpNum : undefined, notes, duration: String(totalMin) });
  };

  return (
    <div style={{ paddingBottom: 100 }}>
      <div style={topBar}>
        <button onClick={onBack} style={btnG()}><I.ChevL size={20} /></button>
        <div style={{ flex: 1, textAlign: 'center' }}>
          <div style={{ color: 'var(--muted)', fontSize: 10, letterSpacing: '0.15em', fontWeight: 700 }}>
            {session.day.toUpperCase()} · {session.date}{session.gym ? ` · ${session.gym.toUpperCase()}` : ''}
          </div>
          <div className="anton" style={{ fontSize: 18 }}>{session.name.toUpperCase()}</div>
        </div>
        <div style={{ width: 36 }} />
      </div>

      <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'end' }}>
          <div style={{ width: 110 }}>
            <label style={inputLabel}>FTP (W)</label>
            <input type="number" inputMode="numeric" value={ftp} onChange={(e) => setFtp(e.target.value)} style={cell} />
          </div>
          <div style={{ flex: 1, color: 'var(--muted)', fontSize: 12, paddingBottom: 8 }}>
            {totalMin} min · seated, 76–85 rpm · ERG: red button on right shifter, then up/down
          </div>
        </div>

        {blocks.map((b, i) => (
          <div key={i} style={{ padding: 12, borderRadius: 12, background: 'var(--card)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <input
                value={b.label ?? ''}
                onChange={(e) => update(i, 'label', e.target.value)}
                placeholder={`Block ${i + 1}`}
                style={{ flex: 1, height: 30, background: 'transparent', color: 'var(--text)', border: 'none', fontSize: 14, fontWeight: 600, outline: 'none' }}
              />
              <span className="mono" style={{ fontSize: 11, color: 'var(--accent)' }}>{pct(b.target)}</span>
              <button onClick={() => setBlocks((prev) => prev.filter((_, j) => j !== i))} style={btnG(28)}><I.X size={14} color="var(--dim)" /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
              {FIELDS.map((f) => (
                <div key={f.key}>
                  <label style={inputLabel}>{f.label}</label>
                  <input type="number" inputMode="decimal" value={b[f.key] ?? ''} onChange={(e) => update(i, f.key, e.target.value)} style={cell} />
                </div>
              ))}
            </div>
          </div>
        ))}

        <button onClick={() => setBlocks((prev) => [...prev, { label: '', minutes: '', target: '' }])} style={{ ...btnS(40), width: '100%' }}>
          <I.Plus size={14} /> Add block
        </button>

        <div>
          <label style={inputLabel}>NOTES</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            style={{ width: '100%', background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 8, padding: 10, fontSize: 13, outline: 'none', resize: 'vertical' }}
          />
        </div>

        <button onClick={save} style={{ ...btnP(50), width: '100%' }}>
          <I.Check size={16} sw={2.5} /> Save ride
        </button>
      </div>
    </div>
  );
}
