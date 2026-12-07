import type { DayConfig, RunPhase } from '../types';

export const REST = {
  heavy: 90,
  compound: 90,
  accessory: 90,
  isolation: 90,
  pullup: 90,
} as const;

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export const GYMS = ['Third Space QP', 'Third Space Soho', 'Dropgym', 'Other'] as const;

export const DEFAULT_FTP = 155;

/** Default bike blocks per day; replaced by the last saved ride for that day once one exists. */
export const BIKE_TEMPLATES: Record<string, { label: string; minutes: string; target: string }[]> = {
  Tue: [
    { label: 'Warm-up', minutes: '10', target: '105' },
    { label: 'Threshold 1', minutes: '8', target: '150' },
    { label: 'Easy', minutes: '4', target: '100' },
    { label: 'Threshold 2', minutes: '8', target: '150' },
    { label: 'Easy', minutes: '4', target: '100' },
    { label: 'Threshold 3', minutes: '6', target: '150' },
    { label: 'Cool-down', minutes: '5', target: '90' },
  ],
  Sat: [
    { label: 'Steady', minutes: '45', target: '100' },
  ],
};

export const PROGRAM: Record<string, DayConfig> = {
  Mon: {
    name: 'Chest & Back', subtitle: 'Heavy Bench Day', type: 'lift', icon: 'flame',
    exercises: [
      { name: 'Pull-up max test', sets: 1, reps: 'max', rest: REST.pullup, note: 'First Monday of the month, fresh', bodyweight: true, optional: true },
      { name: 'Smith machine flat bench', sets: 4, reps: 5, rest: 180, note: 'Weight added to bar', loadType: 'added', inc: 2.5 },
      { name: 'Weighted pull-ups', sets: 5, reps: '3-5', rest: 180, note: '5×3 → 5×4 → 5×5, then +2.5kg', loadType: 'addedBW', inc: 2.5, bodyweight: true },
      { name: 'Pull-up top holds', sets: 3, reps: '10-15s', rest: 120, bodyweight: true, holdSeconds: true },
      { name: 'Incline DB press', sets: 3, reps: 8, rest: REST.compound, note: '30° bench', loadType: 'perDB', inc: 1 },
      { name: 'Barbell bent-over row', sets: 3, reps: '6-8', rest: REST.compound, loadType: 'total', inc: 2.5 },
      { name: 'Cable row, close grip', sets: 3, reps: 8, rest: REST.accessory, loadType: 'stack', inc: 2.5 },
      { name: 'Tricep pushdown machine', sets: 3, reps: 10, rest: REST.isolation, loadType: 'stack', inc: 2.5 },
      { name: 'Seated calf raises', sets: 3, reps: 15, rest: REST.isolation, machineSettings: true, inc: 2.5 },
    ],
  },
  Tue: { name: 'Bike · Threshold', subtitle: 'Fixed-power blocks', type: 'run', icon: 'wind', runType: 'bike' },
  Wed: {
    name: 'Shoulders & Arms', subtitle: 'Heavy OHP', type: 'lift', icon: 'flame',
    exercises: [
      { name: 'OHP', sets: 4, reps: '6-8', rest: REST.heavy, note: 'Heavy', variants: ['Barbell', 'DB'], inc: 1 },
      { name: 'Lateral raises', sets: 4, reps: '12-15', rest: REST.isolation, loadType: 'perDB', inc: 1 },
      { name: 'Rear delt fly machine', sets: 3, reps: 12, rest: REST.isolation, note: 'Pause at the back', loadType: 'stack', machineSettings: true, inc: 2.5 },
      { name: 'Face pulls', sets: 3, reps: '10-12', rest: REST.isolation, loadType: 'stack', inc: 2.5 },
      { name: 'Chin-ups', sets: 4, reps: '6-8', rest: REST.pullup, loadType: 'addedBW', bodyweight: true, inc: 2.5 },
      { name: 'Machine dip (loaded)', sets: 3, reps: 8, rest: REST.compound, assistable: true, loadType: 'addedBW', inc: 2.5 },
      { name: 'Incline DB curl', sets: 3, reps: 10, rest: REST.accessory, loadType: 'perDB', inc: 1 },
      { name: 'Overhead cable tricep extension', sets: 3, reps: 12, rest: REST.isolation, loadType: 'stack', inc: 2.5 },
    ],
  },
  Thu: {
    name: 'Legs', subtitle: 'Lower Body', type: 'lift', icon: 'flame',
    exercises: [
      { name: 'Hip thrust', sets: 4, reps: 8, rest: REST.compound, note: 'Barbell · heavy', loadType: 'total', inc: 2.5 },
      { name: 'Seated hamstring curls', sets: 4, reps: 10, rest: REST.accessory, loadType: 'stack', machineSettings: true, inc: 2.5 },
      { name: 'Single-leg press', sets: 3, reps: 10, rest: REST.compound, note: 'Top half only — never past 90°', loadType: 'perLeg', machineSettings: true, inc: 5 },
      { name: 'Leg extensions', sets: 3, reps: 12, rest: REST.accessory, note: 'Top half, 3-sec lowering', loadType: 'stack', machineSettings: true, inc: 5 },
      { name: 'Hip abduction', sets: 3, reps: 15, rest: REST.isolation, loadType: 'stack', machineSettings: true, inc: 5 },
      { name: 'Calf raise (two-leg)', sets: 3, reps: '10-12', rest: REST.isolation, note: 'Weight added to machine · pause at the stretch', loadType: 'added', inc: 5 },
      { name: 'Hanging leg raises', sets: 3, reps: 12, rest: REST.pullup, note: 'Ab straps / lifting straps', bodyweight: true },
      { name: 'Cable crunch', sets: 3, reps: '10-15', rest: REST.isolation, note: 'Lifting straps on the rope', loadType: 'stack', inc: 2.5 },
      { name: '45-degree back extensions', sets: 3, reps: 12, rest: REST.isolation, note: 'Plate held', loadType: 'added', inc: 2 },
    ],
  },
  Fri: {
    name: 'Full Upper', subtitle: 'Volume Bench', type: 'lift', icon: 'flame',
    exercises: [
      { name: 'Pull-up EMOM', sets: 1, reps: 'EMOM', rest: REST.pullup, note: '3/min × 12 → 4/min → 15 min → 5/min', bodyweight: true, emom: { minutes: 12, repsPerMin: 3 } },
      { name: 'Smith machine flat bench', sets: 3, reps: 8, rest: REST.compound, note: '~80% of Mon', variants: ['Smith', 'Free barbell'], loadType: 'added', inc: 2.5 },
      { name: 'Machine pec fly', sets: 3, reps: '10-12', rest: REST.isolation, loadType: 'stack', machineSettings: true, inc: 2.5 },
      { name: 'Chest-supported row', sets: 3, reps: '8-10', rest: REST.accessory, note: 'Plate-loaded', loadType: 'total', inc: 5 },
      { name: 'Incline push-ups', sets: 3, reps: 10, rest: REST.accessory, bodyweight: true, optional: true },
      { name: 'Hammer curls', sets: 3, reps: '8-10', rest: REST.accessory, loadType: 'perDB', inc: 2.5 },
      { name: 'Cable lateral raises', sets: 4, reps: 12, rest: REST.isolation, loadType: 'stack', inc: 2.3 },
      { name: 'Dead hangs', sets: 2, reps: 'max hold', rest: REST.pullup, bodyweight: true, holdSeconds: true },
    ],
  },
  Sat: { name: 'Bike · Steady', subtitle: 'Zone 2, 45-60 min', type: 'run', icon: 'wind', runType: 'bike' },
  Sun: { name: 'Rest', subtitle: 'Recovery', type: 'rest', icon: 'moon' },
};

export const ZONE2_TARGET = '30-40 min at 8-9 km/h, RPE 3-4, conversational pace';

export const RUN_PHASES: RunPhase[] = [
  { weeks: '1-2',   intervals: '5-6 × 500m @ 12.5 km/h, 90s rest', tempo: '18 min @ 12 km/h' },
  { weeks: '3-4',   intervals: '5 × 600m @ 13 km/h, 90s rest',      tempo: '20 min @ 12.4 km/h' },
  { weeks: '5',     intervals: '4 × 600m @ 13 km/h (deload)',        tempo: '18 min @ 12.4 km/h' },
  { weeks: '6-8',   intervals: '5 × 800m @ 13.3 km/h, 90s rest',    tempo: '22 min @ 12.85 km/h' },
  { weeks: '9-10',  intervals: '5 × 800m @ 13.6 km/h',              tempo: '24 min @ 13 km/h' },
  { weeks: '11-14', intervals: '5-6 × 800m @ 13.85-14.3 km/h',      tempo: '25 min @ 13.2 km/h' },
];
