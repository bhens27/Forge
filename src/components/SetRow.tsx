import { useState, useEffect } from 'react';
import type { SetData, Exercise } from '../types';
import { I } from './icons';
import { numInput, inputLabel, btnP } from '../styles/shared';
import { store } from '../lib/store';
import { LOAD_LABEL, kgToLb, lbToKg } from '../lib/progression';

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
const weightDisplay = (w: number | null | undefined, lb?: number | null): string => {
  if (w == null) return '';
  if (w < 0) return `−${Math.abs(w)}kg assist × `;
  return lb != null ? `${w}kg (${lb}lb) × ` : `${w}kg × `;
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
  const isStack = exercise.loadType === 'stack';
  const unitKey = `unit:${exercise.name}`;
  const [unit, setUnitState] = useState<'kg' | 'lb'>(() => (isStack ? (store.get<'kg' | 'lb'>(unitKey, 'kg') ?? 'kg') : 'kg'));
  const toDisplay = (w: number | null | undefined, lb: number | null | undefined, u: 'kg' | 'lb'): string => {
    if (w == null) return '';
    if (u === 'lb') return String(lb ?? kgToLb(Math.abs(w)));
    return String(Math.abs(w));
  };
  const [note, setNote] = useState<string>(set.note ?? '');

  const [editing, setEditing] = useState(!set.done);
  const [isAssist, setIsAssist] = useState(initIsAssist);
  const [weight, setWeight] = useState<string>(() => {
    const src = set.weight != null ? set : last;
    if (src?.weight == null) return '';
    return initIsAssist ? String(Math.abs(src.weight)) : toDisplay(src.weight, src.lb, unit);
  });
  const [reps, setReps] = useState<string>(() => {
    const r = set.reps ?? last?.reps;
    return r != null ? String(r) : '';
  });

  useEffect(() => {
    if (!set.done) {
      const newAssist = deriveAssist(set.weight ?? last?.weight);
      setIsAssist(newAssist);
      const src = set.weight != null ? set : last;
      setWeight(src?.weight != null ? (newAssist ? String(Math.abs(src.weight)) : toDisplay(src.weight, src.lb, unit)) : '');
      const r = set.reps ?? last?.reps;
      setReps(r != null ? String(r) : '');
    }
    // intentionally only resets when exercise or set index changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise.name, setIdx]);

  const switchUnit = (u: 'kg' | 'lb') => {
    if (u === unit) return;
    const n = parseFloat(weight);
    if (!isNaN(n)) setWeight(String(u === 'lb' ? kgToLb(n) : lbToKg(n)));
    setUnitState(u);
    store.set(unitKey, u);
  };

  const confirm = () => {
    const rawW = weight === '' ? null : parseFloat(weight);
    const valid = rawW != null && !isNaN(rawW);
    const inLb = isStack && unit === 'lb' && !isAssist && valid;
    const kg = valid ? (inLb ? lbToKg(rawW as number) : (rawW as number)) : null;
    const w = kg == null ? null : (isAssist ? -Math.abs(kg) : kg);
    const r = reps === '' ? null : parseInt(reps, 10);
    if (r === null || isNaN(r)) return;
    const data: SetData = { weight: w, reps: r, done: true };
    if (inLb) data.lb = rawW;
    if (note.trim()) data.note = note.trim();
    onComplete(setIdx, data);
    setEditing(false);
  };

  const loadLabel = exercise.loadType ? LOAD_LABEL[exercise.loadType] : 'WEIGHT';
  const noteLine = set.note ? <div style={{ fontSize: 11, color: 'var(--dim)', marginTop: 2 }}>{set.note}</div> : null;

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
            {weightDisplay(set.weight, set.lb)}{repsDisplay(set.reps, exercise.holdSeconds)}
          </span>
          {noteLine}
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
            {weightDisplay(set.weight, set.lb)}{repsDisplay(set.reps, exercise.holdSeconds)}
          </span>
          {noteLine}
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
            last: {last.weight != null ? weightDisplay(last.weight, last.lb) : ''}{last.reps != null ? repsDisplay(last.reps, exercise.holdSeconds) : '—'}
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

      {/* kg / lb switch for cable and pin-stack machines */}
      {isStack && !isAssist && (
        <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
          {(['kg', 'lb'] as const).map((u) => (
            <button
              key={u}
              onClick={() => switchUnit(u)}
              style={{
                flex: 1, height: 26, borderRadius: 6, fontSize: 10, fontWeight: 700, letterSpacing: '0.06em', cursor: 'pointer',
                background: unit === u ? 'rgba(229,138,90,0.15)' : 'transparent',
                border: `1px solid ${unit === u ? 'rgba(229,138,90,0.4)' : 'var(--border)'}`,
                color: unit === u ? 'var(--accent)' : 'var(--dim)',
              }}
            >
              {u === 'kg' ? 'STACK IN KG' : 'STACK IN LB'}
            </button>
          ))}
        </div>
      )}

      {/* Weight / reps inputs */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, alignItems: 'center' }}>
        <div>
          <label style={inputLabel}>{isAssist ? 'ASSIST (kg)' : `${loadLabel} (${isStack ? unit : 'kg'})`}</label>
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
      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note (optional)"
        style={{ marginTop: 8, width: '100%', height: 32, background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 8, padding: '0 10px', fontSize: 12, outline: 'none' }}
      />
    </div>
  );
}
