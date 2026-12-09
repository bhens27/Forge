export interface SetData {
  weight?: number | null;
  reps?: number | null;
  done?: boolean;
  /** Raw pound figure when the set was entered in lb (weight is always stored in kg). */
  lb?: number | null;
  note?: string;
}

export interface EmomData {
  minutes: number;
  repsPerMin: number;
  completedMinutes?: number | null;
}

export interface ExerciseSessionData {
  name: string;
  sets: SetData[];
  intent?: 'up' | 'stay' | 'down';
  variant?: string;
  skipped?: boolean;
  settings?: string;
  emom?: EmomData;
}

/**
 * How the logged weight should be read.
 * added   – plates added to a bar/machine (Smith bench, Watson calf)
 * total   – total bar / plate-loaded weight (free bench, hip thrust, plate-loaded row)
 * perDB   – per dumbbell
 * perLeg  – single-leg machine, per leg
 * addedBW – added to bodyweight (weighted pull-ups, dips)
 * stack   – cable / pin-stack machine (kg or lb switch)
 */
export type LoadType = 'added' | 'total' | 'perDB' | 'perLeg' | 'addedBW' | 'stack';

export interface Exercise {
  name: string;
  sets: number;
  reps: number | string;
  rest: number;
  note?: string;
  bodyweight?: boolean;
  setTypes?: string[];
  assistable?: boolean;
  variants?: string[];
  holdSeconds?: boolean;
  loadType?: LoadType;
  /** Weight step when the rep target is hit (kg). */
  inc?: number;
  optional?: boolean;
  /** Show a remembered machine-settings field. */
  machineSettings?: boolean;
  emom?: { minutes: number; repsPerMin: number };
}

export type IconName = 'flame' | 'wind' | 'moon';

export type RunType = 'intervals' | 'tempo' | 'zone2' | 'bike';

export interface DayConfig {
  name: string;
  subtitle: string;
  type: 'lift' | 'run' | 'rest';
  icon: IconName;
  exercises?: Exercise[];
  runType?: RunType;
  /** Bike session kind; picks the template and the previous ride to copy. */
  bike?: 'threshold' | 'steady';
}

export interface RunPhase {
  weeks: string;
  intervals: string;
  tempo: string;
}

/** 'Dilly' is kept for historical sessions only; it is no longer offered in the picker. */
export type Gym = 'Third Space QP' | 'Third Space Soho' | 'Dropgym' | 'Other' | 'Dilly';

export interface LiftSession {
  date: string;
  day: string;
  name: string;
  subtitle: string;
  type: 'lift';
  gym?: Gym;
  completed?: boolean;
  completedAt?: number;
  /** Set when the session was run from a reduced week ('3day' | '2day'). */
  mode?: string;
  exercises: Exercise[];
  sessionData: ExerciseSessionData[];
}

export interface BikeBlock {
  label?: string;
  minutes?: string;
  target?: string;
  avgW?: string;
  avgHr?: string;
  peakHr?: string;
  cadence?: string;
  pes?: string;
}

export interface RunSession {
  date: string;
  day: string;
  name: string;
  subtitle: string;
  type: 'run';
  gym?: Gym;
  runType: RunType;
  phase?: number;
  warmupSpeed?: string;
  warmupDuration?: string;
  cooldownSpeed?: string;
  cooldownDuration?: string;
  distPerRep?: string;
  reps?: string;
  speed?: string;
  duration?: string;
  distance?: string;
  restBetweenReps?: string;
  rpe?: number;
  notes?: string;
  saved?: boolean;
  bikeBlocks?: BikeBlock[];
  ftp?: number;
}

export interface RestSession {
  date: string;
  day: string;
  name: string;
  subtitle: string;
  type: 'rest';
}

export type Session = LiftSession | RunSession | RestSession;

export interface WeighIn {
  date: string;
  kg: number;
  bf?: number | null;
}

export type ViewName =
  | 'home'
  | 'workout'
  | 'run'
  | 'body'
  | 'history'
  | 'settings'
  | 'starting-weights';
