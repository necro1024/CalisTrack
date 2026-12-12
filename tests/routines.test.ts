import { describe, expect, it } from 'vitest';
import { exercisesInSavedOrder, reorderRoutineExercises } from '../src/lib/routines';
import type { RoutineExercise } from '../src/lib/types';

const routineExercises: RoutineExercise[] = [
  { exerciseId: 'EX001', modality: 'reps', sets: 3, targetReps: 8, restSeconds: 90, order: 0 },
  { exerciseId: 'EX009', modality: 'reps', sets: 4, targetReps: 6, restSeconds: 120, order: 1 },
  { exerciseId: 'EX037', modality: 'time', sets: 2, targetSeconds: 30, restSeconds: 60, order: 2 }
];

describe('orden de ejercicios en rutinas', () => {
  it('mueve una entrada y renumera order sin alterar sus objetivos', () => {
    const reordered = reorderRoutineExercises(routineExercises, 2, 0);
    expect(reordered.map(item => item.exerciseId)).toEqual(['EX037', 'EX001', 'EX009']);
    expect(reordered.map(item => item.order)).toEqual([0, 1, 2]);
    expect(reordered[0]).toMatchObject({ modality: 'time', targetSeconds: 30, sets: 2 });
    expect(routineExercises.map(item => item.exerciseId)).toEqual(['EX001', 'EX009', 'EX037']);
  });

  it('no altera la lista para índices iguales o fuera de rango', () => {
    expect(reorderRoutineExercises(routineExercises, 1, 1)).toBe(routineExercises);
    expect(reorderRoutineExercises(routineExercises, -1, 0)).toBe(routineExercises);
    expect(reorderRoutineExercises(routineExercises, 0, 3)).toBe(routineExercises);
  });

  it('normaliza el orden persistido y conserva orden de arreglo como respaldo', () => {
    const legacyEntries = [
      { ...routineExercises[2], order: 8 },
      { ...routineExercises[0], order: 2 },
      { ...routineExercises[1], order: 5 }
    ];
    const ordered = exercisesInSavedOrder(legacyEntries);
    expect(ordered.map(item => item.exerciseId)).toEqual(['EX001', 'EX009', 'EX037']);
    expect(ordered.map(item => item.order)).toEqual([0, 1, 2]);
  });

  it('conserva registros antiguos que no incluyan order', () => {
    const legacyEntries = routineExercises.map(({ order: _order, ...entry }) => entry) as RoutineExercise[];
    expect(exercisesInSavedOrder(legacyEntries).map(item => item.exerciseId)).toEqual(['EX001', 'EX009', 'EX037']);
  });
});
