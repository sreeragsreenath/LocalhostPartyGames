/** The start page: who is playing, team names and the shuffle. */

import type { TeamIndex } from '../shared/protocol.ts';
import { tone } from './audio.ts';
import { $, all, calm, esc, hit } from './dom.ts';
import { confetti } from './effects.ts';
import { showHub } from './hub.ts';
import { forgetPhones, onlineNames } from './link.ts';
import { pick, splitTeams } from './logic.ts';
import { runtime } from './runtime.ts';
import { drawBar, face, show } from './screens.ts';
import { allNames, hasTeams, other, removePlayer, save, seatOf, seatPlayer, state, TEAMS, teamClass } from './state.ts';

let teamsOutdated = false;

function drawTeams() {
  teamsOutdated = false;
  $('tf').innerHTML = TEAMS.map((index) => {
    const team = state.teams[index];
    const chips = team.players
      .map(
        ({ name }) =>
          `<span data-n="${esc(name.toLowerCase())}"><button type="button" class="pmv" data-move="${esc(name)}" title="Move to the other team">${face(name)}<span class="pn">${esc(name)}</span></button><button type="button" class="prm" data-remove="${esc(name)}" aria-label="Remove ${esc(name)}">×</button></span>`,
      )
      .join('');
    return `<fieldset class="${teamClass(index)}"><label for="n${index}">Team name</label><input class="tn" id="n${index}" data-team="${index}" maxlength="20" value="${esc(team.name)}"><div class="pls">${chips || '<span>Nobody yet</span>'}</div></fieldset>`;
  }).join('');
}

/** Redraws the teams, unless someone is typing a team name or the names are spinning. */
export function refreshTeams() {
  const typing = document.activeElement?.classList.contains('tn');
  if (runtime.view === 'start' && !runtime.shuffling && !typing) drawTeams();
  else teamsOutdated = true;
}

function drawWaiting() {
  const online = onlineNames();
  const html = allNames()
    .filter((name) => !seatOf(name))
    .map(
      (name) =>
        `<span class="${online.has(name.toLowerCase()) ? '' : 'off'}">${face(name)} ${esc(name)}<button type="button" class="q" data-remove="${esc(name)}" aria-label="Remove ${esc(name)}">×</button></span>`,
    )
    .join('');
  const box = $('ros');
  // Redrawing only on a change keeps a button from vanishing under the pointer.
  if (box.dataset.drawn !== html) {
    box.dataset.drawn = html;
    box.innerHTML = html;
  }
  for (const chip of all('#tf [data-n]')) chip.classList.toggle('off', !online.has(chip.dataset.n ?? ''));
}

export function refreshStart() {
  if (runtime.view !== 'start' || runtime.shuffling) return;
  drawWaiting();
  if (teamsOutdated) refreshTeams();
}

function drawInfo() {
  const count = allNames().length;
  const { shuffles } = state;
  drawWaiting();
  $('ni').textContent =
    count < 2
      ? 'Players appear here when they join on their phones. You need at least 2 to shuffle.'
      : `${count} players: teams of ${Math.ceil(count / 2)} and ${Math.floor(count / 2)}.${shuffles ? ` Shuffled ${shuffles} time${shuffles > 1 ? 's' : ''}.` : ''}`;
  $<HTMLButtonElement>('sh').disabled = count < 2;
  $('sh').textContent = shuffles ? 'Shuffle again' : 'Shuffle teams';
}

export function showStart() {
  drawTeams();
  drawInfo();
  show('start');
}

function dealTeams() {
  const names = allNames();
  const sides = splitTeams(
    names,
    state.teams.map((team) => team.players.map((player) => player.name)),
  );
  const scores = new Map(names.map((name) => [name, seatOf(name)?.player.score ?? 0]));
  for (const index of TEAMS) {
    state.teams[index].players = sides[index].map((name) => ({ name, score: scores.get(name) ?? 0 }));
    state.teams[index].turns = 0;
  }
  state.names = names;
  state.shuffles++;
  save();
}

function shuffleTeams() {
  const names = allNames();
  if (runtime.shuffling || names.length < 2) return;
  dealTeams();
  drawTeams();
  runtime.shuffling = true;
  $<HTMLButtonElement>('sh').disabled = true;
  $<HTMLButtonElement>('go').disabled = true;
  $('nb').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });

  const labels = all('#tf .pn');
  const finals = labels.map((label) => label.textContent);
  const steps = calm ? 1 : 16;
  let step = 0;
  const timer = setInterval(() => {
    step++;
    labels.forEach((label, i) => {
      const settled = step > steps - 6 + Math.floor((i / labels.length) * 6);
      label.textContent = settled ? (finals[i] ?? '') : pick(names);
      if (settled) label.parentElement?.classList.add('set');
    });
    tone([400 + step * 35], 0.05, 'square');
    if (step <= steps) return;
    clearInterval(timer);
    runtime.shuffling = false;
    $<HTMLButtonElement>('go').disabled = false;
    drawTeams();
    drawInfo();
    tone([523, 659, 784, 1047], 0.1);
    confetti(110);
  }, 90);
}

/** Adds someone who joined on a phone. Once there are teams, they go straight into the smaller one. */
export function enroll(name: string) {
  if (seatOf(name)) return;
  if (!allNames().some((known) => known.toLowerCase() === name.toLowerCase())) state.names.push(name);
  if (runtime.view !== 'start' || hasTeams()) seatPlayer(name);
  save();
  playersChanged();
}

export function playersChanged() {
  refreshTeams();
  if (runtime.view !== 'start') drawBar();
  else if (!runtime.shuffling) drawInfo();
}

function remove(name: string) {
  removePlayer(name);
  forgetPhones('You were taken off the list. Tap Join to come back.', name);
  drawTeams();
  drawInfo();
}

function switchTeam(name: string) {
  const seat = seatOf(name);
  if (!seat) return;
  const from = state.teams[seat.team];
  from.players = from.players.filter((player) => player !== seat.player);
  state.teams[other(seat.team)].players.push(seat.player);
  save();
  drawTeams();
  drawWaiting();
}

export function setUpStart() {
  $('sh').onclick = shuffleTeams;
  $('ros').onclick = (event) => {
    const button = hit(event, '[data-remove]');
    if (button && !runtime.shuffling) remove(button.dataset.remove ?? '');
  };
  $('tf').onclick = (event) => {
    if (runtime.shuffling) return;
    const button = hit(event, '[data-remove]');
    if (button) return remove(button.dataset.remove ?? '');
    const chip = hit(event, '[data-move]');
    if (chip) switchTeam(chip.dataset.move ?? '');
  };
  $('tf').oninput = (event) => {
    const input = event.target as HTMLInputElement;
    state.teams[Number(input.dataset.team) as TeamIndex].name = input.value;
    save();
  };
  $('go').onclick = () => {
    if (!hasTeams()) dealTeams();
    else for (const name of allNames()) if (!seatOf(name)) seatPlayer(name);
    state.started = true;
    save();
    tone([523, 659, 784], 0.12);
    showHub();
  };
}
