import type { Exercise, LoadType, SetData, EmomData } from '../types';

export const LB_TO_KG = 0.45359237;
export const lbToKg = (lb: number): number => Math.round(lb * LB_TO_KG * 10) / 10;
export const kgToLb = (kg: number): number => Math.round((kg / LB_TO_KG) * 2) / 2;

export const LOAD_LABEL: Record<LoadType, string> = {
  added: 'ADDED',
  total: 'TOTAL',
  perDB: 'PER DB',
  perLeg: 'PER LEG',
  addedBW: '+BW',
  stack: 'STACK',
};

const DEFAULT_INC: Record<LoadType, number> = {
  added: 2.5, total: 2.5, perDB: 1, perLeg: 5, addedBW: 2.5, stack: 2.5,
};

/** Parse "8", "6-8", "10-15s", "12-15" -> {lo, hi}. Null when there is no number. */
export function repRange(reps: number | string): { lo: number; hi: number } | null {
  if (typeof reps === 'number') return { lo: reps, hi: reps };
  const nums = (reps.match(/\d+/g) ?? []).map(Number);
  if (!nums.length) return null;
  return { lo: Math.min(...nums), hi: Math.max(...nums) };
}

const fmt = (n: number): string => (Math.round(n * 10) / 10).toString();

/**
 * Double progression: hit the top of the rep range on every set -> add weight and
 * drop to the bottom of the range; otherwise keep the weight and beat last time's reps.
 */
export function suggestTarget(ex: Exercise, lastSets: SetData[]): string | null {
  if (ex.emom) return null;
  const done = lastSets.filter((s) => s.done && s.reps != null);
  if (!done.length) return null;

  if (ex.holdSeconds) {
    const best = Math.max(...done.map((s) => s.reps as number));
    return `beat ${best}s`;
  }

  const range = repRange(ex.reps);
  const reps = done.map((s) => s.reps as number);

  if (ex.reps === 'max' || !range) {
    return `beat ${Math.max(...reps)}`;
  }

  const weights = done.map((s) => s.weight).filter((w): w is number => w != null && w > 0);
  const allHit = done.length >= ex.sets && reps.every((r) => r >= range.hi);

  if (!weights.length) {
    // Bodyweight / unloaded
    if (allHit && ex.loadType === 'addedBW') return `+${fmt(ex.inc ?? 2.5)}kg × ${range.lo}`;
    return allHit ? `${ex.sets}×${range.hi + 1}` : `beat ${reps.join(', ')}`;
  }

  const w = Math.max(...weights);
  const inc = ex.inc ?? (ex.loadType ? DEFAULT_INC[ex.loadType] : 2.5);
  if (allHit) return `${fmt(w + inc)}kg × ${range.lo}`;
  return `${fmt(w)}kg · beat ${reps.join(', ')}`;
}

/** EMOM ladder: 3/min × 12 -> 4/min × 12 -> 4/min × 15 -> 5/min × 15. */
export function nextEmom(last: EmomData | undefined, base: { minutes: number; repsPerMin: number }): { minutes: number; repsPerMin: number } {
  if (!last) return base;
  const cleared = (last.completedMinutes ?? 0) >= last.minutes;
  if (!cleared) return { minutes: last.minutes, repsPerMin: last.repsPerMin };
  if (last.repsPerMin < 4) return { minutes: last.minutes, repsPerMin: last.repsPerMin + 1 };
  if (last.minutes < 15) return { minutes: 15, repsPerMin: last.repsPerMin };
  return { minutes: last.minutes, repsPerMin: last.repsPerMin + 1 };
}

/** Epley estimated 1RM. */
export const e1rm = (w: number, r: number): number => (r <= 1 ? w : w * (1 + r / 30));
