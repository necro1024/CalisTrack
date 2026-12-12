import { describe, expect, it } from 'vitest';
import { parseBackupFile, serializeBackup, validateBackup } from '../src/lib/backup';
import type { LocalBackupData } from '../src/lib/backup';

const data: LocalBackupData = {
  routines: [{ id: 'r1', name: 'Rutina', description: '', createdAt: '2026-01-01T10:00:00.000Z', updatedAt: '2026-01-01T10:00:00.000Z', exercises: [{ exerciseId: 'EX001', modality: 'reps', sets: 3, targetReps: 8, restSeconds: 60, order: 0 }] }],
  workouts: [{ id: 'w1', routineId: 'r1', routineName: 'Rutina', startedAt: '2026-01-01T10:00:00.000Z', completedAt: '2026-01-01T10:10:00.000Z', results: { EX001: [{ setNumber: 1, reps: 8, completed: true }] } }],
  settings: [{ key: 'theme', value: 'dark' }],
  activeWorkout: null
};

describe('respaldo JSON local versionado', () => {
  it('exporta y lee datos con formato/versionado deterministas', () => {
    const serialized = serializeBackup(data, new Date('2026-02-01T00:00:00.000Z'));
    expect(JSON.parse(serialized)).toMatchObject({ format: 'calistrack-backup', version: 1, exportedAt: '2026-02-01T00:00:00.000Z' });
    expect(parseBackupFile(serialized)).toEqual(data);
  });

  it('rechaza JSON corrupto, versiones desconocidas y registros inválidos', () => {
    expect(() => parseBackupFile('{')).toThrow('JSON válido');
    const serialized = JSON.parse(serializeBackup(data, new Date('2026-02-01T00:00:00.000Z')));
    expect(() => validateBackup({ ...serialized, version: 99 })).toThrow('compatible');
    expect(() => validateBackup({ ...serialized, data: { ...serialized.data, routines: [{ id: 'missing-fields' }] } })).toThrow('rutinas');
    expect(() => validateBackup({ ...serialized, data: { ...serialized.data, workouts: [{ id: 'bad', results: [] }] } })).toThrow('sesiones');
  });

  it('rechaza IDs repetidos dentro del mismo archivo', () => {
    expect(() => validateBackup({ format: 'calistrack-backup', version: 1, exportedAt: '2026-02-01T00:00:00.000Z', data: { ...data, routines: [...data.routines, data.routines[0]] } })).toThrow('identificadores duplicados');
  });

  it('normaliza el orden de ejercicios omitido en rutinas antiguas sin alterar su contenido', () => {
    const legacyRoutine = structuredClone(data.routines[0]) as LocalBackupData['routines'][number];
    delete (legacyRoutine.exercises[0] as Partial<typeof legacyRoutine.exercises[number]>).order;
    const parsed = validateBackup({ format: 'calistrack-backup', version: 1, exportedAt: '2026-02-01T00:00:00.000Z', data: { ...data, routines: [legacyRoutine] } });
    expect(parsed.routines[0].exercises[0]).toMatchObject({ exerciseId: 'EX001', sets: 3, order: 0 });
  });
});
