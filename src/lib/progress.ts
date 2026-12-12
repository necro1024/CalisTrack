import type { WorkoutLog } from './types';

export interface WorkoutTotals {
  sessions: number;
  completedSets: number;
  repetitions: number;
  timedSeconds: number;
}

export interface ExerciseProgressPoint {
  exerciseId: string;
  sessionId: string;
  routineName: string;
  date: string;
  unit: 'repeticiones' | 'segundos';
  value: number;
}

export interface ExerciseProgress {
  exerciseId: string;
  unit: ExerciseProgressPoint['unit'];
  points: ExerciseProgressPoint[];
  change: number;
}

export function workoutDurationSeconds(workout: WorkoutLog): number | null {
  const start = Date.parse(workout.startedAt);
  const end = Date.parse(workout.completedAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
  return Math.floor((end - start) / 1000);
}

export function calculateWorkoutTotals(workouts: WorkoutLog[]): WorkoutTotals {
  const totals: WorkoutTotals = { sessions: workouts.length, completedSets: 0, repetitions: 0, timedSeconds: 0 };
  for (const workout of workouts) {
    for (const sets of Object.values(workout.results ?? {})) {
      for (const set of sets) {
        if (!set.completed) continue;
        totals.completedSets += 1;
        if (Number.isFinite(set.reps)) totals.repetitions += set.reps ?? 0;
        if (Number.isFinite(set.seconds)) totals.timedSeconds += set.seconds ?? 0;
      }
    }
  }
  return totals;
}

export function buildExerciseProgress(workouts: WorkoutLog[]): ExerciseProgress[] {
  const grouped = new Map<string, ExerciseProgressPoint[]>();
  const chronological = workouts.filter(workout => Number.isFinite(Date.parse(workout.completedAt))).sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt));
  for (const workout of chronological) {
    const date = workout.completedAt;
    for (const [exerciseId, sets] of Object.entries(workout.results ?? {})) {
      const completed = sets.filter(set => set.completed);
      for (const unit of ['repeticiones', 'segundos'] as const) {
        const values = completed.map(set => unit === 'repeticiones' ? set.reps : set.seconds).filter((value): value is number => Number.isFinite(value));
        if (!values.length) continue;
        const key = `${exerciseId}:${unit}`;
        const points = grouped.get(key) ?? [];
        points.push({ exerciseId, sessionId: workout.id, routineName: workout.routineName, date, unit, value: values.reduce((sum, value) => sum + value, 0) });
        grouped.set(key, points);
      }
    }
  }
  return [...grouped.values()]
    .filter(points => points.length >= 2)
    .map(points => ({ exerciseId: points[0].exerciseId, unit: points[0].unit, points, change: points.at(-1)!.value - points[0].value }));
}
