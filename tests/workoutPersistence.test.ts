import { beforeEach, describe, expect, it } from 'vitest';
import { deleteDB, openDB } from 'idb';
import {
  CALISTRACK_DB_VERSION,
  cancelActiveWorkout,
  completeActiveWorkout,
  dbPromise,
  getActiveWorkout,
  getWorkouts,
  recoverActiveWorkout,
  saveActiveWorkout,
  startActiveWorkout,
  upgradeCalisTrackDB
} from '../src/lib/db';
import type { CalisTrackDB } from '../src/lib/db';
import { createActiveWorkout, resumeWorkoutTimer } from '../src/lib/workoutSession';
import type { Routine, WorkoutLog } from '../src/lib/types';

const routine: Routine = {
  id: 'routine-persist', name: 'Persistencia', description: '', createdAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString(),
  exercises: [
    { exerciseId: 'EX037', modality: 'time', sets: 2, targetSeconds: 30, restSeconds: 15, order: 0 },
    { exerciseId: 'EX001', modality: 'reps', sets: 1, targetReps: 8, restSeconds: 0, order: 1 }
  ]
};

beforeEach(async () => {
  const db = await dbPromise;
  const tx = db.transaction(['activeWorkouts', 'workouts', 'routines', 'settings'], 'readwrite');
  await Promise.all([
    tx.objectStore('activeWorkouts').clear(),
    tx.objectStore('workouts').clear(),
    tx.objectStore('routines').clear(),
    tx.objectStore('settings').clear()
  ]);
  await tx.done;
});

describe('persistencia y recuperación de sesión', () => {
  it('guarda y recupera rutina, ejercicio, serie, repeticiones y deadline', async () => {
    const session = resumeWorkoutTimer(createActiveWorkout(routine, 10_000, 'persist-1'), 10_000);
    const withInput = { ...session, exerciseIndex: 1, setIndex: 0, reps: '17', phase: 'exercise' as const, timer: null, revision: session.revision + 1 };
    await startActiveWorkout(session);
    await saveActiveWorkout(withInput);
    const recovered = await recoverActiveWorkout(30_000);

    expect(recovered).toMatchObject({ exerciseIndex: 1, setIndex: 0, reps: '17', phase: 'exercise' });
    expect(recovered?.routine.exercises.map(exercise => exercise.exerciseId)).toEqual(['EX037', 'EX001']);
  });

  it('al volver tras suspender guarda el resultado vencido y recupera el descanso restante', async () => {
    const session = resumeWorkoutTimer(createActiveWorkout(routine, 1_000, 'persist-2'), 1_000);
    await startActiveWorkout(session);
    const recovered = await recoverActiveWorkout(35_000);

    expect(recovered?.results.EX037).toEqual([{ setNumber: 1, seconds: 30, completed: true }]);
    expect(recovered?.phase).toBe('rest');
    expect(recovered?.timer?.endsAt).toBe(46_000);
    expect(await getActiveWorkout()).toEqual(recovered);
  });

  it('finaliza de forma idempotente y conserva las sesiones previas del historial', async () => {
    const previous: WorkoutLog = { id: 'legacy-log', routineId: 'old-routine', routineName: 'Anterior', startedAt: new Date(0).toISOString(), completedAt: new Date(1).toISOString(), results: {} };
    const db = await dbPromise;
    await db.put('workouts', previous);
    const session = { ...createActiveWorkout(routine, 1_000, 'persist-3'), results: { EX001: [{ setNumber: 1, reps: 9, completed: true }] }, exerciseIndex: 1 };
    await startActiveWorkout(session);

    const first = await completeActiveWorkout(session, 10_000);
    const second = await completeActiveWorkout(session, 20_000);
    const history = await getWorkouts();

    expect(first).toEqual(second);
    expect(first.id).toBe('persist-3');
    expect(first.completedAt).toBe(new Date(10_000).toISOString());
    expect(history).toHaveLength(2);
    expect(history.find(log => log.id === 'legacy-log')).toEqual(previous);
    expect(await getActiveWorkout()).toBeUndefined();
    await expect(saveActiveWorkout({ ...session, revision: session.revision + 1 })).rejects.toThrow('Esta sesión ya fue finalizada.');
  });

  it('cancelar elimina el borrador activo sin crear ni borrar entradas del historial', async () => {
    const session = createActiveWorkout(routine, 1_000, 'persist-4');
    await startActiveWorkout(session);
    const cancelled = await cancelActiveWorkout(session.sessionId);
    expect(cancelled).toBe(true);
    expect(await getActiveWorkout()).toBeUndefined();
    expect(await getWorkouts()).toEqual([]);
    expect(await cancelActiveWorkout(session.sessionId)).toBe(false);
  });

  it('migra de IndexedDB v1 a v2 sin alterar rutinas, sesiones ni preferencias existentes', async () => {
    const name = 'calistrack-migration-test';
    await deleteDB(name);
    const v1 = await openDB<CalisTrackDB>(name, 1, {
      upgrade(db) {
        const routines = db.createObjectStore('routines', { keyPath: 'id' });
        routines.createIndex('by-updated', 'updatedAt');
        const workouts = db.createObjectStore('workouts', { keyPath: 'id' });
        workouts.createIndex('by-completed', 'completedAt');
        db.createObjectStore('settings', { keyPath: 'key' });
      }
    });
    const legacyLog: WorkoutLog = { id: 'legacy-migration', routineId: routine.id, routineName: routine.name, startedAt: routine.createdAt, completedAt: routine.updatedAt, results: {} };
    await v1.put('routines', routine);
    await v1.put('workouts', legacyLog);
    await v1.put('settings', { key: 'theme', value: 'dark' });
    v1.close();

    const migrated = await openDB<CalisTrackDB>(name, CALISTRACK_DB_VERSION, {
      upgrade(db, oldVersion) { upgradeCalisTrackDB(db, oldVersion); }
    });
    expect(migrated.objectStoreNames.contains('activeWorkouts')).toBe(true);
    expect(await migrated.get('routines', routine.id)).toEqual(routine);
    expect(await migrated.get('workouts', legacyLog.id)).toEqual(legacyLog);
    expect(await migrated.get('settings', 'theme')).toEqual({ key: 'theme', value: 'dark' });
    migrated.close();
    await deleteDB(name);
  });
});
