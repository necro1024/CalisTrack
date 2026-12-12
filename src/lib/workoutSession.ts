import type {
  ActiveWorkoutSession,
  Routine,
  WorkoutLog,
  WorkoutSetResult,
  WorkoutTimerState
} from './types';

function timerForExercise(routine: Routine, exerciseIndex: number): WorkoutTimerState | null {
  const exercise = routine.exercises[exerciseIndex];
  if (!exercise || exercise.modality !== 'time') return null;
  const durationSeconds = exercise.targetSeconds ?? 30;
  return { kind: 'exercise', durationSeconds, remainingSeconds: durationSeconds, endsAt: null };
}

export function createActiveWorkout(routine: Routine, now = Date.now(), sessionId = crypto.randomUUID()): ActiveWorkoutSession {
  const snapshot = structuredClone(routine);
  const firstExercise = snapshot.exercises[0];
  return {
    key: 'current',
    sessionId,
    revision: 0,
    routine: snapshot,
    startedAt: new Date(now).toISOString(),
    exerciseIndex: 0,
    setIndex: 0,
    phase: 'exercise',
    reps: String(firstExercise?.targetReps ?? 8),
    results: {},
    timer: timerForExercise(snapshot, 0)
  };
}

function bumpRevision(previous: ActiveWorkoutSession, next: ActiveWorkoutSession): ActiveWorkoutSession {
  return next === previous ? previous : { ...next, revision: previous.revision + 1 };
}

export function secondsRemaining(timer: WorkoutTimerState | null, now = Date.now()): number {
  if (!timer) return 0;
  if (timer.endsAt === null) return timer.remainingSeconds;
  return Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
}

export function resumeWorkoutTimer(session: ActiveWorkoutSession, now = Date.now()): ActiveWorkoutSession {
  const timer = session.timer;
  if (!timer || timer.endsAt !== null || timer.remainingSeconds <= 0) return session;
  return bumpRevision(session, { ...session, timer: { ...timer, endsAt: now + timer.remainingSeconds * 1000 } });
}

export function pauseWorkoutTimer(session: ActiveWorkoutSession, now = Date.now()): ActiveWorkoutSession {
  const timer = session.timer;
  if (!timer || timer.endsAt === null) return session;
  const remainingSeconds = secondsRemaining(timer, now);
  if (remainingSeconds === 0) return advanceWorkoutClock(session, now);
  return bumpRevision(session, { ...session, timer: { ...timer, remainingSeconds, endsAt: null } });
}

export function restartExerciseTimer(session: ActiveWorkoutSession): ActiveWorkoutSession {
  if (session.phase !== 'exercise' || session.timer?.kind !== 'exercise') return session;
  const timer = timerForExercise(session.routine, session.exerciseIndex);
  return timer ? bumpRevision(session, { ...session, timer }) : session;
}

function nextSetState(session: ActiveWorkoutSession, anchorTime: number): ActiveWorkoutSession {
  const exercise = session.routine.exercises[session.exerciseIndex];
  if (!exercise || session.setIndex + 1 >= exercise.sets) {
    return { ...session, phase: 'exercise', timer: null };
  }

  const nextSetIndex = session.setIndex + 1;
  const restSeconds = Math.max(0, exercise.restSeconds);
  if (restSeconds > 0) {
    return {
      ...session,
      setIndex: nextSetIndex,
      phase: 'rest',
      timer: {
        kind: 'rest',
        durationSeconds: restSeconds,
        remainingSeconds: restSeconds,
        endsAt: anchorTime + restSeconds * 1000
      },
      reps: String(exercise.targetReps ?? 8)
    };
  }

  return {
    ...session,
    setIndex: nextSetIndex,
    phase: 'exercise',
    timer: timerForExercise(session.routine, session.exerciseIndex),
    reps: String(exercise.targetReps ?? 8)
  };
}

function appendSet(session: ActiveWorkoutSession, result: WorkoutSetResult, anchorTime: number): ActiveWorkoutSession {
  const exercise = session.routine.exercises[session.exerciseIndex];
  if (!exercise) return session;
  const previous = session.results[exercise.exerciseId] ?? [];
  if (previous.length >= exercise.sets) return session;
  const next: ActiveWorkoutSession = {
    ...session,
    results: { ...session.results, [exercise.exerciseId]: [...previous, result] },
    timer: null
  };
  return nextSetState(next, anchorTime);
}

export function registerRepetitionSet(session: ActiveWorkoutSession, now = Date.now()): ActiveWorkoutSession {
  const ready = advanceWorkoutClock(session, now);
  const exercise = ready.routine.exercises[ready.exerciseIndex];
  if (!exercise || ready.phase !== 'exercise' || exercise.modality !== 'reps') return ready;
  return bumpRevision(ready, appendSet(ready, {
    setNumber: ready.setIndex + 1,
    reps: Math.max(0, Number(ready.reps) || 0),
    completed: true
  }, now));
}

export function updateRepetitionInput(session: ActiveWorkoutSession, reps: string): ActiveWorkoutSession {
  if (session.phase !== 'exercise' || session.routine.exercises[session.exerciseIndex]?.modality !== 'reps') return session;
  return bumpRevision(session, { ...session, reps });
}

function completeTimedSet(session: ActiveWorkoutSession, anchorTime: number): ActiveWorkoutSession {
  const exercise = session.routine.exercises[session.exerciseIndex];
  const timer = session.timer;
  if (!exercise || exercise.modality !== 'time' || timer?.kind !== 'exercise') return session;
  return appendSet(session, {
    setNumber: session.setIndex + 1,
    seconds: timer.durationSeconds,
    completed: true
  }, anchorTime);
}

export function advanceWorkoutClock(session: ActiveWorkoutSession, now = Date.now()): ActiveWorkoutSession {
  let next = session;
  // A suspended app can return after both an exercise timer and its rest have elapsed.
  // Process those deadlines from their stored timestamps; never start the next exercise automatically.
  for (let step = 0; step < 3; step += 1) {
    const timer = next.timer;
    if (!timer || timer.endsAt === null || timer.endsAt > now) return bumpRevision(session, next);
    if (timer.kind === 'rest') {
      next = {
        ...next,
        phase: 'exercise',
        timer: timerForExercise(next.routine, next.exerciseIndex)
      };
      return bumpRevision(session, next);
    }
    next = completeTimedSet(next, timer.endsAt);
  }
  return bumpRevision(session, next);
}

export function finishRestEarly(session: ActiveWorkoutSession, now = Date.now()): ActiveWorkoutSession {
  const current = advanceWorkoutClock(session, now);
  if (current.phase !== 'rest') return current;
  return bumpRevision(current, { ...current, phase: 'exercise', timer: timerForExercise(current.routine, current.exerciseIndex) });
}

export function moveToNextExercise(session: ActiveWorkoutSession, now = Date.now()): ActiveWorkoutSession {
  const current = advanceWorkoutClock(session, now);
  const nextIndex = current.exerciseIndex + 1;
  if (nextIndex >= current.routine.exercises.length) return current;
  const nextExercise = current.routine.exercises[nextIndex];
  return bumpRevision(current, {
    ...current,
    exerciseIndex: nextIndex,
    setIndex: 0,
    phase: 'exercise',
    timer: timerForExercise(current.routine, nextIndex),
    reps: String(nextExercise.targetReps ?? 8)
  });
}

export function workoutLogFromSession(session: ActiveWorkoutSession, now = Date.now()): WorkoutLog {
  return {
    id: session.sessionId,
    routineId: session.routine.id,
    routineName: session.routine.name,
    startedAt: session.startedAt,
    completedAt: new Date(now).toISOString(),
    results: structuredClone(session.results)
  };
}
