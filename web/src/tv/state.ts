/** Everything that is saved in the browser: teams, scores, used questions and settings. */
import type { TeamIndex } from '../shared/protocol.ts';
import type { GameId } from './games.ts';
import { round1, sameName, shuffle, uniqueNames } from './logic.ts';

const STORE = 'localhost-party-games';

export interface Player {
  name: string;
  score: number;
}

export interface Team {
  name: string;
  players: Player[];
  score: number;
  /** Counts turns, so players take it in order. */
  turns: number;
}

interface Deck {
  played: number;
  order: number[];
}

export type QuizResult = 'A' | 'B' | 'both' | 'none';

export interface State {
  teams: [Team, Team];
  names: string[];
  quiz: Record<string, QuizResult>;
  decks: Record<string, Deck>;
  gamePoints: Partial<Record<GameId, [number, number]>>;
  playerPoints: Partial<Record<GameId, Record<string, number>>>;
  turn: TeamIndex;
  started: boolean;
  shuffles: number;
  faces: Record<string, string>;
  effects: boolean;
  music: 0 | 1 | 2;
  phoneVoting: boolean;
}

const DEFAULT_NAMES = ['Team Blue', 'Team Red'] as const;
export const TEAMS: readonly TeamIndex[] = [0, 1];
export const other = (team: TeamIndex): TeamIndex => (team === 0 ? 1 : 0);

const freshTeam = (name: string): Team => ({ name, players: [], score: 0, turns: 0 });

const freshState = (): State => ({
  teams: [freshTeam(DEFAULT_NAMES[0]), freshTeam(DEFAULT_NAMES[1])],
  names: [],
  quiz: {},
  decks: {},
  gamePoints: {},
  playerPoints: {},
  turn: 0,
  started: false,
  shuffles: 0,
  faces: {},
  effects: true,
  music: 2,
  phoneVoting: true,
});

function load(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? 'null') as (Partial<State> & { muted?: boolean }) | null;
    if (saved?.teams?.length === 2) {
      // Up to 0.2.0, one Mute button turned off both.
      const { muted, ...rest } = saved;
      return { ...freshState(), ...rest, ...(muted ? { music: 0, effects: false } : {}) };
    }
  } catch {
    // Unreadable data is the same as no data.
  }
  return freshState();
}

export let state = load();

export function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(state));
  } catch {
    // Private windows may refuse to store. The game still works until the page closes.
  }
}

/** Starts over, but keeps the sound and voting settings. */
export function resetEverything() {
  const { effects, music, phoneVoting } = state;
  state = { ...freshState(), effects, music, phoneVoting };
  save();
}

export function resetScores() {
  for (const team of state.teams) {
    team.score = 0;
    team.turns = 0;
    for (const player of team.players) player.score = 0;
  }
  Object.assign(state, { quiz: {}, decks: {}, gamePoints: {}, playerPoints: {}, turn: 0 });
  save();
}

/* Teams and players */

export const teamClass = (team: TeamIndex): 'A' | 'B' => (team ? 'B' : 'A');
export const teamName = (team: TeamIndex): string => state.teams[team].name || DEFAULT_NAMES[team];

/** The player whose turn it is, or undefined for a team without players. */
export function playerUp(team: TeamIndex): Player | undefined {
  const { players, turns } = state.teams[team];
  return players[turns % players.length];
}

export const upName = (team: TeamIndex): string => playerUp(team)?.name ?? 'Everyone';
export const hasTeams = (): boolean => state.teams.some((team) => team.players.length > 0);

export const allNames = (): string[] =>
  uniqueNames([...state.names, ...state.teams.flatMap((team) => team.players.map((player) => player.name))]);

export interface Seat {
  team: TeamIndex;
  player: Player;
}

export function seatOf(name: string): Seat | null {
  for (const team of TEAMS) {
    const player = state.teams[team].players.find((candidate) => sameName(candidate.name, name));
    if (player) return { team, player };
  }
  return null;
}

/** Puts a player in the smaller team. */
export function seatPlayer(name: string) {
  const [a, b] = state.teams;
  (b.players.length < a.players.length ? b : a).players.push({ name, score: 0 });
}

/* Points */

export function addPlayerPoints(player: Player, points: number, game: GameId) {
  player.score = round1(player.score + points);
  state.playerPoints[game] ??= {};
  const earned = state.playerPoints[game];
  earned[player.name] = round1((earned[player.name] ?? 0) + points);
}

export function addTeamPoints(team: TeamIndex, points: number, game: GameId) {
  state.teams[team].score = round1(state.teams[team].score + points);
  state.gamePoints[game] ??= [0, 0];
  const earned = state.gamePoints[game];
  earned[team] = round1(earned[team] + points);
}

/** Takes back the points of one game and makes its questions new again. */
export function resetGame(game: GameId) {
  const earned = state.gamePoints[game] ?? [0, 0];
  for (const team of TEAMS) state.teams[team].score = Math.max(0, round1(state.teams[team].score - earned[team]));
  for (const [name, points] of Object.entries(state.playerPoints[game] ?? {})) {
    const player = seatOf(name)?.player;
    if (player) player.score = Math.max(0, round1(player.score - points));
  }
  delete state.gamePoints[game];
  delete state.playerPoints[game];
  if (game === 'quiz') state.quiz = {};
  for (const key of Object.keys(state.decks)) {
    if (key === game || key.startsWith(`${game}:`)) delete state.decks[key];
  }
  save();
}

/* Decks: each game plays its cards in a random order, without repeats */

/** The next card. A finished or resized deck is shuffled again. */
export function nextCard(key: string, size: number): number {
  let deck = state.decks[key];
  if (!deck || deck.played >= size || deck.order.length !== size) {
    deck = { played: 0, order: shuffle(Array.from({ length: size }, (_, i) => i)) };
    state.decks[key] = deck;
  }
  return deck.order[deck.played] as number;
}

export const cardsPlayed = (key: string): number => state.decks[key]?.played ?? 0;

export function cardDone(key: string) {
  const deck = state.decks[key];
  if (deck) deck.played++;
}

/* Player pictures */

export const faceOf = (name: string): string | undefined => state.faces[name.trim().toLowerCase()];

export function setFace(name: string, image: string): boolean {
  if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]{100,20000}$/.test(image)) return false;
  const names = Object.keys(state.faces);
  if (names.length > 250) delete state.faces[names[0] as string];
  state.faces[name.trim().toLowerCase()] = image;
  save();
  return true;
}

const moveKey = <T>(record: Record<string, T> | undefined, from: string, to: string) => {
  if (!record || from === to || !(from in record)) return;
  record[to] = record[from] as T;
  delete record[from];
};

export function renamePlayer(from: string, to: string) {
  state.names = allNames().map((name) => (sameName(name, from) ? to : name));
  const player = seatOf(from)?.player;
  if (player) {
    for (const earned of Object.values(state.playerPoints)) moveKey(earned, player.name, to);
    player.name = to;
  }
  moveKey(state.faces, from.toLowerCase(), to.toLowerCase());
  save();
}

export function removePlayer(name: string) {
  state.names = allNames().filter((candidate) => !sameName(candidate, name));
  for (const team of state.teams) team.players = team.players.filter((player) => !sameName(player.name, name));
  save();
}
