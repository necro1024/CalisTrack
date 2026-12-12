import type { RoutineExercise } from './types';

export function reorderRoutineExercises(
  exercises: RoutineExercise[],
  fromIndex: number,
  toIndex: number
): RoutineExercise[] {
  if (fromIndex < 0 || fromIndex >= exercises.length || toIndex < 0 || toIndex >= exercises.length || fromIndex === toIndex) {
    return exercises;
  }

  const reordered = [...exercises];
  const [moved] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, moved);
  return reordered.map((exercise, order) => ({ ...exercise, order }));
}

export function exercisesInSavedOrder(exercises: RoutineExercise[]): RoutineExercise[] {
  return exercises
    .map((exercise, originalIndex) => ({ exercise, originalIndex }))
    .sort((a, b) => (a.exercise.order ?? a.originalIndex) - (b.exercise.order ?? b.originalIndex))
    .map(({ exercise }, order) => ({ ...exercise, order }));
}
