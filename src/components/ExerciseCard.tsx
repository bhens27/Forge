import { useState } from 'react';
import type { Exercise, ExerciseSessionData, LiftSession, Session, SetData } from '../types';
import { EmomPanel } from './EmomPanel';
import { suggestTarget } from '../lib/progression';
import { store } from '../lib/store';
import { I } from './icons';
import { SetRow } from './SetRow';
import { btnG } from '../styles/shared';
import { todayKey } from '../lib/utils';

type Intent = 'up' | 'stay' | 'down';

interface IntentCfg {
  icon: React.ReactNode;
  color: string;
  bg: string;
  border: string;
}

const INTENT: Record<Intent, IntentCfg> = {
  up:   { icon: <I.ChevU size={11} />, color: 'var(--success)',  bg: 'rgba(125,212,154,0.15)', border: 'rgba(125,212,154,0.5)' },
  stay: { icon: <I.Minus  size={11} />, color: 'var(--muted)',    bg: 'rgba(140,148,164,0.12)', border: 'rgba(140,148,164,0.4)' },
  down: { icon: <I.ChevD size={11} />, color: '#D4960A',         bg: 'rgba(212,150,10,0.12)',  border: 'rgba(212,150,10,0.4)' },
};

interface Props {
  exercise: Exercise;
  exerciseIdx: number;
  sets: SetData[];
  data?: ExerciseSessionData;
  day: string;
  date?: string;
  lastSession: LiftSession | undefined;
  startingWeight: number | undefined;
  intent?: Intent;
  variant?: string;
  history?: Session[];
  readOnly?: boolean;
  onSetComplete: (exIdx: number, setIdx: number, data: SetData) => void;
  onIntentChange?: (intent: Intent) => void;
  onVariantChange?: (variant: string) => void;
  onShowHistory: () => void;
  onPatch?: (patch: Partial<ExerciseSessionData>) => void;
  expanded: boolean;
  onToggle: () => void;
}

export function ExerciseCard({ exercise, exerciseIdx, sets, data, day, date, lastSession, startingWeight, intent, variant, history, readOnly, onSetComplete, onIntentChange, onVariantChange, onShowHistory, onPatch, expanded, onToggle }: Props) {
  const doneCount = sets.filter((s) => s.done).length;
  const skipped = data?.skipped === true;
  const allDone = skipped || doneCount === exercise.sets;
  const settingsKey = `machineSettings:${exercise.name}`;
  const [settingsText, setSettingsText] = useState<string>(() => data?.settings ?? store.get<string>(settingsKey, '') ?? '');
  const saveSettings = () => {
    if (readOnly) return;
    store.set(settingsKey, settingsText);
    if ((data?.settings ?? '') !== settingsText) onPatch?.({ settings: settingsText });
  };

  // When the exercise has variants, find the last session that used the SAME variant.
  // Otherwise fall back to the provided lastSession.
  const variantLastSession: LiftSession | undefined = (() => {
    if (!exercise.variants || !variant || !history) return lastSession;
    const today = todayKey();
    const first = exercise.variants[0];
    return (history.filter((s): s is LiftSession => s.type === 'lift'))
      .find((s) => s.date !== today && s.day === day && (() => {
        const e = s.sessionData.find((x) => x.name === exercise.name);
        return !!e && (e.variant ?? first) === variant;
      })());
  })();

  // Fallback (e.g. a lift moved to another day in 3-day / 2-day mode): the most recent earlier
  // session that has this exercise with the same rep scheme, so 4×5 bench and 3×8 bench stay apart.
  const sameDaySets = variantLastSession?.sessionData?.find((e) => e.name === exercise.name)?.sets ?? [];
  const fallbackSession: LiftSession | undefined = sameDaySets.some((x) => x.done) || !history
    ? undefined
    : (() => {
        const before = date ?? todayKey();
        const first = exercise.variants?.[0];
        return history
          .filter((s): s is LiftSession => s.type === 'lift' && s.date < before)
          .find((s) => {
            const e = s.sessionData.find((x) => x.name === exercise.name);
            if (!e || !e.sets.some((x) => x.done)) return false;
            const def = s.exercises.find((x) => x.name === exercise.name);
            if (def && String(def.reps) !== String(exercise.reps)) return false;
            if (exercise.variants && variant && (e.variant ?? first) !== variant) return false;
            return true;
          });
      })();
  const sourceSession = fallbackSession ?? variantLastSession;
  const lastSets = sourceSession?.sessionData?.find((e) => e.name === exercise.name)?.sets ?? [];
  const syntheticLast: SetData | null = startingWeight != null
    ? { weight: startingWeight, reps: typeof exercise.reps === 'number' ? exercise.reps : null }
    : null;

  const lastData = sourceSession?.sessionData?.find((e) => e.name === exercise.name);
  const target = suggestTarget(exercise, lastSets);

  return (
    <div style={{ background: 'var(--card)', border: `1px solid ${allDone ? 'rgba(125,212,154,0.4)' : 'var(--border)'}`, borderRadius: 14, overflow: 'hidden', transition: 'border-color 0.3s' }}>
      <div onClick={onToggle} style={{ padding: '14px 16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }}>
        {/* Badge */}
        <div className="anton" style={{ width: 36, height: 36, borderRadius: 8, background: allDone ? 'rgba(125,212,154,0.13)' : 'var(--bg)', border: `1px solid ${allDone ? 'rgba(125,212,154,0.4)' : 'var(--border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: allDone ? 'var(--success)' : 'var(--muted)', flexShrink: 0 }}>
          {allDone ? <I.Check size={18} sw={3} /> : exerciseIdx + 1}
        </div>

        {/* Name + reps */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.2, marginBottom: 3 }}>{exercise.name}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="mono" style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>{exercise.sets} × {exercise.reps}</span>
            {exercise.note && <span style={{ color: 'var(--dim)', fontSize: 11 }}>· {exercise.note}</span>}
            {variant && <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--accent)', background: 'rgba(229,138,90,0.1)', padding: '1px 6px', borderRadius: 6, letterSpacing: '0.04em' }}>{variant}</span>}
            {exercise.optional && <span style={{ fontSize: 9, fontWeight: 700, color: 'var(--muted)', border: '1px solid var(--border)', padding: '1px 5px', borderRadius: 6, letterSpacing: '0.06em' }}>{skipped ? 'SKIPPED' : 'OPTIONAL'}</span>}
          </div>
          {target && !skipped && !readOnly && (
            <div className="mono" style={{ fontSize: 11, color: 'var(--success)', marginTop: 3 }}>target: {target}</div>
          )}
        </div>

        {/* Intent toggle */}
        <div onClick={(e) => e.stopPropagation()} style={{ display: 'flex', gap: 3, flexShrink: 0 }}>
          {(['up', 'stay', 'down'] as Intent[]).map((v) => {
            const cfg = INTENT[v];
            const active = intent === v;
            return (
              <button
                key={v}
                onClick={() => !readOnly && onIntentChange?.(v)}
                style={{
                  width: 24, height: 24, borderRadius: 6, flexShrink: 0,
                  background: active ? cfg.bg : 'transparent',
                  border: `1px solid ${active ? cfg.border : 'var(--border)'}`,
                  color: active ? cfg.color : 'var(--dim)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: readOnly ? 'default' : 'pointer',
                }}
              >
                {cfg.icon}
              </button>
            );
          })}
        </div>

        {/* Set count */}
        <div className="mono" style={{ fontSize: 12, color: 'var(--muted)', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>{skipped ? '—' : `${doneCount}/${exercise.sets}`}</div>

        {/* History */}
        <button onClick={(e) => { e.stopPropagation(); onShowHistory(); }} style={btnG(28)} title="Exercise history">
          <I.History size={14} color="var(--dim)" />
        </button>

        <I.ChevR size={16} color="var(--dim)" style={{ transform: expanded ? 'rotate(90deg)' : 'rotate(0)', transition: 'transform 0.2s', flexShrink: 0 }} />
      </div>

      {expanded && (
        <div style={{ padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {/* Variant selector */}
          {exercise.variants && (
            <div style={{ display: 'flex', gap: 6, marginBottom: 2 }}>
              {exercise.variants.map((v) => (
                <button
                  key={v}
                  onClick={() => !readOnly && onVariantChange?.(v)}
                  style={{
                    flex: 1, height: 32, borderRadius: 8,
                    fontSize: 11, fontWeight: 700, letterSpacing: '0.06em',
                    cursor: readOnly ? 'default' : 'pointer',
                    background: variant === v ? 'rgba(229,138,90,0.15)' : 'transparent',
                    border: `1px solid ${variant === v ? 'rgba(229,138,90,0.4)' : 'var(--border)'}`,
                    color: variant === v ? 'var(--accent)' : 'var(--dim)',
                  }}
                >
                  {v}
                </button>
              ))}
            </div>
          )}

          {exercise.optional && !readOnly && (
            <button
              onClick={() => onPatch?.({ skipped: !skipped })}
              style={{ height: 30, borderRadius: 8, fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', cursor: 'pointer', background: 'transparent', border: '1px solid var(--border)', color: skipped ? 'var(--accent)' : 'var(--dim)' }}
            >
              {skipped ? 'UN-SKIP' : 'SKIP TODAY'}
            </button>
          )}

          {exercise.machineSettings && !skipped && (
            <div>
              <div style={{ color: 'var(--muted)', fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', marginBottom: 4 }}>MACHINE SETTINGS</div>
              <input
                type="text"
                value={settingsText}
                readOnly={readOnly}
                onChange={(e) => setSettingsText(e.target.value)}
                onBlur={saveSettings}
                placeholder="e.g. seat 12, pads 4 / 4"
                style={{ width: '100%', height: 34, background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 8, padding: '0 10px', fontSize: 13, outline: 'none' }}
              />
            </div>
          )}

          {!skipped && exercise.emom && (
            <EmomPanel
              base={exercise.emom}
              current={data?.emom}
              last={lastData?.emom}
              readOnly={readOnly}
              onComplete={(emom) => onPatch?.({ emom, sets: [emom.completedMinutes != null ? { weight: null, reps: emom.completedMinutes, done: true } : {}] })}
            />
          )}

          {!skipped && !exercise.emom && Array.from({ length: exercise.sets }).map((_, i) => (
            <SetRow
              key={i}
              setIdx={i}
              set={sets[i] || {}}
              last={lastSets[i]?.done ? lastSets[i] : syntheticLast}
              exercise={exercise}
              setType={exercise.setTypes?.[i]}
              readOnly={readOnly}
              onComplete={(idx, d) => onSetComplete(exerciseIdx, idx, d)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
