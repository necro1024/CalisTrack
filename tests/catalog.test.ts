import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { filterExercises } from '../src/lib/catalog';
import { exerciseCatalog, exerciseCategories, techniqueSources } from '../src/lib/exercises';

const deletedIds = ['EX021', 'EX023', 'EX028', 'EX042'];

function parseCsvRow(line: string) {
  const fields: string[] = [];
  let value = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"') {
      if (quoted && line[index + 1] === '"') { value += '"'; index += 1; }
      else quoted = !quoted;
    } else if (character === ',' && !quoted) {
      fields.push(value); value = '';
    } else value += character;
  }
  fields.push(value);
  return fields;
}

describe('catálogo aprobado', () => {
  it('contiene 56 ejercicios únicos y conserva los huecos de IDs aprobados', () => {
    const ids = exerciseCatalog.map(exercise => exercise.id);
    const expected = Array.from({ length: 60 }, (_, index) => `EX${String(index + 1).padStart(3, '0')}`)
      .filter(id => !deletedIds.includes(id));

    expect(ids).toHaveLength(56);
    expect(new Set(ids).size).toBe(56);
    expect(ids).toEqual(expected);
  });

  it('tiene fichas completas, referencias válidas y solo muestra medios revisados', () => {
    const sourceIds = new Set(techniqueSources.map(source => source.id));
    for (const exercise of exerciseCatalog) {
      expect(exercise.summary.trim()).not.toBe('');
      expect(exercise.instructions).toHaveLength(3);
      expect(exercise.commonMistakes.length).toBeGreaterThan(0);
      expect(exercise.safeVariants.length).toBeGreaterThan(0);
      expect(exercise.techniqueSourceIds.length).toBeGreaterThan(0);
      expect(exercise.techniqueSourceIds.every(id => sourceIds.has(id))).toBe(true);
      if (exercise.media.reviewStatus === 'reviewed') {
        expect(exercise.media.assetPath).toBeTruthy();
        expect(exercise.media.frames?.length).toBeGreaterThan(0);
      } else {
        expect(exercise.media.assetPath).toBeNull();
        expect(exercise.media.frames).toBeUndefined();
      }
      expect(exercise.equipment.every(item => ['Peso corporal', 'Suelo', 'Mochila con libros', 'Barra de dominadas', 'Silla firme', 'Plataforma baja y estable'].includes(item))).toBe(true);
    }
  });

  it('conserva únicamente las etiquetas musculares secundarias aprobadas', () => {
    const tags: Record<string, string[]> = {
      EX013: ['Bíceps'], EX014: ['Hombros'], EX016: ['Hombros'], EX017: ['Abdomen']
    };
    for (const exercise of exerciseCatalog) {
      expect(exercise.secondaryCategories).toEqual(tags[exercise.id] ?? []);
    }
  });

  it('marca los ejercicios avanzados como progresiones futuras', () => {
    const advanced = exerciseCatalog.filter(exercise => exercise.difficulty === 'avanzado');
    expect(advanced.length).toBeGreaterThan(0);
    expect(advanced.every(exercise => exercise.futureProgression)).toBe(true);
    expect(exerciseCatalog.filter(exercise => exercise.difficulty !== 'avanzado').every(exercise => !exercise.futureProgression)).toBe(true);
  });

  it('registra la fuente y el estado real de los 56 recursos', () => {
    const csv = readFileSync('docs/RECURSOS_VISUALES.csv', 'utf8').replace(/^\uFEFF/, '').trim();
    const rows = csv.split(/\r?\n/).slice(1).map(parseCsvRow);
    expect(rows).toHaveLength(56);
    expect(rows.map(([id, name]) => [id, name])).toEqual(exerciseCatalog.map(exercise => [exercise.id, exercise.name]));
    for (const row of rows) {
      expect(row).toHaveLength(11);
      if (row[9] === 'reviewed') {
        expect(row[2]).toContain('./assets/exercises/');
        expect(row[3]).not.toBe('');
        expect(row[4]).toMatch(/^https:\/\//);
        expect(row[6]).not.toBe('');
      } else {
        expect(row[2]).toBe('');
        expect(row[3]).toBe('');
        expect(row[4]).toBe('');
        expect(row[6]).toBe('');
      }
    }
  });
});

describe('filtros de biblioteca', () => {
  it('busca por nombre y por código', () => {
    expect(filterExercises(exerciseCatalog, { query: 'chin-up' }).map(exercise => exercise.id)).toEqual(['EX013']);
    expect(filterExercises(exerciseCatalog, { query: 'ex060' }).map(exercise => exercise.name)).toEqual(['Step-up']);
  });

  it('filtra por grupo principal y por las etiquetas secundarias aprobadas', () => {
    expect(filterExercises(exerciseCatalog, { category: 'Hombros' }).map(exercise => exercise.id)).toContain('EX014');
    expect(filterExercises(exerciseCatalog, { category: 'Bíceps' }).map(exercise => exercise.id)).toContain('EX013');
    expect(filterExercises(exerciseCatalog, { category: 'Abdomen' }).map(exercise => exercise.id)).toContain('EX017');
  });

  it('combina búsqueda, grupo y dificultad', () => {
    const filtered = filterExercises(exerciseCatalog, { query: 'flexiones', category: 'Pecho', difficulty: 'avanzado' });
    expect(filtered.map(exercise => exercise.id)).toEqual(['EX008']);
  });

  it('devuelve todos los registros con filtros predeterminados', () => {
    expect(filterExercises(exerciseCatalog)).toHaveLength(56);
    expect(exerciseCategories).toContain('Piernas y glúteos');
  });
});
