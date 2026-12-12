import type { Exercise, ExerciseDifficulty, MuscleCategory } from './types';

export interface ExerciseFilters {
  query?: string;
  category?: MuscleCategory | 'Todos';
  difficulty?: ExerciseDifficulty | 'Todas';
}

export function filterExercises(exercises: Exercise[], filters: ExerciseFilters = {}): Exercise[] {
  const query = filters.query?.trim().toLocaleLowerCase('es') ?? '';
  return exercises.filter(exercise => {
    const matchesQuery = !query || `${exercise.id} ${exercise.name}`.toLocaleLowerCase('es').includes(query);
    const matchesCategory = !filters.category || filters.category === 'Todos'
      || exercise.category === filters.category
      || exercise.secondaryCategories.includes(filters.category);
    const matchesDifficulty = !filters.difficulty || filters.difficulty === 'Todas'
      || exercise.difficulty === filters.difficulty;
    return matchesQuery && matchesCategory && matchesDifficulty;
  });
}
