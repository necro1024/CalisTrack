export type Section = 'inicio' | 'rutinas' | 'biblioteca' | 'progreso' | 'mas';

export type ExerciseModality = 'reps' | 'time';
export type ExerciseDifficulty = 'principiante' | 'intermedio' | 'avanzado';
export type MuscleCategory = 'Pecho' | 'Espalda' | 'Hombros' | 'Bíceps' | 'Tríceps' | 'Abdomen' | 'Piernas y glúteos';

export interface ExerciseMediaMetadata {
  assetPath: string | null;
  frames?: ExerciseMediaFrame[];
  sourceName: string | null;
  sourceUrl: string | null;
  author: string | null;
  license: string | null;
  attribution: string | null;
  format: string | null;
  reviewStatus: 'not-added' | 'pending' | 'reviewed';
  technicalNotes: string;
}

export interface ExerciseMediaFrame {
  path: string;
  label: string;
}

export interface Exercise {
  id: string;
  name: string;
  category: MuscleCategory;
  secondaryCategories: MuscleCategory[];
  difficulty: ExerciseDifficulty;
  equipment: string[];
  modality: ExerciseModality;
  summary: string;
  instructions: string[];
  commonMistakes: string[];
  safeVariants: string[];
  futureProgression: boolean;
  techniqueSourceIds: string[];
  media: ExerciseMediaMetadata;
}

export interface RoutineExercise {
  exerciseId: string;
  modality: ExerciseModality;
  sets: number;
  targetReps?: number;
  targetSeconds?: number;
  restSeconds: number;
  order: number;
}

export interface Routine {
  id: string;
  name: string;
  description: string;
  exercises: RoutineExercise[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutSetResult {
  setNumber: number;
  reps?: number;
  seconds?: number;
  completed: boolean;
}

export interface WorkoutLog {
  id: string;
  routineId: string;
  routineName: string;
  startedAt: string;
  completedAt: string;
  results: Record<string, WorkoutSetResult[]>;
  notes?: string;
}

export type WorkoutPhase = 'exercise' | 'rest';

export interface WorkoutTimerState {
  kind: WorkoutPhase;
  durationSeconds: number;
  remainingSeconds: number;
  endsAt: number | null;
}

export interface ActiveWorkoutSession {
  key: 'current';
  sessionId: string;
  revision: number;
  routine: Routine;
  startedAt: string;
  exerciseIndex: number;
  setIndex: number;
  phase: WorkoutPhase;
  reps: string;
  results: Record<string, WorkoutSetResult[]>;
  timer: WorkoutTimerState | null;
}
