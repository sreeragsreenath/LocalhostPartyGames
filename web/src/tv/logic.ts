/** Rules that do not touch the page, so they can be unit tested. */

export const round1 = (value: number): number => Math.round(value * 10) / 10;

export const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)] as T;

/** Shuffles the list in place and returns it. */
export function shuffle<T>(list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j] as T, list[i] as T];
  }
  return list;
}

export const sameName = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

export function uniqueNames(names: string[]): string[] {
  const seen = new Set<string>();
  return names
    .map((name) => name.trim())
    .filter((name) => {
      const key = name.toLowerCase();
      if (!name || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export const cleanName = (name: unknown): string =>
  String(name ?? '')
    .replace(/[\n,;<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);

/** Splits the names in two, avoiding the teams that just played. An odd player goes to a random side. */
export function splitTeams(names: string[], previous: string[][] = []): [string[], string[]] {
  const key = (team: string[]) => [...team].sort().join('|');
  const old = new Set(previous.map(key));
  let teams: [string[], string[]] = [[], []];
  for (let attempt = 0; attempt < 30; attempt++) {
    const list = shuffle([...names]);
    const half = Math.random() < 0.5 ? Math.floor(list.length / 2) : Math.ceil(list.length / 2);
    teams = [list.slice(0, half), list.slice(half)];
    if (!old.has(key(teams[0])) && !old.has(key(teams[1]))) break;
  }
  return teams;
}

/**
 * A team plays its most popular answer. When that is the right one, the team earns the points
 * of everyone who picked it, shared over all its votes. A tie for most popular still counts.
 */
export function teamPoints(votes: { choice: number; points: number }[], correct: number): number {
  const counts = new Map<number, number>();
  for (const vote of votes) counts.set(vote.choice, (counts.get(vote.choice) ?? 0) + 1);
  const right = counts.get(correct) ?? 0;
  if (!right || right < Math.max(...counts.values())) return 0;
  const sum = votes.filter((vote) => vote.choice === correct).reduce((total, vote) => total + vote.points, 0);
  return round1(sum / votes.length);
}

/** The year being counted down to. On the first two days of January, it is the year that just began. */
export function newYearFor(now: Date): number {
  return now.getMonth() === 0 && now.getDate() <= 2 ? now.getFullYear() : now.getFullYear() + 1;
}

export function clock(totalSeconds: number, alwaysHours = false): string {
  const seconds = Math.max(0, totalSeconds);
  const two = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  if (hours > 0 || alwaysHours) return `${hours}:${two(minutes)}:${two(seconds % 60)}`;
  return seconds > 60 ? `${minutes}:${two(seconds % 60)}` : String(seconds);
}
