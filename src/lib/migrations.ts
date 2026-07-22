import { store } from './store';
import type { LiftSession, Session } from '../types';

// Exercise renames: old name -> new name. Rewrites persisted history/starting
// weights in place so past data stays associated with the renamed exercise.
const EXERCISE_RENAMES: Record<string, string> = {
  'Rope tricep extension': 'Overhead cable tricep extension',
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
