import { store } from './store';
import type { Exercise, ExerciseSessionData, LiftSession, RunSession, Session, SetData, WeighIn, Gym } from '../types';
import { PROGRAM } from '../data/program';
import { LB_TO_KG } from './progression';

// Exercise renames: old name -> new name. Rewrites persisted history/starting
// weights in place so past data stays associated with the renamed exercise.
const EXERCISE_RENAMES: Record<string, string> = {
  'Rope tricep extension': 'Overhead cable tricep extension',
  'Machine hip thrust': 'Hip thrust',
};

export function runRenameMigrations(): void {
  const renames = Object.entries(EXERCISE_RENAMES);
  if (!renames.length) return;

  for (const key of store.listKeys('session:')) {
    const session = store.get<Session>(key);
    if (!session || session.type !== 'lift') continue;
    const lift = session as LiftSession;
    let changed = false;
    const sessionData = lift.sessionData.map((e) => {
      const rename = renames.find(([oldName]) => oldName === e.name);
      if (!rename) return e;
      changed = true;
      return { ...e, name: rename[1] };
    });
    const exercises = lift.exercises.map((ex) => {
      const rename = renames.find(([oldName]) => oldName === ex.name);
      if (!rename) return ex;
      changed = true;
      return { ...ex, name: rename[1] };
    });
    if (changed) store.set(key, { ...lift, sessionData, exercises });
  }

  const startingWeights = store.get<Record<string, number>>('startingWeights');
  if (startingWeights) {
    let changed = false;
    const next = { ...startingWeights };
    for (const [oldName, newName] of renames) {
      if (oldName in next) {
        next[newName] = next[oldName];
        delete next[oldName];
        changed = true;
      }
    }
    if (changed) store.set('startingWeights', next);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// One-off data migrations. Each runs once per device, guarded by a flag key.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * From 30 Oct 2026 the cable/pin-stack machines at the second gym ("Other") were
 * logged using the POUND column of the stack. Convert those entries to kg and keep
 * the original pound figure on the set. Entries from 20 Nov onwards were already kg.
 */
const LB_EXERCISES = new Set([
  'Machine pec fly',
  'Cable row, close grip',
  'Tricep pushdown machine',
  'Rear delt fly machine',
  'Face pulls',
  'Overhead cable tricep extension',
]);

function runLbFix(): void {
  const FLAG = 'migration:lbfix-v1';
  if (store.get<boolean>(FLAG)) return;
  for (const key of store.listKeys('session:')) {
    const session = store.get<Session>(key);
    if (!session || session.type !== 'lift') continue;
    const lift = session as LiftSession;
    if (lift.gym !== 'Other' || lift.day === 'Mon' || lift.date < '2026-10-30' || lift.date > '2026-11-19') continue;
    let changed = false;
    const sessionData = lift.sessionData.map((e) => {
      if (!LB_EXERCISES.has(e.name)) return e;
      return {
        ...e,
        sets: e.sets.map((st) => {
          if (st.weight == null || st.weight <= 0 || st.lb != null) return st;
          changed = true;
          return { ...st, lb: st.weight, weight: Math.round(st.weight * LB_TO_KG * 10) / 10 };
        }),
      };
    });
    if (changed) store.set(key, { ...lift, sessionData });
  }
  store.set(FLAG, true);
}

// ── Backfill of sessions logged in chat but never entered in Forge ──────────

type Entry = [name: string, sets: [weight: number | null, reps: number | null, extra?: Partial<SetData>][], extra?: Partial<ExerciseSessionData>];

function lift(date: string, day: string, gym: Gym | undefined, entries: Entry[]): LiftSession {
  const cfg = PROGRAM[day];
  const exercises: Exercise[] = entries.map(([name, sets]) => {
    const def = cfg.exercises?.find((x) => x.name === name);
    return def ? { ...def, sets: Math.max(def.sets, sets.length) } : { name, sets: sets.length, reps: '', rest: 90 };
  });
  const sessionData: ExerciseSessionData[] = entries.map(([name, sets, extra]) => ({
    name,
    sets: sets.map(([weight, reps, x]) => ({ weight, reps, done: true, ...x })),
    ...extra,
  }));
  return {
    date, day, name: cfg.name, subtitle: cfg.subtitle, type: 'lift', gym,
    completed: true, completedAt: Date.parse(`${date}T20:00:00`), exercises, sessionData,
  };
}

const lb = (pounds: number): [number, Partial<SetData>] => [Math.round(pounds * LB_TO_KG * 10) / 10, { lb: pounds }];

function backfillSessions(): Session[] {
  const [crunch, crunchX] = lb(75);
  const [fly, flyX] = lb(65);
  return [
    lift('2026-11-05', 'Thu', undefined, [
      ['Hip thrust', [[85, 8], [85, 8], [85, 8], [85, 8]]],
      ['Seated hamstring curls', [[55, 10], [55, 10], [55, 10], [55, 8]]],
      ['Single-leg press', [[69, 10], [69, 10], [77, 10]]],
      ['Leg extensions', [[55, 12], [55, 12], [55, 12]], { settings: '12 (hinge), 4, 4' }],
      ['Hip abduction', [[70, 15], [70, 15], [70, 15]]],
      ['45-degree back extensions', [[16, 12], [16, 12], [16, 12]]],
    ]),
    lift('2026-11-12', 'Thu', undefined, [
      ['Calf raise (two-leg)', [[15, 10], [15, 10], [15, 10]]],
      ['Hip thrust', [[90, 8], [90, 8], [90, 8], [90, 8]]],
      ['Single-leg press', [[77, 10], [77, 10], [85, 10]], { settings: 'Setting 10' }],
      ['Seated hamstring curls', [[55, 10], [55, 10], [55, 10], [55, 10, { note: 'hard' }]], { settings: 'Setting 5' }],
      ['Hip abduction', [[75, 15], [75, 15], [75, 15]]],
      ['Leg extensions', [[60, 12], [60, 12], [60, 12]]],
      ['Hanging leg raises', [[null, 12], [null, 12], [null, 12]]],
    ]),
    lift('2026-11-16', 'Mon', undefined, [
      ['Weighted pull-ups', [[5, 3], [5, 3], [5, 3], [5, 3], [5, 3, { note: '~2 min rest' }]]],
    ]),
    lift('2026-11-19', 'Thu', undefined, [
      ['Hip thrust', [[100, 8], [100, 8], [100, 8]]],
      ['Seated hamstring curls', [[60, 10], [60, 10], [60, 10], [60, 8]]],
      ['Single-leg press', [[85, 10], [85, 10], [85, 10]]],
      ['Leg extensions', [[65, 12], [65, 12], [65, 12]], { settings: '12 (hinge), 4, 4' }],
      ['Hip abduction', [[80, 15], [80, 15], [80, 15]]],
      ['Calf raise (two-leg)', [[20, 12], [20, 12], [20, 12]]],
      ['Hanging leg raises', [[null, 12, { note: 'hurt hands' }], [null, 12], [null, 12]]],
      ['Cable crunch', [[crunch, 10, crunchX], [crunch, 10, crunchX], [crunch, 10, crunchX]]],
      ['45-degree back extensions', [[18, 12], [18, 12], [18, 12]]],
    ]),
    lift('2026-11-20', 'Fri', 'Other', [
      ['Pull-up EMOM', [[null, 12]], { emom: { minutes: 12, repsPerMin: 3, completedMinutes: 12 } }],
      ['Smith machine flat bench', [[70, 8, { note: 'free bench, total bar weight' }], [70, 8], [70, 6]], { variant: 'Free barbell' }],
      ['Machine pec fly', [[fly, 10, flyX], [fly, 10, flyX], [fly, 7, flyX]]],
      ['Chest-supported row', [[60, 10], [60, 10], [50, 10]]],
      ['Hammer curls', [[15, 10], [15, 10], [15, 10]]],
      ['Cable lateral raises', [[9.1, 12], [6.8, 12], [6.8, 12], [6.8, 12]]],
    ]),
    {
      date: '2026-11-10', day: 'Tue', name: 'Bike · Threshold', subtitle: 'FTP ladder', type: 'run', runType: 'bike', saved: true, ftp: 155,
      notes: 'Ascending ladder, 3-min recoveries. Estimated FTP ~155W.',
      bikeBlocks: [
        { label: 'Block 1', minutes: '6', target: '135', avgW: '136', avgHr: '150', cadence: '81' },
        { label: 'Block 2', minutes: '6', target: '145', avgW: '148', avgHr: '163', cadence: '79' },
        { label: 'Block 3', minutes: '6', target: '155', avgW: '160', avgHr: '170', cadence: '76' },
        { label: 'Block 4', minutes: '6', target: '165', avgW: '171', avgHr: '179', cadence: '78' },
      ],
    } as RunSession,
    {
      date: '2026-11-17', day: 'Tue', name: 'Bike · Threshold', subtitle: 'Fixed-power blocks', type: 'run', runType: 'bike', saved: true, ftp: 155,
      bikeBlocks: [
        { label: 'Threshold 1', minutes: '8', target: '145', avgW: '145', avgHr: '160', peakHr: '169', cadence: '82', pes: '60' },
        { label: 'Threshold 2', minutes: '8', target: '150', avgW: '150', avgHr: '163', peakHr: '170', cadence: '83', pes: '55' },
        { label: 'Threshold 3', minutes: '6', target: '150', avgW: '150', avgHr: '166', peakHr: '176', cadence: '88', pes: '48' },
      ],
    } as RunSession,
  ];
}

// Scale weights from the tracker, body fat from InBody (same dates only).
const BACKFILL_WEIGH_INS: WeighIn[] = [
  { date: '2026-10-21', kg: 92.0, bf: 20.0 },
  { date: '2026-10-26', kg: 93.0 },
  { date: '2026-10-27', kg: 92.1 },
  { date: '2026-10-28', kg: 92.1 },
  { date: '2026-10-29', kg: 90.7 },
  { date: '2026-10-30', kg: 90.7 },
  { date: '2026-11-02', kg: 90.3, bf: 20.9 },
  { date: '2026-11-03', kg: 90.6, bf: 20.2 },
  { date: '2026-11-04', kg: 90.6 },
  { date: '2026-11-06', kg: 90.7 },
  { date: '2026-11-09', kg: 89.4, bf: 19.9 },
  { date: '2026-11-12', kg: 89.8, bf: 19.1 },
  { date: '2026-11-13', kg: 89.8 },
  { date: '2026-11-16', kg: 89.9, bf: 19.1 },
];

function runBackfill(): void {
  const FLAG = 'migration:backfill-v1';
  if (store.get<boolean>(FLAG)) return;
  for (const s of backfillSessions()) {
    // Anything already logged in the app for that date and session wins.
    const exists = store.get(`session:${s.date}:${s.day}`) || store.listKeys(`session:${s.date}:${s.day}:`).length > 0;
    if (!exists) store.set(`session:${s.date}:${s.day}:backfill`, s);
  }
  const current = store.get<WeighIn[]>('weighIns', []) ?? [];
  const byDate = new Map(current.map((w) => [w.date, w]));
  for (const w of BACKFILL_WEIGH_INS) {
    const have = byDate.get(w.date);
    if (!have) byDate.set(w.date, w);
    else if (have.bf == null && w.bf != null) byDate.set(w.date, { ...have, bf: w.bf });
  }
  store.set('weighIns', [...byDate.values()]);
  store.set(FLAG, true);
}

/**
 * Correction to lbfix-v1: the Monday sessions logged as "Other" were at a gym whose
 * stacks are in kg (cable row and pushdown match the kg numbers logged at Dilly and
 * entered again on 7 Dec). Restore those entries to the figures originally logged.
 * Wednesday and Friday entries at "Other" stay converted — they were the pound-stack gym.
 */
function runLbFixMondayRevert(): void {
  const FLAG = 'migration:lbfix-v2-monday';
  if (store.get<boolean>(FLAG)) return;
  for (const key of store.listKeys('session:')) {
    const session = store.get<Session>(key);
    if (!session || session.type !== 'lift') continue;
    const lift = session as LiftSession;
    if (lift.gym !== 'Other' || lift.day !== 'Mon' || lift.date < '2026-10-30' || lift.date > '2026-11-19') continue;
    let changed = false;
    const sessionData = lift.sessionData.map((e) => {
      if (!LB_EXERCISES.has(e.name)) return e;
      return {
        ...e,
        sets: e.sets.map((st) => {
          if (st.lb == null) return st;
          changed = true;
          const { lb: original, ...rest } = st;
          return { ...rest, weight: original };
        }),
      };
    });
    if (changed) store.set(key, { ...lift, sessionData });
  }
  store.set(FLAG, true);
}

export function runDataMigrations(): void {
  runLbFix();
  runLbFixMondayRevert();
  runBackfill();
}
