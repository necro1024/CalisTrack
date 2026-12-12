import { describe, expect, it } from 'vitest';
import { buildExerciseProgress, calculateWorkoutTotals, workoutDurationSeconds } from '../src/lib/progress';
import type { WorkoutLog } from '../src/lib/types';

const log = (id: string, completedAt: string, results: WorkoutLog['results']): WorkoutLog => ({
  id, routineId: 'routine-1', routineName: 'Rutina', startedAt: new Date(Date.parse(completedAt) - 180_000).toISOString(), completedAt, results
});

describe('historial y estadísticas verificables', () => {
  it('calcula duración solo cuando las marcas de tiempo son válidas y coherentes', () => {
    const workout = log('w1', '2026-01-01T10:03:00.000Z', {});
    expect(workoutDurationSeconds(workout)).toBe(180);
    expect(workoutDurationSeconds({ ...workout, startedAt: 'incorrecta' })).toBeNull();
    expect(workoutDurationSeconds({ ...workout, startedAt: '2026-01-01T11:00:00.000Z' })).toBeNull();
  });

  it('suma únicamente series completadas y no atribuye métricas ausentes', () => {
    const totals = calculateWorkoutTotals([
      log('w1', '2026-01-01T10:03:00.000Z', { EX001: [
        { setNumber: 1, reps: 8, completed: true },
        { setNumber: 2, reps: 99, completed: false },
        { setNumber: 3, seconds: 20, completed: true }
      ] })
    ]);
    expect(totals).toEqual({ sessions: 1, completedSets: 2, repetitions: 8, timedSeconds: 20 });
    expect(calculateWorkoutTotals([])).toEqual({ sessions: 0, completedSets: 0, repetitions: 0, timedSeconds: 0 });
  });

  it('compara solo el mismo ejercicio y la misma unidad cuando hay al menos dos sesiones', () => {
    const workouts = [
      log('w2', '2026-01-03T10:03:00.000Z', { EX001: [{ setNumber: 1, reps: 10, completed: true }], EX037: [{ setNumber: 1, seconds: 30, completed: true }] }),
      log('w1', '2026-01-01T10:03:00.000Z', { EX001: [{ setNumber: 1, reps: 8, completed: true }], EX037: [{ setNumber: 1, seconds: 20, completed: true }] }),
      log('w3', '2026-01-04T10:03:00.000Z', { EX002: [{ setNumber: 1, reps: 6, completed: true }] })
    ];
    const trends = buildExerciseProgress(workouts);
    expect(trends).toHaveLength(2);
    expect(trends.find(item => item.exerciseId === 'EX001')).toMatchObject({ unit: 'repeticiones', change: 2, points: [{ value: 8 }, { value: 10 }] });
    expect(trends.find(item => item.exerciseId === 'EX037')).toMatchObject({ unit: 'segundos', change: 10, points: [{ value: 20 }, { value: 30 }] });
  });
});
