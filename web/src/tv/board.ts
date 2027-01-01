/** The scoreboard, the admin tools and the winners page. */
import type { TeamIndex } from '../shared/protocol.ts';
import { tone } from './audio.ts';
import { $, confirmTwice, esc, hit } from './dom.ts';
import { confetti, spritePosition } from './effects.ts';
import { GAMES, type GameId } from './games.ts';
import { newYearFor, round1 } from './logic.ts';
import { runtime } from './runtime.ts';
import { drawBar, face, show } from './screens.ts';
import { type Player, resetGame, resetScores, save, state, TEAMS, teamClass, teamName } from './state.ts';

const PASSWORD_STORE = 'localhost-party-games:admin';
let admin = false;

interface Ranked {
  team: TeamIndex;
  player: Player;
  index: number;
}

const ranking = (): Ranked[] =>
  TEAMS.flatMap((team) => state.teams[team].players.map((player, index) => ({ team, player, index }))).sort(
    (a, b) => b.player.score - a.player.score,
  );

export function showBoard() {
  const list = ranking();
  const best = Math.max(1, ...list.map(({ player }) => player.score));
  $('tt').innerHTML = TEAMS.map((team) => {
    const name = esc(teamName(team));
    const { score } = state.teams[team];
    const content = admin
      ? `<label for="ts${team}">${name}</label><input class="sc d" id="ts${team}" data-team="${team}" type="number" step="0.1" min="0" inputmode="decimal" value="${score}">`
      : `<span class="d">${score}</span>${name}`;
    return `<div class="${teamClass(team)}">${content}</div>`;
  }).join('');

  $('pl').style.setProperty('--c', String(admin || list.length < 13 ? 1 : list.length < 31 ? 2 : 3));
  $('pl').innerHTML = list
    .map(({ team, player, index }) => {
      const name = esc(player.name);
      const at = `data-team="${team}" data-player="${index}"`;
      const score = admin
        ? `<button class="q" ${at} data-step="-1" aria-label="Take a point from ${name}">−</button><input class="sc d" ${at} type="number" step="0.1" min="0" inputmode="decimal" aria-label="Score for ${name}" value="${player.score}"><button class="q" ${at} data-step="1" aria-label="Give a point to ${name}">+</button>`
        : `<span class="d">${player.score}</span>`;
      return `<div class="pr ${teamClass(team)}"><b>${face(player.name)} ${name}</b><i style="width:${(Math.max(0, player.score) / best) * 100}%"></i><span>${score}</span></div>`;
    })
    .join('');

  $('gg').innerHTML = GAMES.map(({ id, name }) => {
    const [a, b] = state.gamePoints[id] ?? [0, 0];
    const reset = admin ? `<button class="q" data-reset="${id}">Reset</button>` : '';
    return `<span>${name}</span><b class="A">${a}</b><b class="B">${b}</b>${reset}`;
  }).join('');
  $('gg').classList.toggle('ad', admin);
  $('ain').hidden = admin;
  $('aon').hidden = !admin;
  $('ah').hidden = !admin;
  if (runtime.view === 'board') drawBar();
  else show('board');
}

/** A light lock to stop party mischief, not real security. The first password typed is saved. */
function hash(text: string): string {
  let value = 5381;
  for (const char of text) value = ((value * 33) ^ char.charCodeAt(0)) >>> 0;
  return String(value);
}

function unlock(password: string) {
  if (!password) return;
  const saved = localStorage.getItem(PASSWORD_STORE);
  if (saved && saved !== hash(password)) {
    $('am').textContent = 'Wrong password. Try again.';
    return;
  }
  if (!saved) localStorage.setItem(PASSWORD_STORE, hash(password));
  $('am').textContent = '';
  admin = true;
  showBoard();
}

function playerAt(element: HTMLElement): { team: TeamIndex; player: Player } | null {
  const team = Number(element.dataset.team) as TeamIndex;
  const player = state.teams[team]?.players[Number(element.dataset.player)];
  return player ? { team, player } : null;
}

/** Changing a player's score moves the team score by the same amount. */
function setPlayerScore(element: HTMLElement, score: (now: number) => number) {
  const found = playerAt(element);
  if (!found) return;
  const { team, player } = found;
  const next = round1(Math.max(0, score(player.score)));
  state.teams[team].score = Math.max(0, round1(state.teams[team].score + next - player.score));
  player.score = next;
  save();
  showBoard();
}

function typedScore(input: HTMLInputElement): number | null {
  const value = Number.parseFloat(input.value);
  return Number.isFinite(value) && value >= 0 && value < 100_000 ? round1(value) : null;
}

export function showWinners() {
  const [a, b] = state.teams.map((team) => team.score) as [number, number];
  const winner = a === b ? null : a > b ? 0 : 1;
  const list = ranking();
  const best = list[0]?.player.score ?? 0;
  const top = list.filter(({ player }) => player.score === best);
  const now = new Date();
  const year = newYearFor(now);
  const festive = year === now.getFullYear() || (now.getMonth() === 11 && now.getDate() === 31);

  $('wi').style.backgroundPosition = spritePosition('trophy');
  $('wt').textContent = winner === null ? "It's a tie!" : `${teamName(winner)} wins!`;
  $('wt').style.color = winner === null ? '' : `var(--${winner ? 'tb' : 'ta'})`;
  $('wp').textContent = `${Math.max(a, b)} to ${Math.min(a, b)}.${festive ? ` Happy New Year ${year}!` : ''}`;
  const names = top
    .slice(0, 6)
    .map(({ team, player }) => `${face(player.name)} ${esc(player.name)} (${esc(teamName(team))})`)
    .join(', ');
  const more = top.length > 6 ? ` and ${top.length - 6} more` : '';
  $('wm').innerHTML =
    best > 0 ? `<b>${top.length > 1 ? 'Players' : 'Player'} of the night: ${names}${more} with ${best} points</b>` : '';
  show('win');
  if (a + b) {
    confetti(260);
    tone([523, 659, 784, 1047, 784, 1047], 0.16);
  }
}

export function setUpBoard() {
  $('af').onsubmit = (event) => {
    event.preventDefault();
    const input = $<HTMLInputElement>('ap');
    const password = input.value.trim();
    input.value = '';
    unlock(password);
  };
  $('ag').onclick = () => {
    if (runtime.busy) return;
    showBoard();
    $(admin ? 'aon' : 'ain').scrollIntoView({ block: 'center' });
    if (!admin) $('ap').focus();
  };
  $('al').onclick = () => {
    admin = false;
    showBoard();
  };
  $('pl').onclick = (event) => {
    const button = hit(event, '[data-step]');
    if (button && admin) setPlayerScore(button, (now) => now + Number(button.dataset.step));
  };
  $('pl').onchange = (event) => {
    const input = event.target as HTMLInputElement;
    if (admin) setPlayerScore(input, (now) => typedScore(input) ?? now);
  };
  $('tt').onchange = (event) => {
    const input = event.target as HTMLInputElement;
    const score = typedScore(input);
    if (!admin) return;
    if (score !== null) state.teams[Number(input.dataset.team) as TeamIndex].score = score;
    save();
    showBoard();
  };
  $('gg').onclick = (event) => {
    const button = hit(event, '[data-reset]');
    if (!button || !admin) return;
    confirmTwice(button, 'Sure?', () => {
      resetGame(button.dataset.reset as GameId);
      showBoard();
    });
  };
  $('rst').onclick = () => {
    if (!admin) return;
    confirmTwice($('rst'), 'Tap again to erase everything', () => {
      resetScores();
      showBoard();
    });
  };
}
