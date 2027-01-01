/** The link to the phones: who is connected, what they sent and what each one should show. */
import qrcode from 'qrcode-generator';
import type { Envelope, HostUpdate, PhoneMessage, PhoneScreen, PhoneState, TeamIndex } from '../shared/protocol.ts';
import { countdownMs, countdownYear } from './countdown.ts';
import { $, all, confirmTwice, esc } from './dom.ts';
import { gameById, rulesFor } from './games.ts';
import { currentIntro } from './hub.ts';
import { cleanName, sameName } from './logic.ts';
import { castGuess, currentGuess, currentRound, guessers, press, renamePerformer, roundIsRunning } from './round.ts';
import { runtime } from './runtime.ts';
import { face } from './screens.ts';
import { enroll, playersChanged, refreshStart, showStart } from './start.ts';
import {
  allNames,
  faceOf,
  renamePlayer,
  resetEverything,
  type Seat,
  save,
  seatOf,
  setFace,
  state,
  teamName,
} from './state.ts';
import { cancelVote, castVote, currentVote, renameVoter, secondsLeft } from './voting.ts';

const PHONES_STORE = 'localhost-party-games:phones';
const ONLINE_MS = 9000;

interface Phone {
  name: string;
  error: string;
  seen: number;
}

const phones = new Map<string, Phone>(loadPhones());
let firstPush = 0;
let lastReply = 0;
let pushing = false;
let address = '';

function loadPhones(): [string, Phone][] {
  try {
    const saved = JSON.parse(localStorage.getItem(PHONES_STORE) ?? '{}') as Record<string, string>;
    return Object.entries(saved).map(([id, name]) => [id, { name, error: '', seen: 0 }]);
  } catch {
    return [];
  }
}

function savePhones() {
  try {
    const named = [...phones].filter(([, phone]) => phone.name).map(([id, phone]) => [id, phone.name]);
    localStorage.setItem(PHONES_STORE, JSON.stringify(Object.fromEntries(named)));
  } catch {
    // Without storage, phones only have to join again after a refresh.
  }
}

const isOnline = (phone: Phone) => Date.now() - phone.seen < ONLINE_MS;
const joined = () => [...phones.values()].filter((phone) => phone.name && isOnline(phone));
export const onlineNames = (): Set<string> => new Set(joined().map((phone) => phone.name.toLowerCase()));

/** Connected phones whose player is on a team. */
export const phonesInPlay = (team?: TeamIndex): Phone[] =>
  joined().filter((phone) => {
    const seat = seatOf(phone.name);
    return seat && (team === undefined || seat.team === team);
  });

export const votingIsOn = (): boolean => state.phoneVoting && phonesInPlay().length > 0;

/** Sends one player, or everyone, back to the join form. */
export function forgetPhones(message: string, name?: string) {
  for (const phone of phones.values()) {
    if (name !== undefined && !sameName(phone.name, name)) continue;
    phone.name = '';
    phone.error = message;
  }
  savePhones();
}

/* Messages from phones */

function join(id: string, phone: Phone, wanted: string) {
  const name = cleanName(wanted);
  const before = phone.name;
  phone.error = '';
  if (!name || name === before) return;

  const holder = [...phones].find(([other, candidate]) => other !== id && sameName(candidate.name, name));
  if (holder && isOnline(holder[1])) {
    phone.error = 'That name is taken. Try another.';
    return;
  }
  if (holder) phones.delete(holder[0]);

  if (before) {
    if (!sameName(before, name) && allNames().some((known) => sameName(known, name))) {
      phone.error = 'That name is taken. Try another.';
      return;
    }
    renamePlayer(before, name);
    renameVoter(before, name);
    renamePerformer(before, name);
    phone.name = name;
    playersChanged();
  } else {
    phone.name = seatOf(name)?.player.name ?? name;
    enroll(phone.name);
  }
  savePhones();
}

function receive(id: string, message: Partial<PhoneMessage>) {
  const phone = phones.get(id) ?? { name: '', error: '', seen: 0 };
  phones.set(id, phone);
  phone.seen = Date.now();
  if (message.type === 'join') return join(id, phone, message.name ?? '');
  if (!phone.name) return;
  if (message.type === 'face') {
    if (setFace(phone.name, String(message.image ?? ''))) playersChanged();
    return;
  }

  const seat = seatOf(phone.name);
  if (!seat) return;
  if (message.type === 'vote') castVote(phone.name, seat.team, Number(message.questionId), Number(message.choice));

  const round = currentRound();
  if (!round?.performer) return;
  const performing = phone.name === round.performer;
  const ours = seat.team === round.team;
  if (message.type === 'guess' && ours && !performing) {
    castGuess(phone.name, Number(message.cardId), Number(message.choice));
  }
  if (message.type === 'action') {
    if (message.action === 'go' && performing && round.phase === 'ready') press('go');
    // A tap for a card that has already gone does not count.
    if (!roundIsRunning() || message.cardId !== round.cardId) return;
    if (message.action === 'skip' && performing) press('skip');
    if (message.action === 'ok' && performing && !currentGuess()) press('ok');
    if (message.action === 'buzz' && !ours && round.game === 'taboo') press('buzz');
  }
}

/* What each phone shows */

const wait = (text = 'Look at the TV'): PhoneScreen => ({ kind: 'wait', text });

function screenFor(phone: Phone, seat: Seat): PhoneScreen {
  const { view } = runtime;
  if (view === 'intro') {
    const game = currentIntro();
    return { kind: 'rules', title: gameById(game).name, rules: rulesFor(game, votingIsOn()) };
  }
  if (view === 'count') {
    const seconds = Math.ceil(countdownMs() / 1000);
    const year = countdownYear();
    return seconds > 0 ? { kind: 'countdown', secondsLeft: seconds, year } : { kind: 'newYear', year };
  }

  const vote = currentVote();
  if (vote) {
    const ballot = vote.ballots.get(phone.name);
    const choice = ballot?.choice ?? -1;
    if (vote.done) {
      return {
        kind: 'result',
        options: vote.options,
        correct: vote.correct,
        choice,
        teamPoints: vote.teamPoints[seat.team],
        points: ballot && choice === vote.correct ? ballot.points : 0,
      };
    }
    return {
      kind: 'vote',
      questionId: vote.id,
      question: vote.question.text,
      options: vote.options,
      choice,
      secondsLeft: secondsLeft(vote.endsAt),
      points: vote.question.points(),
    };
  }

  const round = currentRound();
  if (round?.performer) return roundScreen(phone, seat);

  if (view === 'win') {
    const [a, b] = state.teams.map((team) => team.score) as [number, number];
    if (a === b) return wait("It's a tie!");
    return wait((a > b ? 0 : 1) === seat.team ? 'You won!' : 'So close. Rematch?');
  }
  return wait();
}

function roundScreen(phone: Phone, seat: Seat): PhoneScreen {
  const round = currentRound();
  if (!round) return wait();
  const performing = phone.name === round.performer;
  const ours = seat.team === round.team;
  const taboo = round.game === 'taboo';
  if (round.phase === 'ready') {
    if (performing) {
      const text = taboo ? "You are describing. Don't say the banned words." : 'You are acting. No talking!';
      return { kind: 'ready', text };
    }
    return wait(
      ours ? `Get ready to guess. ${round.performer} is up.` : `${round.performer} is up for the other team.`,
    );
  }
  if (!roundIsRunning()) return wait();

  const guess = currentGuess();
  const seconds = secondsLeft(round.endsAt);
  if (performing || (taboo && !ours)) {
    return {
      kind: 'card',
      cardId: round.cardId,
      word: round.word,
      banned: round.banned,
      secondsLeft: seconds,
      mine: performing,
      teamVotes: guess !== null,
    };
  }
  if (guess && ours) {
    return {
      kind: 'guess',
      cardId: guess.cardId,
      options: guess.options,
      choice: guess.choices.get(phone.name) ?? -1,
      secondsLeft: seconds,
      voted: guess.choices.size,
      voters: guessers().length,
    };
  }
  return wait(ours ? 'Guess!' : 'Watch the other team sweat.');
}

function stateFor(phone: Phone | null): PhoneState {
  const base: PhoneState = {
    name: phone?.name || null,
    error: phone?.error ?? '',
    hasFace: !!phone?.name && !!faceOf(phone.name),
    team: null,
    score: 0,
    teamNames: [teamName(0), teamName(1)],
    teamScores: [state.teams[0].score, state.teams[1].score],
    screen: wait(),
  };
  if (!phone?.name) return base;
  const seat = seatOf(phone.name);
  if (!seat) return { ...base, screen: wait("You're in! Teams are about to be shuffled.") };
  return { ...base, team: seat.team, score: seat.player.score, screen: screenFor(phone, seat) };
}

/** Sends every phone its state, and handles what the phones sent since last time. */
export async function push() {
  if (pushing) return;
  pushing = true;
  firstPush ||= Date.now();
  try {
    const update: HostUpdate = { everyone: stateFor(null), phones: {} };
    for (const [id, phone] of phones) {
      // Known players are included even before they are heard from, so a refresh of the TV goes unnoticed.
      if (phone.name || phone.error || Date.now() - phone.seen < 60_000) update.phones[id] = stateFor(phone);
    }
    const response = await fetch('/api/host', { method: 'POST', body: JSON.stringify(update) });
    if (!response.ok) throw new Error(`The server answered ${response.status}`);
    const envelopes = (await response.json()) as Envelope[];
    lastReply = Date.now();
    for (const { id, message } of envelopes) receive(id, message);
  } catch {
    // The join panel says so when the server stays away.
  } finally {
    pushing = false;
  }
}

/* The join panel */

function drawPanel() {
  const list = joined();
  const lost = firstPush > 0 && Date.now() - lastReply > 5000 && Date.now() - firstPush > 5000;
  for (const line of all('.jwho')) {
    let html = 'Nobody has joined yet.';
    if (lost) html = 'The server has stopped. Start it again on this computer.';
    else if (line.closest('#start')) html = `${list.length} phone${list.length === 1 ? '' : 's'} connected`;
    else if (list.length > 10) html = `${list.length} phones connected`;
    else if (list.length) {
      const names = list.map(({ name }) => `<span style="white-space:nowrap">${face(name)} ${esc(name)}</span>`);
      html = `${list.length} joined: ${names.join(', ')}`;
    }
    if (line.dataset.drawn === html) continue;
    line.dataset.drawn = html;
    line.innerHTML = html;
  }
  for (const button of all('.jtog')) button.textContent = `Phone voting: ${state.phoneVoting ? 'on' : 'off'}`;
  refreshStart();
}

/** Shows the address and QR code, and updates them if the computer changes networks. */
async function checkAddress() {
  try {
    const response = await fetch('/api/address');
    const next = `http://${await response.text()}`;
    if (!response.ok || next === address) return;
    address = next;
  } catch {
    return;
  }
  const code = qrcode(0, 'M');
  code.addData(address);
  code.make();
  const svg = code.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
  for (const box of all('.jqr')) box.innerHTML = svg;
  for (const label of all('.jurl')) label.textContent = address;
}

export function setUpLink() {
  for (const box of all('.joinbox')) box.hidden = false;
  for (const button of all('.jtog')) {
    button.onclick = () => {
      state.phoneVoting = !state.phoneVoting;
      save();
      drawPanel();
    };
  }
  for (const button of all('.rsa')) {
    button.onclick = () => {
      if (runtime.shuffling) return;
      confirmTwice(button, 'Tap again to erase everything', () => {
        resetEverything();
        cancelVote();
        forgetPhones('New game! Tap Join to play.');
        $('fact').textContent = '';
        showStart();
        push();
      });
    };
  }
  checkAddress();
  setInterval(checkAddress, 10_000);
  setInterval(() => {
    push();
    drawPanel();
  }, 500);
}
