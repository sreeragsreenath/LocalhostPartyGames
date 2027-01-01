import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHARADES } from '../../web/src/data/charades.ts';
import { FILMS } from '../../web/src/data/films.ts';
import { HEADLINES } from '../../web/src/data/headlines.ts';
import { ANIMALS, CREDITS, DISHES, PLACES } from '../../web/src/data/photos.ts';
import { QUIZ } from '../../web/src/data/quiz.ts';
import { QUOTES } from '../../web/src/data/quotes.ts';
import { WORDS } from '../../web/src/data/words.ts';
import { ZOOM } from '../../web/src/data/zoom.ts';

const inPublic = (path: string) => existsSync(join(import.meta.dirname, '../../web/public', path));

describe('questions', () => {
  it('has 12 months of 4 questions, each with its picture', () => {
    expect(QUIZ.map((month) => month.length)).toEqual(Array(12).fill(4));
    for (const question of QUIZ.flat()) expect(inPublic(`img/${question.image}.webp`), question.image).toBe(true);
  });
  it('has four different options everywhere', () => {
    for (const { options } of [...QUIZ.flat(), ...FILMS, ...ZOOM, ...PLACES, ...DISHES, ...ANIMALS, ...QUOTES]) {
      expect(options).toHaveLength(4);
      expect(new Set(options).size, options.join()).toBe(4);
    }
  });
  it('has a file and a credit for every photo', () => {
    for (const { photo } of [...PLACES, ...DISHES, ...ANIMALS]) {
      expect(inPublic(`ph/${photo}.webp`), photo).toBe(true);
      expect(CREDITS[photo]?.author, photo).toBeTruthy();
    }
  });
  it('has enough cards to offer four guesses', () => {
    for (const kind of ['B', 'H', 'A']) {
      expect(CHARADES.filter((card) => card.category === kind).length).toBeGreaterThanOrEqual(4);
    }
    for (const card of WORDS) expect(card.banned).toHaveLength(4);
    expect(new Set(HEADLINES.map((headline) => headline.real)).size).toBe(2);
  });
});
