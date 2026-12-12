import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { ActiveWorkoutSession, Routine, WorkoutLog } from './types';
import { advanceWorkoutClock, workoutLogFromSession } from './workoutSession';
import type { BackupImportSummary, LocalBackupData } from './backup';

export interface CalisTrackDB extends DBSchema {
  routines: { key: string; value: Routine; indexes: { 'by-updated': string } };
  workouts: { key: string; value: WorkoutLog; indexes: { 'by-completed': string } };
  settings: { key: string; value: { key: string; value: unknown } };
  activeWorkouts: { key: 'current'; value: ActiveWorkoutSession };
}

export const CALISTRACK_DB_NAME = 'calistrack-local';
export const CALISTRACK_DB_VERSION = 2;

export function upgradeCalisTrackDB(db: IDBPDatabase<CalisTrackDB>, oldVersion: number): void {
  if (oldVersion < 1) {
    const routines = db.createObjectStore('routines', { keyPath: 'id' });
    routines.createIndex('by-updated', 'updatedAt');
    const workouts = db.createObjectStore('workouts', { keyPath: 'id' });
    workouts.createIndex('by-completed', 'completedAt');
    db.createObjectStore('settings', { keyPath: 'key' });
  }
  if (oldVersion < 2 && !db.objectStoreNames.contains('activeWorkouts')) {
    db.createObjectStore('activeWorkouts', { keyPath: 'key' });
  }
}

export const dbPromise = openDB<CalisTrackDB>(CALISTRACK_DB_NAME, CALISTRACK_DB_VERSION, {
  upgrade(db, oldVersion) { upgradeCalisTrackDB(db, oldVersion); }
});

export async function saveRoutine(routine: Routine): Promise<void> {
  const db = await dbPromise;
  await db.put('routines', routine);
}

export async function getRoutines(): Promise<Routine[]> {
  const db = await dbPromise;
  return db.getAllFromIndex('routines', 'by-updated');
}

export async function deleteRoutine(id: string): Promise<void> {
  const db = await dbPromise;
  await db.delete('routines', id);
}

export async function saveWorkout(log: WorkoutLog): Promise<void> {
  const db = await dbPromise;
  await db.put('workouts', log);
}

export async function saveActiveWorkout(session: ActiveWorkoutSession): Promise<void> {
  const db = await dbPromise;
  const tx = db.transaction(['activeWorkouts', 'workouts'], 'readwrite');
  const activeStore = tx.objectStore('activeWorkouts');
  const current = await activeStore.get('current');
  const completed = await tx.objectStore('workouts').get(session.sessionId);
  if (completed) {
    await tx.done;
    throw new Error('Esta sesión ya fue finalizada.');
  }
  if (!current || current.sessionId !== session.sessionId) {
    await tx.done;
    throw new Error('Esta sesión ya no es la sesión activa de este dispositivo.');
  }
  if (session.revision <= current.revision) {
    await tx.done;
    throw new Error('Hay una actualización más reciente de esta sesión guardada.');
  }
  await activeStore.put(session);
  await tx.done;
}

export async function startActiveWorkout(session: ActiveWorkoutSession): Promise<void> {
  const db = await dbPromise;
  const tx = db.transaction(['activeWorkouts', 'workouts'], 'readwrite');
  const activeStore = tx.objectStore('activeWorkouts');
  const [current, completed] = await Promise.all([
    activeStore.get('current'),
    tx.objectStore('workouts').get(session.sessionId)
  ]);
  if (current) {
    await tx.done;
    throw new Error('Ya hay una sesión activa en este dispositivo.');
  }
  if (completed) {
    await tx.done;
    throw new Error('El identificador de sesión ya existe en el historial.');
  }
  await activeStore.add(session);
  await tx.done;
}

export async function getActiveWorkout(): Promise<ActiveWorkoutSession | undefined> {
  const db = await dbPromise;
  return db.get('activeWorkouts', 'current');
}

export async function recoverActiveWorkout(now = Date.now()): Promise<ActiveWorkoutSession | undefined> {
  const db = await dbPromise;
  const tx = db.transaction('activeWorkouts', 'readwrite');
  const store = tx.objectStore('activeWorkouts');
  const session = await store.get('current');
  if (!session) { await tx.done; return undefined; }
  const recovered = advanceWorkoutClock(session, now);
  if (recovered !== session) await store.put(recovered);
  await tx.done;
  return recovered;
}

export async function cancelActiveWorkout(sessionId: string): Promise<boolean> {
  const db = await dbPromise;
  const tx = db.transaction('activeWorkouts', 'readwrite');
  const store = tx.objectStore('activeWorkouts');
  const active = await store.get('current');
  if (!active || active.sessionId !== sessionId) { await tx.done; return false; }
  await store.delete('current');
  await tx.done;
  return true;
}

export async function completeActiveWorkout(session: ActiveWorkoutSession, now = Date.now()): Promise<WorkoutLog> {
  const db = await dbPromise;
  const tx = db.transaction(['activeWorkouts', 'workouts'], 'readwrite');
  const activeStore = tx.objectStore('activeWorkouts');
  const workoutStore = tx.objectStore('workouts');
  const [active, existingLog] = await Promise.all([
    activeStore.get('current'),
    workoutStore.get(session.sessionId)
  ]);

  if (existingLog) {
    if (active?.sessionId === session.sessionId) await activeStore.delete('current');
    await tx.done;
    return existingLog;
  }
  if (!active || active.sessionId !== session.sessionId) {
    await tx.done;
    throw new Error('La sesión activa ya no está disponible para finalizar.');
  }
  if (session.revision < active.revision) {
    await tx.done;
    throw new Error('Hay avances más recientes guardados. Reabre la sesión antes de finalizar.');
  }

  const finalState = advanceWorkoutClock(session, now);
  const log = workoutLogFromSession(finalState, now);
  await workoutStore.add(log);
  await activeStore.delete('current');
  await tx.done;
  return log;
}

export async function getWorkouts(): Promise<WorkoutLog[]> {
  const db = await dbPromise;
  return db.getAllFromIndex('workouts', 'by-completed');
}

export async function getLocalBackupData(): Promise<LocalBackupData> {
  const db = await dbPromise;
  const tx = db.transaction(['routines', 'workouts', 'settings', 'activeWorkouts'], 'readonly');
  const [routines, workouts, settings, activeWorkout] = await Promise.all([
    tx.objectStore('routines').getAll(), tx.objectStore('workouts').getAll(), tx.objectStore('settings').getAll(), tx.objectStore('activeWorkouts').get('current')
  ]);
  await tx.done;
  return { routines, workouts, settings, activeWorkout: activeWorkout ?? null };
}

export async function previewBackupImport(data: LocalBackupData): Promise<BackupImportSummary> {
  const db = await dbPromise;
  const tx = db.transaction(['routines', 'workouts', 'settings', 'activeWorkouts'], 'readonly');
  const [routines, workouts, settings, activeWorkout] = await Promise.all([
    tx.objectStore('routines').getAllKeys(), tx.objectStore('workouts').getAllKeys(), tx.objectStore('settings').getAllKeys(), tx.objectStore('activeWorkouts').get('current')
  ]);
  await tx.done;
  const routineIds = new Set(routines);
  const workoutIds = new Set(workouts);
  const settingIds = new Set(settings);
  const routinesAdded = data.routines.filter(item => !routineIds.has(item.id)).length;
  const workoutsAdded = data.workouts.filter(item => !workoutIds.has(item.id)).length;
  const settingsAdded = data.settings.filter(item => !settingIds.has(item.key)).length;
  const activeWorkoutAdded = Boolean(data.activeWorkout && !activeWorkout && !workoutIds.has(data.activeWorkout.sessionId));
  return {
    routinesAdded, routinesSkipped: data.routines.length - routinesAdded,
    workoutsAdded, workoutsSkipped: data.workouts.length - workoutsAdded,
    settingsAdded, settingsSkipped: data.settings.length - settingsAdded,
    activeWorkoutAdded, activeWorkoutSkipped: Boolean(data.activeWorkout && !activeWorkout && !activeWorkoutAdded) || Boolean(data.activeWorkout && activeWorkout)
  };
}

/** Adds only records whose keys do not exist. Existing local values are never overwritten or deleted. */
export async function importBackupWithoutOverwrite(data: LocalBackupData): Promise<BackupImportSummary> {
  const db = await dbPromise;
  const tx = db.transaction(['routines', 'workouts', 'settings', 'activeWorkouts'], 'readwrite');
  const routinesStore = tx.objectStore('routines');
  const workoutsStore = tx.objectStore('workouts');
  const settingsStore = tx.objectStore('settings');
  const activeStore = tx.objectStore('activeWorkouts');
  const [routineKeys, workoutKeys, settingKeys, activeWorkout] = await Promise.all([
    routinesStore.getAllKeys(), workoutsStore.getAllKeys(), settingsStore.getAllKeys(), activeStore.get('current')
  ]);
  const routineIds = new Set(routineKeys);
  const workoutIds = new Set(workoutKeys);
  const settingIds = new Set(settingKeys);
  const newRoutines = data.routines.filter(item => !routineIds.has(item.id));
  const newWorkouts = data.workouts.filter(item => !workoutIds.has(item.id));
  const newSettings = data.settings.filter(item => !settingIds.has(item.key));
  const newActiveWorkout = data.activeWorkout && !activeWorkout && !workoutIds.has(data.activeWorkout.sessionId) ? data.activeWorkout : null;
  for (const item of newRoutines) await routinesStore.add(item);
  for (const item of newWorkouts) await workoutsStore.add(item);
  for (const item of newSettings) await settingsStore.add(item);
  if (newActiveWorkout) await activeStore.add(newActiveWorkout);
  await tx.done;
  const routinesAdded = newRoutines.length;
  const workoutsAdded = newWorkouts.length;
  const settingsAdded = newSettings.length;
  const activeWorkoutAdded = Boolean(newActiveWorkout);
  return {
    routinesAdded, routinesSkipped: data.routines.length - routinesAdded,
    workoutsAdded, workoutsSkipped: data.workouts.length - workoutsAdded,
    settingsAdded, settingsSkipped: data.settings.length - settingsAdded,
    activeWorkoutAdded,
    activeWorkoutSkipped: Boolean(data.activeWorkout && !activeWorkoutAdded)
  };
}
