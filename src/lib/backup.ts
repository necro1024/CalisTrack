import type { ActiveWorkoutSession, Routine, WorkoutLog } from './types';

export interface BackupSetting { key: string; value: unknown }
export interface LocalBackupData {
  routines: Routine[];
  workouts: WorkoutLog[];
  settings: BackupSetting[];
  activeWorkout: ActiveWorkoutSession | null;
}
export interface CalisTrackBackup {
  format: 'calistrack-backup';
  version: 1;
  exportedAt: string;
  data: LocalBackupData;
}
export interface BackupImportSummary {
  routinesAdded: number;
  routinesSkipped: number;
  workoutsAdded: number;
  workoutsSkipped: number;
  settingsAdded: number;
  settingsSkipped: number;
  activeWorkoutAdded: boolean;
  activeWorkoutSkipped: boolean;
}

const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === 'string';
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const dateText = (value: unknown): value is string => text(value) && Number.isFinite(Date.parse(value));
const modality = (value: unknown): value is 'reps' | 'time' => value === 'reps' || value === 'time';

function validRoutine(value: unknown): value is Routine {
  if (!record(value) || !text(value.id) || !text(value.name) || !text(value.description) || !dateText(value.createdAt) || !dateText(value.updatedAt) || !Array.isArray(value.exercises)) return false;
  return value.exercises.every(item => record(item) && text(item.exerciseId) && modality(item.modality) && finite(item.sets) && item.sets > 0 && item.sets <= 20 && finite(item.restSeconds) && item.restSeconds >= 0 && item.restSeconds <= 900 && (item.order === undefined || (finite(item.order) && item.order >= 0)) && (item.targetReps === undefined || (finite(item.targetReps) && item.targetReps > 0 && item.targetReps <= 200)) && (item.targetSeconds === undefined || (finite(item.targetSeconds) && item.targetSeconds >= 5 && item.targetSeconds <= 3600)) && (item.modality === 'reps' ? item.targetSeconds === undefined : item.targetReps === undefined));
}

function validResults(value: unknown): value is WorkoutLog['results'] {
  if (!record(value)) return false;
  return Object.values(value).every(sets => Array.isArray(sets) && sets.every(set => record(set) && Number.isInteger(set.setNumber) && Number(set.setNumber) > 0 && typeof set.completed === 'boolean' && (set.reps === undefined || (finite(set.reps) && set.reps >= 0)) && (set.seconds === undefined || (finite(set.seconds) && set.seconds >= 0))));
}

function validWorkout(value: unknown): value is WorkoutLog {
  return record(value) && text(value.id) && text(value.routineId) && text(value.routineName) && dateText(value.startedAt) && dateText(value.completedAt) && Date.parse(value.completedAt as string) >= Date.parse(value.startedAt as string) && validResults(value.results);
}

function validActiveWorkout(value: unknown): value is ActiveWorkoutSession {
  if (!record(value) || value.key !== 'current' || !text(value.sessionId) || !Number.isInteger(value.revision) || Number(value.revision) < 0 || !validRoutine(value.routine) || !dateText(value.startedAt) || !Number.isInteger(value.exerciseIndex) || !Number.isInteger(value.setIndex) || Number(value.exerciseIndex) < 0 || Number(value.exerciseIndex) >= value.routine.exercises.length || Number(value.setIndex) < 0 || !['exercise', 'rest'].includes(String(value.phase)) || !text(value.reps) || !validResults(value.results)) return false;
  const exercise = value.routine.exercises[Number(value.exerciseIndex)];
  if (Number(value.setIndex) >= exercise.sets || (value.phase === 'rest' && value.timer === null)) return false;
  if (value.timer === null) return value.phase === 'exercise' && (exercise.modality === 'reps' || (value.results[exercise.exerciseId]?.length ?? 0) >= exercise.sets);
  if (!record(value.timer) || !['exercise', 'rest'].includes(String(value.timer.kind)) || value.timer.kind !== value.phase || !finite(value.timer.durationSeconds) || value.timer.durationSeconds <= 0 || !finite(value.timer.remainingSeconds) || value.timer.remainingSeconds < 0 || value.timer.remainingSeconds > value.timer.durationSeconds || (value.timer.endsAt !== null && !finite(value.timer.endsAt))) return false;
  return value.timer.kind === 'rest' || exercise.modality === 'time';
}

export function validateBackup(value: unknown): LocalBackupData {
  if (!record(value) || value.format !== 'calistrack-backup' || value.version !== 1 || !dateText(value.exportedAt) || !record(value.data)) throw new Error('El archivo no es un respaldo CalisTrack compatible.');
  const data = value.data;
  if (!Array.isArray(data.routines) || !data.routines.every(validRoutine)) throw new Error('El respaldo contiene rutinas con una estructura no válida.');
  if (!Array.isArray(data.workouts) || !data.workouts.every(validWorkout)) throw new Error('El respaldo contiene sesiones con una estructura no válida.');
  if (!Array.isArray(data.settings) || !data.settings.every(setting => record(setting) && text(setting.key) && 'value' in setting)) throw new Error('El respaldo contiene preferencias con una estructura no válida.');
  if (data.activeWorkout !== null && !validActiveWorkout(data.activeWorkout)) throw new Error('El respaldo contiene una sesión activa con una estructura no válida.');
  const unique = (items: Array<{ id: string }>) => new Set(items.map(item => item.id)).size === items.length;
  if (!unique(data.routines) || !unique(data.workouts) || new Set(data.settings.map(setting => setting.key)).size !== data.settings.length) throw new Error('El respaldo contiene identificadores duplicados.');
  const activeWorkout = data.activeWorkout as ActiveWorkoutSession | null;
  if (activeWorkout && data.workouts.some(workout => workout.id === activeWorkout.sessionId)) throw new Error('El respaldo repite el identificador de la sesión activa en el historial.');
  const routines = data.routines.map(routine => ({
    ...routine,
    exercises: routine.exercises.map((exercise, index) => ({ ...exercise, order: Number.isInteger(exercise.order) ? exercise.order : index }))
  }));
  return { routines, workouts: data.workouts as WorkoutLog[], settings: data.settings as BackupSetting[], activeWorkout };
}

export function parseBackupFile(contents: string): LocalBackupData {
  let value: unknown;
  try { value = JSON.parse(contents); }
  catch { throw new Error('El archivo no contiene JSON válido.'); }
  return validateBackup(value);
}

export function serializeBackup(data: LocalBackupData, now = new Date()): string {
  const backup: CalisTrackBackup = { format: 'calistrack-backup', version: 1, exportedAt: now.toISOString(), data };
  return JSON.stringify(backup, null, 2);
}
