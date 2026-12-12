import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { exerciseCatalog } from '../src/lib/exercises';

describe('exercise visual catalog', () => {
  it('keeps the official 56 exercise IDs unique and present', () => {
    const ids = exerciseCatalog.map(exercise => exercise.id);
    expect(ids).toHaveLength(56);
    expect(new Set(ids).size).toBe(56);
    expect(ids).toContain('EX001');
    expect(ids).toContain('EX060');
    expect(ids).not.toContain('EX021');
    expect(ids).not.toContain('EX023');
    expect(ids).not.toContain('EX028');
    expect(ids).not.toContain('EX042');
  });

  it('only marks resources reviewed when their local files and provenance exist', () => {
    for (const exercise of exerciseCatalog) {
      if (exercise.media.reviewStatus !== 'reviewed') {
        expect(exercise.media.frames ?? []).toHaveLength(0);
        expect(exercise.media.assetPath).toBeNull();
        continue;
      }

      expect(exercise.media.frames?.length).toBeGreaterThan(0);
      expect(exercise.media.assetPath).toBe(exercise.media.frames?.[0].path);
      expect(exercise.media.sourceName).toBeTruthy();
      expect(exercise.media.sourceUrl).toMatch(/^https:\/\//);
      expect(exercise.media.author).toBeTruthy();
      expect(exercise.media.license).toBeTruthy();
      expect(exercise.media.attribution).toBeTruthy();
      for (const frame of exercise.media.frames ?? []) {
        expect(frame.path.startsWith(`./assets/exercises/${exercise.id}/`)).toBe(true);
        expect(frame.path).toMatch(/^\.\/assets\/exercises\/EX\d+\/frame-\d+\.(png|webp)$/);
        expect(() => readFileSync(resolve(process.cwd(), 'public', frame.path.slice(2)))).not.toThrow();
      }
    }
  });

  it('keeps local license notices for every incorporated visual source', () => {
    for (const licenseFile of [
      'docs/licencias/WORKOUT-GUIDE-CC-BY-SA-4.0.txt',
      'docs/licencias/REPDB-FREE-TIER-LICENSE-v1.0.md',
      'docs/licencias/OPEN-EXERCISE-ILLUSTRATIONS-CC0-1.0.txt'
    ]) {
      expect(() => readFileSync(resolve(process.cwd(), licenseFile), 'utf8')).not.toThrow();
    }
  });

  it('keeps the visual CSV in sync with the actual reviewed and pending catalog', () => {
    const [headerLine, ...lines] = readFileSync(resolve(process.cwd(), 'docs/RECURSOS_VISUALES.csv'), 'utf8').trim().split(/\r?\n/);
    const headers = headerLine.split(',');
    const idIndex = headers.indexOf('id');
    const statusIndex = headers.indexOf('review_status');
    expect(lines).toHaveLength(56);
    const rows = new Map(lines.map(line => {
      const values = [...line.matchAll(/(?:^|,)"((?:[^"]|"")*)"/g)].map(match => match[1].replaceAll('""', '"'));
      return [values[idIndex], values[statusIndex]];
    }));
    for (const exercise of exerciseCatalog) {
      expect(rows.get(exercise.id)).toBe(exercise.media.reviewStatus === 'reviewed' ? 'reviewed' : 'pending');
    }
  });
});



