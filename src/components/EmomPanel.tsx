import { useEffect, useRef, useState } from 'react';
import type { EmomData } from '../types';
import { nextEmom } from '../lib/progression';
import { playBeep } from '../lib/utils';
import { btnP, btnS, inputLabel, numInput } from '../styles/shared';

interface Props {
  base: { minutes: number; repsPerMin: number };
  current?: EmomData;
  last?: EmomData;
  readOnly?: boolean;
  onComplete: (emom: EmomData) => void;
}

export function EmomPanel({ base, current, last, readOnly, onComplete }: Props) {
  const suggested = nextEmom(last, base);
  const [minutes, setMinutes] = useState(String(current?.minutes ?? suggested.minutes));
  const [rpm, setRpm] = useState(String(current?.repsPerMin ?? suggested.repsPerMin));
  const [manual, setManual] = useState(current?.completedMinutes != null ? String(current.completedMinutes) : '');
  const [running, setRunning] = useState(false);

  const total = parseInt(minutes, 10) || 0;
  const perMin = parseInt(rpm, 10) || 0;

  const finish = (completed: number) => {
    onComplete({ minutes: total, repsPerMin: perMin, completedMinutes: completed });
    setRunning(false);
  };

  if (readOnly || current?.completedMinutes != null && !running) {
    const c = current?.completedMinutes ?? 0;
    return (
      <div style={{ padding: 12, borderRadius: 10, background: 'var(--cardHi)', border: '1px solid rgba(125,212,154,0.3)' }}>
        <div className="mono" style={{ fontSize: 15, fontWeight: 600 }}>
          {current ? `${c}/${current.minutes} min × ${current.repsPerMin} = ${c * current.repsPerMin} reps` : '—'}
        </div>
        {!readOnly && (
          <button onClick={() => onComplete({ minutes: total, repsPerMin: perMin, completedMinutes: null })} style={{ ...btnS(30), marginTop: 8, width: '100%', fontSize: 11 }}>
            Redo
          </button>
        )}
      </div>
    );
  }

  return (
    <div style={{ padding: 12, borderRadius: 10, background: 'var(--cardHi)', border: '1px solid var(--borderHi)' }}>
      {last && (
        <div className="mono" style={{ fontSize: 11, color: 'var(--dim)', marginBottom: 8 }}>
          last: {last.completedMinutes ?? 0}/{last.minutes} min × {last.repsPerMin}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
        <div>
          <label style={inputLabel}>MINUTES</label>
          <input type="number" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} style={numInput} />
        </div>
        <div>
          <label style={inputLabel}>REPS / MIN</label>
          <input type="number" inputMode="numeric" value={rpm} onChange={(e) => setRpm(e.target.value)} style={numInput} />
        </div>
      </div>
      <button onClick={() => setRunning(true)} disabled={!total || !perMin} style={{ ...btnP(44), width: '100%', marginBottom: 8 }}>
        Start EMOM timer
      </button>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, alignItems: 'end' }}>
        <div>
          <label style={inputLabel}>OR LOG MINUTES COMPLETED</label>
          <input type="number" inputMode="numeric" value={manual} onChange={(e) => setManual(e.target.value)} placeholder={String(total)} style={numInput} />
        </div>
        <button
          onClick={() => { const m = parseInt(manual || String(total), 10); if (!isNaN(m)) finish(Math.min(m, total)); }}
          style={{ ...btnS(46), padding: '0 14px', fontSize: 12 }}
        >
          Log
        </button>
      </div>
      {running && <EmomTimer minutes={total} repsPerMin={perMin} onDone={finish} onCancel={() => setRunning(false)} />}
    </div>
  );
}

function EmomTimer({ minutes, repsPerMin, onDone, onCancel }: { minutes: number; repsPerMin: number; onDone: (completed: number) => void; onCancel: () => void }) {
  const startRef = useRef(Date.now() + 10_000); // 10-second lead-in
  const [now, setNow] = useState(Date.now());
  const lastBeepMin = useRef(-2);
  const doneRef = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, []);

  const elapsed = (now - startRef.current) / 1000;
  const minuteIdx = Math.floor(elapsed / 60); // -1 during lead-in
  const secLeft = elapsed < 0 ? Math.ceil(-elapsed) : 60 - Math.floor(elapsed % 60);

  useEffect(() => {
    if (minuteIdx >= 0 && minuteIdx !== lastBeepMin.current && minuteIdx < minutes) {
      lastBeepMin.current = minuteIdx;
      playBeep(880, 400);
      if (navigator.vibrate) navigator.vibrate(300);
    }
    if (minuteIdx >= minutes && !doneRef.current) {
      doneRef.current = true;
      playBeep(1200, 600);
      onDone(minutes);
    }
  }, [minuteIdx, minutes, onDone]);

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 70, background: 'rgba(10,14,20,0.96)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 18 }}>
      <div style={{ color: 'var(--muted)', fontSize: 12, fontWeight: 700, letterSpacing: '0.15em' }}>
        {minuteIdx < 0 ? 'GET READY' : `MINUTE ${minuteIdx + 1} / ${minutes}`}
      </div>
      <div className="anton" style={{ fontSize: 96, lineHeight: 1, color: 'var(--accent)' }}>{secLeft}</div>
      <div className="anton" style={{ fontSize: 28 }}>{repsPerMin} REPS</div>
      <button
        onClick={() => { doneRef.current = true; onDone(Math.max(0, minuteIdx)); }}
        style={{ ...btnS(50), width: '100%', maxWidth: 320, color: 'var(--danger)', borderColor: 'rgba(229,106,106,0.4)' }}
      >
        Missed this minute — stop here
      </button>
      <button onClick={onCancel} style={{ background: 'none', border: 'none', color: 'var(--dim)', fontSize: 13 }}>Cancel</button>
    </div>
  );
}
