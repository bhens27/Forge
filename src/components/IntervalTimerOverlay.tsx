import { useEffect, useRef, useState } from 'react';
import { I } from './icons';
import { btnG, btnP, btnS } from '../styles/shared';
import { formatMMSS, playBeep } from '../lib/utils';

type Phase = 'rep' | 'rest' | 'complete';

interface TimerState {
  phase: Phase;
  repIndex: number; // 0-based index of the current/just-finished rep
  remaining: number;
  paused: boolean;
}

interface Props {
  reps: number;
  speedKmh: number;
  distanceM: number;
  restSec: number;
  repDurationSec: number;
  onClose: () => void;
  onComplete: () => void;
}

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}
interface NavigatorWithWakeLock {
  wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
}

const alert = () => {
  if (navigator.vibrate) navigator.vibrate([300, 100, 300]);
  playBeep(800, 200);
};

export function IntervalTimerOverlay({ reps, speedKmh, distanceM, restSec, repDurationSec, onClose, onComplete }: Props) {
  const [state, setState] = useState<TimerState>({ phase: 'rep', repIndex: 0, remaining: repDurationSec, paused: false });
  const endRef = useRef(Date.now() + repDurationSec * 1000);
  const onCompleteRef = useRef(onComplete);
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);

  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  const advance = (auto: boolean) => {
    if (auto) alert();
    setState((prev) => {
      if (prev.phase === 'complete') return prev;
      if (prev.phase === 'rep') {
        const isLast = prev.repIndex === reps - 1;
        if (isLast) return { ...prev, phase: 'complete', remaining: 0, paused: false };
        endRef.current = Date.now() + restSec * 1000;
        return { ...prev, phase: 'rest', remaining: restSec, paused: false };
      }
      // prev.phase === 'rest'
      endRef.current = Date.now() + repDurationSec * 1000;
      return { ...prev, phase: 'rep', repIndex: prev.repIndex + 1, remaining: repDurationSec, paused: false };
    });
  };

  useEffect(() => {
    if (state.phase === 'complete' || state.paused) return;
    let firedThisPhase = false;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((endRef.current - Date.now()) / 1000));
      setState((prev) => (prev.remaining === remaining ? prev : { ...prev, remaining }));
      if (remaining <= 0 && !firedThisPhase) {
        firedThisPhase = true;
        advance(true);
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase, state.repIndex, state.paused]);

  useEffect(() => {
    if (state.phase === 'complete') onCompleteRef.current();
  }, [state.phase]);

  useEffect(() => {
    const nav = navigator as Navigator & NavigatorWithWakeLock;
    const requestLock = async () => {
      try {
        if (nav.wakeLock) wakeLockRef.current = await nav.wakeLock.request('screen');
      } catch { /* noop — not critical */ }
    };
    requestLock();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !wakeLockRef.current) requestLock();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
    };
  }, []);

  const pause = () => setState((prev) => ({ ...prev, paused: true }));
  const resume = () => {
    endRef.current = Date.now() + state.remaining * 1000;
    setState((prev) => ({ ...prev, paused: false }));
  };
  const skip = () => advance(false);

  const phaseLabel = state.phase === 'rep' ? `REP ${state.repIndex + 1} OF ${reps}` : state.phase === 'rest' ? 'REST' : 'COMPLETE';

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 70, background: 'var(--bg)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, ...btnG(40) }}>
        <I.X size={22} color="var(--muted)" />
      </button>

      <div style={{ color: 'var(--muted)', fontSize: 15, fontWeight: 700, letterSpacing: '0.15em', marginBottom: 10 }}>{phaseLabel}</div>

      <div className="anton" style={{ fontSize: 88, lineHeight: 1, marginBottom: 16, fontVariantNumeric: 'tabular-nums' }}>
        {state.phase === 'complete' ? '—' : formatMMSS(state.remaining)}
      </div>

      <div style={{ fontSize: 20, fontWeight: 600, color: state.phase === 'rest' ? 'var(--muted)' : 'var(--accent)', marginBottom: 36 }}>
        {state.phase === 'rep' ? `${speedKmh} km/h · ${distanceM}m` : state.phase === 'rest' ? 'Rest' : `${reps} reps done`}
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 44, flexWrap: 'wrap', justifyContent: 'center', maxWidth: 320 }}>
        {Array.from({ length: reps }).map((_, i) => {
          const done = i < state.repIndex || state.phase === 'complete' || (i === state.repIndex && state.phase === 'rest');
          const current = i === state.repIndex && state.phase === 'rep';
          return (
            <div
              key={i}
              style={{
                width: 14, height: 14, borderRadius: '50%',
                background: done ? 'var(--success)' : current ? 'var(--accent)' : 'var(--border)',
                border: current ? '2px solid var(--accent)' : 'none',
                boxShadow: current ? '0 0 0 3px rgba(229,138,90,0.2)' : 'none',
              }}
            />
          );
        })}
      </div>

      {state.phase !== 'complete' ? (
        <div style={{ display: 'flex', gap: 10, width: '100%', maxWidth: 320 }}>
          <button onClick={state.paused ? resume : pause} style={{ ...btnS(52), flex: 1 }}>
            {state.paused ? <><I.Play size={16} /> Resume</> : <><I.Pause size={16} /> Pause</>}
          </button>
          <button onClick={skip} style={{ ...btnS(52), flex: 1 }}>
            Skip <I.ChevR size={14} />
          </button>
        </div>
      ) : (
        <button onClick={onClose} style={{ ...btnP(52), width: '100%', maxWidth: 320 }}>
          <I.Check size={16} /> Done
        </button>
      )}
    </div>
  );
}
