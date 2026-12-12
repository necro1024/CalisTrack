import { describe, expect, it } from 'vitest';
import {
  advanceWorkoutClock,
  createActiveWorkout,
  finishRestEarly,
  moveToNextExercise,
  pauseWorkoutTimer,
  registerRepetitionSet,
  resumeWorkoutTimer,
  secondsRemaining,
  updateRepetitionInput
} from '../src/lib/workoutSession';
import type { Routine } from '../src/lib/types';

const routine: Routine = {
  id: 'routine-1', name: 'Rutina de prueba', description: '', createdAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString(),
  exercises: [
    { exerciseId: 'EX037', modality: 'time', sets: 2, targetSeconds: 30, restSeconds: 20, order: 0 },
    { exerciseId: 'EX001', modality: 'reps', sets: 2, targetReps: 8, restSeconds: 0, order: 1 }
  ]
};

describe('sesión activa y temporizadores por marcas de tiempo', () => {
  it('reanuda desde el deadline y pausa con el tiempo restante calculado', () => {
    const created = createActiveWorkout(routine, 1_000, 'session-1');
    const running = resumeWorkoutTimer(created, 1_000);
    expect(running.timer?.endsAt).toBe(31_000);
    expect(secondsRemaining(running.timer, 6_100)).toBe(25);

    const paused = pauseWorkoutTimer(running, 6_100);
    expect(paused.timer?.endsAt).toBeNull();
    expect(paused.timer?.remainingSeconds).toBe(25);
    expect(secondsRemaining(paused.timer, 900_000)).toBe(25);
  });

  it('al recuperar después de suspender procesa ejercicio y descanso ya vencidos una sola vez', () => {
    const running = resumeWorkoutTimer(createActiveWorkout(routine, 1_000, 'session-2'), 1_000);
    const afterExercise = advanceWorkoutClock(running, 31_000);
    expect(afterExercise.results.EX037).toEqual([{ setNumber: 1, seconds: 30, completed: true }]);
    expect(afterExercise.phase).toBe('rest');
    expect(afterExercise.timer?.endsAt).toBe(51_000);

    const afterRest = advanceWorkoutClock(afterExercise, 60_000);
    expect(afterRest.phase).toBe('exercise');
    expect(afterRest.setIndex).toBe(1);
    expect(afterRest.timer?.endsAt).toBeNull();
    expect(afterRest.timer?.remainingSeconds).toBe(30);
    expect(afterRest.results.EX037).toHaveLength(1);
    expect(advanceWorkoutClock(afterRest, 90_000)).toBe(afterRest);
  });

  it('restaura el campo de repeticiones y conserva registros al cambiar de ejercicio manualmente', () => {
    const created = createActiveWorkout(routine, 1_000, 'session-3');
    const entered = updateRepetitionInput({ ...created, exerciseIndex: 1, reps: '8' }, '13');
    expect(entered.reps).toBe('13');
    const withResult = registerRepetitionSet(entered, 2_000);
    expect(withResult.results.EX001).toEqual([{ setNumber: 1, reps: 13, completed: true }]);
    expect(moveToNextExercise(withResult, 3_000).exerciseIndex).toBe(1);
  });

  it('permite terminar el descanso manualmente sin avanzar el ejercicio', () => {
    const active = createActiveWorkout(routine, 0, 'session-4');
    const withRest = advanceWorkoutClock({
      ...active,
      phase: 'rest',
      setIndex: 1,
      timer: { kind: 'rest', durationSeconds: 20, remainingSeconds: 20, endsAt: 20_000 }
    }, 5_000);
    const ended = finishRestEarly(withRest, 6_000);
    expect(ended.phase).toBe('exercise');
    expect(ended.exerciseIndex).toBe(0);
    expect(ended.setIndex).toBe(1);
    expect(ended.timer?.remainingSeconds).toBe(30);
  });
});
