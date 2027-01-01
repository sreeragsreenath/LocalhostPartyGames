/** The 60-second games: Dumb charades and Don't say it. */
import { CHARADES } from '../data/charades.ts';
import { WORDS } from '../data/words.ts';
import type { RoundAction, TeamIndex } from '../shared/protocol.ts';
import { tone } from './audio.ts';
import { $, esc, hit } from './dom.ts';
import { celebrate } from './effects.ts';
import { gameById, type RoundGame } from './games.ts';
import { showHub } from './hub.ts';
import { phonesInPlay, push, votingIsOn } from './link.ts';
import { round1, shuffle, teamPoints } from './logic.ts';
import { runtime } from './runtime.ts';
import { drawBar, show } from './screens.ts';
import {
  addPlayerPoints,
  addTeamPoints,
  cardDone,
  nextCard,
  other,
  playerUp,
  save,
  state,
  teamClass,
  teamName,
  upName,
} from './state.ts';
import { secondsLeft } from './voting.ts';

const ROUND_MS = 60_000;

type Filter = 'all' | 'B' | 'H' | 'A';
const FILTERS: [Filter, string][] = [
  ['all', 'Everything'],
  ['B', 'Bollywood'],
  ['H', 'Hollywood'],
  ['A', 'Actions'],
];

interface Round {
  game: RoundGame;
  phase: 'ready' | 'run' | 'end';
  team: TeamIndex;
  endsAt: number;
  cardId: number;
  word: string;
  banned: string[];
  guessed: string[];
  points: number;
  buzzes: number;
  /** Set when the card shows on the performer's phone. */
  performer: string | null;
}

/** Teammates vote on what the card is. A split vote earns part of the point. */
interface Guess {
  cardId: number;
  options: string[];
  correct: number;
  choices: Map<string, number>;
  everyoneInSince: number;
}

let round: Round | null = null;
let guess: Guess | null = null;
let filter: Filter = 'all';
let lastCardId = 0;
let timer: ReturnType<typeof setInterval> | undefined;

export const stopTimer = () => clearInterval(timer);
export const currentRound = (): Round | null => (runtime.view === 'round' ? round : null);
export const currentGuess = (): Guess | null => guess;
export const roundIsRunning = (): boolean => {
  const current = currentRound();
  return current?.phase === 'run' && current.endsAt > Date.now();
};
export const roundEndsAt = (): number => round?.endsAt ?? 0;

export const guessers = () => {
  const current = round;
  return current?.performer ? phonesInPlay(current.team).filter((phone) => phone.name !== current.performer) : [];
};

/** Shows who is up next, before the clock starts. */
export function prepareRound(game: RoundGame) {
  const team = state.turn;
  const { players } = state.teams[team];
  const withPhone = votingIsOn() ? phonesInPlay(team).map((phone) => phone.name) : [];
  const upHasPhone = () => withPhone.includes(playerUp(team)?.name ?? '');
  // Skip to someone with a phone, so the card can stay secret.
  if (withPhone.length) for (let i = 0; i < players.length && !upHasPhone(); i++) state.teams[team].turns++;

  guess = null;
  round = {
    game,
    phase: 'ready',
    team,
    endsAt: 0,
    cardId: 0,
    word: '',
    banned: [],
    guessed: [],
    points: 0,
    buzzes: 0,
    performer: upHasPhone() ? upName(team) : null,
  };
  show('round');
  $('rt').textContent = gameById(game).name;
  $('rc').className = teamClass(team);
  $('dk').innerHTML =
    game === 'act'
      ? FILTERS.map(
          ([id, label]) => `<button class="chip ${id === filter ? 'on' : ''}" data-filter="${id}">${label}</button>`,
        ).join('')
      : '';

  const up = upName(team);
  const ours = teamName(team);
  const theirs = teamName(other(team));
  const acting = game === 'act';
  const text = round.performer
    ? acting
      ? `The card is on ${up}'s phone. ${ours} votes on their phones. No talking, no sounds.`
      : `The word is on ${up}'s phone. ${ours} votes on their phones. ${theirs} can see the word and can buzz. Each buzz costs 1 point.`
    : acting
      ? `Hold the screen so only you can see it. ${ours} guesses. No talking, no sounds, no mouthing words.`
      : `${ours} guesses. Someone from ${theirs} looks over your shoulder and taps Buzz if you say a banned word. Each buzz costs 1 point.`;
  $('rc').innerHTML = `<h2>${esc(up)} ${acting ? 'acts' : 'describes'}</h2><p>${esc(text)}</p>`;
  $('rb').innerHTML = '<button data-press="go">Start 60 seconds</button>';
}

const charades = () => CHARADES.filter((card) => filter === 'all' || card.category === filter);

function drawCard() {
  if (!round) return;
  const acting = round.game === 'act';
  const key = acting ? `act:${filter}` : 'taboo';
  const cards = charades();
  const index = nextCard(key, acting ? cards.length : WORDS.length);
  cardDone(key);
  save();
  round.cardId = ++lastCardId;
  round.word = (acting ? cards[index]?.title : WORDS[index]?.word) ?? '';
  round.banned = acting ? [] : (WORDS[index]?.banned ?? []);

  const secret = round.performer !== null;
  const title = secret ? `${round.performer} is ${acting ? 'acting' : 'describing'}` : round.word;
  const banned =
    !secret && round.banned.length
      ? `<div class="ban">${round.banned.map((word) => `<span>${esc(word)}</span>`).join('')}</div>`
      : '';
  $('rc').innerHTML =
    `<span class="d" id="tm">${secondsLeft(round.endsAt)}</span><h2>${esc(title)}</h2>${banned}<p>${round.points} so far</p>`;
  openGuess();
  push();
}

function openGuess() {
  guess = null;
  if (!round || !guessers().length) return;
  const { word } = round;
  const pool = round.game === 'act' ? sameCategory(word) : WORDS.map((card) => card.word);
  const wrong = shuffle(pool.filter((option) => option !== word)).slice(0, 3);
  const options = shuffle([word, ...wrong]);
  guess = {
    cardId: round.cardId,
    options,
    correct: options.indexOf(word),
    choices: new Map(),
    everyoneInSince: 0,
  };
}

/** Other charades cards of the same kind, so the vote is not too easy. */
function sameCategory(title: string): string[] {
  const category = CHARADES.find((card) => card.title === title)?.category;
  return CHARADES.filter((card) => card.category === category).map((card) => card.title);
}

export function castGuess(name: string, cardId: number, choice: number) {
  if (roundIsRunning() && guess?.cardId === cardId && guess.options[choice] !== undefined) {
    guess.choices.set(name, choice);
  }
}

/** Moves to the next card once every guesser has voted. */
export function checkGuess() {
  const open = guess;
  if (!round || !open || !roundIsRunning()) return;
  const voters = guessers();
  const choices = voters.map((voter) => open.choices.get(voter.name)).filter((choice) => choice !== undefined);
  if (!voters.length || choices.length < voters.length) {
    open.everyoneInSince = 0;
    return;
  }
  open.everyoneInSince ||= Date.now();
  if (Date.now() - open.everyoneInSince < 600) return;
  const points = teamPoints(
    choices.map((choice) => ({ choice, points: 1 })),
    open.correct,
  );
  if (points) {
    round.points = round1(round.points + points);
    round.guessed.push(round.word + (points < 1 ? ` (${points})` : ''));
    tone([659, 988], 0.08);
  } else {
    tone([200, 150], 0.15, 'sawtooth');
  }
  drawCard();
}

export function renamePerformer(from: string, to: string) {
  if (round?.performer === from) round.performer = to;
  const choice = guess?.choices.get(from);
  if (guess && choice !== undefined && from !== to) {
    guess.choices.delete(from);
    guess.choices.set(to, choice);
  }
}

function startClock() {
  if (!round) return;
  round.phase = 'run';
  round.endsAt = Date.now() + ROUND_MS;
  $('dk').innerHTML = '';
  $('rb').innerHTML =
    `<button class="ok" data-press="ok">Got it</button><button data-press="skip">Skip</button>${round.game === 'taboo' ? '<button class="bz" data-press="buzz">Buzz!</button>' : ''}`;
  drawCard();
  let last = 60;
  timer = setInterval(() => {
    const seconds = secondsLeft(roundEndsAt());
    if (seconds <= 0) return endRound();
    if (seconds === last) return;
    last = seconds;
    $('tm').textContent = String(seconds);
    if (seconds > 10) return;
    $('rc').classList.add('low');
    tone([seconds <= 3 ? 880 : 660], 0.07, 'square');
  }, 200);
}

/** A button on the TV or on a phone. */
export function press(action: RoundAction) {
  if (!round || runtime.busy) return;
  if (action === 'go') {
    if (round.phase === 'ready') startClock();
    return;
  }
  if (!roundIsRunning()) return;
  if (action === 'ok') {
    round.points = round1(round.points + 1);
    round.guessed.push(round.word);
    tone([659, 988], 0.08);
  }
  if (action === 'buzz') {
    round.buzzes++;
    tone([140], 0.4, 'sawtooth');
  }
  drawCard();
}

export function endRound() {
  stopTimer();
  if (round?.phase !== 'run') return;
  round.phase = 'end';
  guess = null;
  const { team, game, guessed, buzzes } = round;
  const points = round1(Math.max(0, round.points - buzzes));
  const player = playerUp(team);
  const name = upName(team);
  if (points) {
    addTeamPoints(team, points, game);
    if (player) addPlayerPoints(player, points, game);
  }
  state.teams[team].turns++;
  state.turn = other(team);
  save();
  runtime.side = team;
  drawBar(team);
  $('rc').classList.remove('low');
  const summary = guessed.length ? `Guessed: ${guessed.join(', ')}.` : 'No cards guessed.';
  const buzzed = buzzes ? ` Buzzed ${buzzes} time${buzzes > 1 ? 's' : ''}.` : '';
  $('rc').innerHTML = `<h2>+${points} for ${esc(name)}</h2><p>${esc(summary + buzzed)}</p>`;
  $('rb').innerHTML =
    `<button data-press="next">${esc(teamName(other(team)))}'s turn</button><button class="q" data-press="hub">All games</button>`;
  celebrate(points > 0);
}

export function setUpRound() {
  $('dk').onclick = (event) => {
    const button = hit(event, '[data-filter]');
    if (!button) return;
    filter = button.dataset.filter as Filter;
    prepareRound('act');
  };
  $('rb').onclick = (event) => {
    const action = hit(event, '[data-press]')?.dataset.press;
    if (!action || runtime.busy || !round) return;
    if (action === 'next') prepareRound(round.game);
    else if (action === 'hub') showHub();
    else press(action as RoundAction);
  };
  $('rq').onclick = () => {
    if (!runtime.busy) showHub();
  };
}
