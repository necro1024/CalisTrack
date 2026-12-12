import { beforeEach, describe, expect, it } from 'vitest';
import { dbPromise, getLocalBackupData, importBackupWithoutOverwrite, previewBackupImport } from '../src/lib/db';
import type { LocalBackupData } from '../src/lib/backup';
import type { Routine, WorkoutLog } from '../src/lib/types';
import { createActiveWorkout } from '../src/lib/workoutSession';

const localRoutine: Routine = { id: 'shared-routine', name: 'Local', description: '', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', exercises: [{ exerciseId: 'EX001', modality: 'reps', sets: 3, targetReps: 8, restSeconds: 60, order: 0 }] };
const importedRoutine: Routine = { ...localRoutine, id: 'new-routine', name: 'Importada' };
const localWorkout: WorkoutLog = { id: 'shared-workout', routineId: 'shared-routine', routineName: 'Local', startedAt: '2026-01-01T00:00:00.000Z', completedAt: '2026-01-01T00:10:00.000Z', results: {} };
const newWorkout: WorkoutLog = { ...localWorkout, id: 'new-workout', routineName: 'Importada' };

beforeEach(async () => {
  const db = await dbPromise;
  const tx = db.transaction(['routines', 'workouts', 'settings', 'activeWorkouts'], 'readwrite');
  await Promise.all([
    tx.objectStore('routines').clear(), tx.objectStore('workouts').clear(),
    tx.objectStore('settings').clear(), tx.objectStore('activeWorkouts').clear()
  ]);
  await tx.done;
});

describe('importación local de respaldos', () => {
  it('informa cantidades de importación y conflictos antes de confirmar', async () => {
    const db = await dbPromise;
    await db.add('routines', localRoutine);
    await db.add('workouts', localWorkout);
    const incoming: LocalBackupData = { routines: [localRoutine, importedRoutine], workouts: [localWorkout, newWorkout], settings: [{ key: 'theme', value: 'dark' }], activeWorkout: null };
    expect(await previewBackupImport(incoming)).toMatchObject({ routinesAdded: 1, routinesSkipped: 1, workoutsAdded: 1, workoutsSkipped: 1, settingsAdded: 1 });
  });

  it('agrega solo claves nuevas y conserva intactos los registros locales', async () => {
    const db = await dbPromise;
    await db.add('routines', localRoutine);
    await db.add('workouts', localWorkout);
    await db.add('settings', { key: 'theme', value: 'dark' });
    const incoming: LocalBackupData = { routines: [localRoutine, importedRoutine], workouts: [localWorkout, newWorkout], settings: [{ key: 'theme', value: 'light' }, { key: 'units', value: 'metric' }], activeWorkout: null };
    const result = await importBackupWithoutOverwrite(incoming);
    expect(result).toMatchObject({ routinesAdded: 1, routinesSkipped: 1, workoutsAdded: 1, workoutsSkipped: 1, settingsAdded: 1, settingsSkipped: 1 });
    expect(await db.get('routines', localRoutine.id)).toEqual(localRoutine);
    expect(await db.get('workouts', localWorkout.id)).toEqual(localWorkout);
    expect(await db.get('settings', 'theme')).toEqual({ key: 'theme', value: 'dark' });
    expect(await db.get('routines', importedRoutine.id)).toEqual(importedRoutine);
    expect(await db.get('workouts', newWorkout.id)).toEqual(newWorkout);
  });

  it('exporta todas las colecciones locales incluyendo sesión activa', async () => {
    const db = await dbPromise;
    await db.add('routines', localRoutine);
    await db.add('workouts', localWorkout);
    await db.add('settings', { key: 'theme', value: 'dark' });
    const data = await getLocalBackupData();
    expect(data.routines).toEqual([localRoutine]);
    expect(data.workouts).toEqual([localWorkout]);
    expect(data.settings).toEqual([{ key: 'theme', value: 'dark' }]);
    expect(data.activeWorkout).toBeNull();
  });

  it('restaura una sesión activa solo si el almacén local está vacío', async () => {
    const activeWorkout = createActiveWorkout(localRoutine, 1_000, 'active-backup');
    const incoming: LocalBackupData = { routines: [], workouts: [], settings: [], activeWorkout };
    expect(await importBackupWithoutOverwrite(incoming)).toMatchObject({ activeWorkoutAdded: true, activeWorkoutSkipped: false });
    const db = await dbPromise;
    expect(await db.get('activeWorkouts', 'current')).toEqual(activeWorkout);
    expect(await importBackupWithoutOverwrite(incoming)).toMatchObject({ activeWorkoutAdded: false, activeWorkoutSkipped: true });
    expect(await db.get('activeWorkouts', 'current')).toEqual(activeWorkout);
  });
});
