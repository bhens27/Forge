import { useState, useEffect } from 'react';
import type { SetData, Exercise } from '../types';
import { I } from './icons';
import { numInput, inputLabel, btnP } from '../styles/shared';

interface Props {
  setIdx: number;
  set: SetData;
  last: SetData | null | undefined;
  exercise: Exercise;
  setType?: string;
  readOnly?: boolean;
  onComplete: (setIdx: number, data: SetData) => void;
}

// Negative weight means assisted; display with − prefix and "assist" label.
const weightDisplay = (w: number | null | undefined): string => {
  if (w == null) return '';
  if (w < 0) return `−${Math.abs(w)}kg assist × `;
  return `${w}kg × `;
};

const repsDisplay = (r: number | null | undefined, holdSeconds: boolean | undefined): string => {
  if (r == null) return '';
  return holdSeconds ? `${r}s` : `${r}`;
};

export function SetRow({ setIdx, set, last, exercise, setType, readOnly, onComplete }: Props) {
  const isFixedAssist = setType === 'assist';

  // For assistable exercises the mode is user-togglable; pre-select from stored weight sign.
  const deriveAssist = (storedWeight: number | null | undefined) => {
    if (isFixedAssist) return true;
    if (exercise.assistable) return storedWeight != null && storedWeight < 0;
    return false;
  };

  const initIsAssist = deriveAssist(set.weight ?? last?.weight);

  const [editing, setEditing] = useState(!set.done);
  const [isAssist, setIsAssist] = useState(initIsAssist);
  const [weight, setWeight] = useState<string>(() => {
    const w = set.weight ?? last?.weight;
    if (w == null) return '';
    return String(initIsAssist ? Math.abs(w) : w);
  });
  const [reps, setReps] = useState<string>(() => {
    const r = set.reps ?? last?.reps;
    return r != null ? String(r) : '';
  });

  useEffect(() => {
    if (!set.done) {
      const newAssist = deriveAssist(set.weight ?? last?.weight);
      setIsAssist(newAssist);
      const w = set.weight ?? last?.weight;
      setWeight(w != null ? String(newAssist ? Math.abs(w) : w) : '');
      const r = set.reps ?? last?.reps;
      setReps(r != null ? String(r) : '');
    }
    // intentionally only resets when exercise or set index changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise.name, setIdx]);

  const confirm = () => {
    const rawW = weight === '' ? null : parseFloat(weight);
    const w = rawW == null || isNaN(rawW) ? null : (isAssist ? -Math.abs(rawW) : rawW);
    const r = reps === '' ? null : parseInt(reps, 10);
    if (r === null || isNaN(r)) return;
    onComplete(setIdx, { weight: w, reps: r, done: true });
    setEditing(false);
  };

  // Read-only: completed set
  if (readOnly && set.done) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10, background: 'var(--cardHi)', border: '1px solid rgba(125,212,154,0.3)' }}>
        <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'rgba(125,212,154,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <I.Check size={14} color="var(--success)" sw={3} />
        </div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'baseline', gap: 12 }}>
          <span style={{ color: 'var(--muted)', fontSize: 11, fontWeight: 600, letterSpacing: '0.08em' }}>SET {setIdx + 1}</span>
          <span className="mono" style={{ fontSize: 16, fontWeight: 600 }}>
            {weightDisplay(set.weight)}{repsDisplay(set.reps, exercise.holdSeconds)}
          </span>
        </div>
      </div>
    );
  }

  // Read-only: unlogged set
  if (readOnly && !set.done) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10, background: 'var(--card)', border: '1px solid var(--border)', opacity: 0.45 }}>
        <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'var(--bg)', border: '1px solid var(--border)', flexShrink: 0 }} />
        <span style={{ color: 'var(--muted)', fontSize: 11, fontWeight: 600, letterSpacing: '0.08em' }}>SET {setIdx + 1}</span>
        <span className="mono" style={{ color: 'var(--dim)', fontSize: 14 }}>—</span>
      </div>
    );
  }

  if (set.done && !editing) {
    return (
      <div onClick={() => setEditing(true)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10, background: 'var(--cardHi)', border: '1px solid rgba(125,212,154,0.3)', cursor: 'pointer' }}>
        <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'rgba(125,212,154,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <I.Check size={14} color="var(--success)" sw={3} />
        </div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'baseline', gap: 12 }}>
          <span style={{ color: 'var(--muted)', fontSize: 11, fontWeight: 600, letterSpacing: '0.08em' }}>SET {setIdx + 1}</span>
          <span className="mono" style={{ fontSize: 16, fontWeight: 600 }}>
            {weightDisplay(set.weight)}{repsDisplay(set.reps, exercise.holdSeconds)}
          </span>
        </div>
        <I.ChevR size={14} color="var(--dim)" />
      </div>
    );
  }

  return (
    <div style={{ padding: 12, borderRadius: 10, background: 'var(--cardHi)', border: '1px solid var(--borderHi)' }}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ color: 'var(--accent)', fontSize: 11, fontWeight: 700, letterSpacing: '0.1em' }}>
          SET {setIdx + 1}{isAssist ? ' · ASSISTED' : ''}
        </span>
        {last && (
          <span className="mono" style={{ fontSize: 11, color: 'var(--dim)' }}>
            last: {last.weight != null ? weightDisplay(last.weight) : ''}{last.reps != null ? repsDisplay(last.reps, exercise.holdSeconds) : '—'}
          </span>
        )}
      </div>

      {/* LOADED / ASSIST toggle — only for assistable exercises with no fixed setType */}
      {exercise.assistable && !isFixedAssist && (
        <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
          {([false, true] as const).map((assist) => (
            <button
              key={String(assist)}
              onClick={() => setIsAssist(assist)}
              style={{
                flex: 1, height: 28, borderRadius: 6,
                fontSize: 10, fontWeight: 700, letterSpacing: '0.06em',
                cursor: 'pointer',
                background: isAssist === assist
                  ? (assist ? 'rgba(212,150,10,0.15)' : 'rgba(88,130,183,0.12)')
                  : 'transparent',
                border: `1px solid ${isAssist === assist
                  ? (assist ? 'rgba(212,150,10,0.5)' : 'rgba(88,130,183,0.4)')
                  : 'var(--border)'}`,
                color: isAssist === assist
                  ? (assist ? '#D4960A' : '#7082B3')
                  : 'var(--dim)',
              }}
            >
              {assist ? 'ASSIST' : 'LOADED'}
            </button>
          ))}
        </div>
      )}

      {/* Weight / reps inputs */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, alignItems: 'center' }}>
        <div>
          <label style={inputLabel}>{isAssist ? 'ASSIST (kg)' : 'WEIGHT (kg)'}</label>
          <input
            type="number"
            inputMode="decimal"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder={isAssist ? 'e.g. 20' : exercise.bodyweight ? 'BW' : '0'}
            style={numInput}
          />
        </div>
        <div>
          <label style={inputLabel}>{exercise.holdSeconds ? 'HOLD (s)' : 'REPS'}</label>
          <input
            type="number"
            inputMode="numeric"
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            placeholder={exercise.holdSeconds ? 'sec' : '0'}
            style={numInput}
          />
        </div>
        <button onClick={confirm} style={{ ...btnP(46), width: 46, padding: 0, marginTop: 14 }}>
          <I.Check size={18} sw={2.5} />
        </button>
      </div>
    </div>
  );
}
