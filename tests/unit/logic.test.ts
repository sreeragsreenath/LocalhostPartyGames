import { describe, expect, it } from 'vitest';
import {
  cleanName,
  clock,
  newYearFor,
  sameName,
  shuffle,
  splitTeams,
  teamPoints,
  uniqueNames,
} from '../../web/src/tv/logic.ts';

describe('names', () => {
  it('cleans what players type', () => {
    expect(cleanName('  Maya \n <b>Lee ')).toBe('Maya b Lee');
    expect(cleanName('a'.repeat(40))).toHaveLength(16);
    expect(cleanName(undefined)).toBe('');
  });
  it('ignores case and spaces when comparing', () => {
    expect(sameName(' Maya', 'maya ')).toBe(true);
    expect(uniqueNames(['Maya', 'maya', ' ', 'Leo '])).toEqual(['Maya', 'Leo']);
  });
});

describe('teams', () => {
  it('keeps everyone and splits evenly, for any number of players', () => {
    for (const count of [2, 3, 7, 60]) {
      const names = Array.from({ length: count }, (_, i) => `P${i}`);
      const [a, b] = splitTeams(names);
      expect(Math.abs(a.length - b.length)).toBeLessThanOrEqual(1);
      expect([...a, ...b].sort()).toEqual([...names].sort());
    }
  });
  it('does not repeat the last teams', () => {
    const names = ['A', 'B', 'C', 'D', 'E', 'F'];
    let teams = splitTeams(names);
    for (let i = 0; i < 50; i++) {
      const next = splitTeams(names, teams);
      const keys = teams.map((team) => [...team].sort().join());
      expect(keys).not.toContain([...next[0]].sort().join());
      teams = next;
    }
  });
  it('shuffles without losing anything', () => {
    expect(shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
  });
});

describe('votes', () => {
  const votes = (...choices: number[]) => choices.map((choice) => ({ choice, points: 2 }));
  it('gives full points when everyone is right', () => expect(teamPoints(votes(1, 1), 1)).toBe(2));
  it('gives part of the points for a split vote', () => expect(teamPoints(votes(1, 1, 0), 1)).toBe(1.3));
  it('counts a tie for most popular', () => expect(teamPoints(votes(1, 0), 1)).toBe(1));
  it('gives nothing when the right answer is outvoted', () => expect(teamPoints(votes(0, 0, 1), 1)).toBe(0));
  it('gives nothing without votes', () => expect(teamPoints([], 1)).toBe(0));
});

describe('countdown', () => {
  it('counts to the next New Year, and celebrates it for two days', () => {
    expect(newYearFor(new Date(2026, 11, 31, 23, 59))).toBe(2027);
    expect(newYearFor(new Date(2027, 0, 1, 0, 0))).toBe(2027);
    expect(newYearFor(new Date(2027, 0, 3))).toBe(2028);
  });
  it('formats the time left', () => {
    expect(clock(3661)).toBe('1:01:01');
    expect(clock(61)).toBe('1:01');
    expect(clock(60)).toBe('60');
    expect(clock(9, true)).toBe('0:00:09');
  });
});
