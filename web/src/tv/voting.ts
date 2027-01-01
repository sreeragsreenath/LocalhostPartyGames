/** Voting on phones: everyone answers, and each team plays its most popular pick. */
import type { TeamIndex } from '../shared/protocol.ts';
import { $, esc } from './dom.ts';
import { celebrate } from './effects.ts';
import { isReveal } from './games.ts';
import { phonesInPlay, push, votingIsOn } from './link.ts';
import { round1, teamPoints } from './logic.ts';
import { currentQuestion, finish, optionButtons, type Question } from './questions.ts';
import { runtime } from './runtime.ts';
import { drawBar, face } from './screens.ts';
import { addPlayerPoints, addTeamPoints, save, seatOf, TEAMS, teamClass, teamName } from './state.ts';

interface Ballot {
  choice: number;
  team: TeamIndex;
  /** What the question was worth when they voted. */
  points: number;
}

interface Vote {
  id: number;
  question: Question;
  options: string[];
  correct: number;
  ballots: Map<string, Ballot>;
  endsAt: number;
  everyoneInSince: number;
  done: boolean;
  teamPoints: [number, number];
}

/** Above this many votes, answers show a count for each team instead of names. */
const MAX_NAMES = 8;

let vote: Vote | null = null;
let lastId = Date.now() % 1_000_000;

export const cancelVote = () => {
  vote = null;
};

/** The vote for the question on screen, until the next question. */
export function currentVote(): Vote | null {
  return vote && runtime.view === 'play' && vote.question === currentQuestion() ? vote : null;
}

export const secondsLeft = (endsAt: number): number => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));

export function openVote(question: Question) {
  if (!votingIsOn()) return;
  const buttons = optionButtons();
  vote = {
    id: ++lastId,
    question,
    options: buttons.map((button) => button.lastElementChild?.textContent ?? ''),
    correct: buttons.findIndex((button) => button.dataset.right === 'true'),
    ballots: new Map(),
    endsAt: Date.now() + (isReveal(question.game) ? 32 : 25) * 1000,
    everyoneInSince: 0,
    done: false,
    teamPoints: [0, 0],
  };
  $('nx').hidden = false;
  $('nx').textContent = 'Reveal now';
  checkVote();
}

export function castVote(name: string, team: TeamIndex, questionId: number, choice: number) {
  const open = currentVote();
  if (!open || open.done || open.id !== questionId || open.options[choice] === undefined) return;
  open.ballots.set(name, { choice, team, points: open.question.points() });
}

export function renameVoter(from: string, to: string) {
  const ballot = vote?.ballots.get(from);
  if (!vote || !ballot || from === to) return;
  vote.ballots.delete(from);
  vote.ballots.set(to, ballot);
}

/** Updates the counter, and closes the vote when time is up or everyone is in. */
export function checkVote() {
  const open = currentVote();
  if (!open || open.done) return;
  const voters = phonesInPlay();
  const votes = voters.filter((voter) => open.ballots.has(voter.name)).length;
  const seconds = secondsLeft(open.endsAt);
  const points = open.question.points();
  $('who').style.setProperty('--t', 'var(--ink)');
  $('who').textContent =
    `Vote on your phone! ${votes} of ${voters.length} in, ${seconds}s, ${points} point${points > 1 ? 's' : ''}`;
  if (voters.length && votes >= voters.length) {
    // A short wait leaves time for a last change of mind.
    open.everyoneInSince ||= Date.now();
    if (Date.now() - open.everyoneInSince > 1500) return closeVote();
  } else {
    open.everyoneInSince = 0;
  }
  if (seconds <= 0) closeVote();
}

export function closeVote() {
  const open = currentVote();
  if (!open || open.done) return;
  open.done = true;
  const ballots = [...open.ballots].map(([name, ballot]) => ({ name, ...ballot }));
  const byTeam = (team: TeamIndex) => ballots.filter((ballot) => ballot.team === team);
  const { game } = open.question;

  open.teamPoints = [teamPoints(byTeam(0), open.correct), teamPoints(byTeam(1), open.correct)];
  for (const team of TEAMS) if (open.teamPoints[team]) addTeamPoints(team, open.teamPoints[team], game);
  for (const ballot of ballots) {
    const player = seatOf(ballot.name)?.player;
    if (player && ballot.choice === open.correct) addPlayerPoints(player, ballot.points, game);
  }

  const [a, b] = open.teamPoints;
  finish(a > b ? 'A' : b > a ? 'B' : a ? 'both' : 'none');
  $('cred').innerHTML = '';

  optionButtons().forEach((button, choice) => {
    const picks = ballots.filter((ballot) => ballot.choice === choice).sort((x, y) => x.team - y.team);
    const tags =
      ballots.length > MAX_NAMES
        ? TEAMS.map((team) => ({ team, count: picks.filter((ballot) => ballot.team === team).length }))
            .filter(({ count }) => count)
            .map(({ team, count }) => `<i class="${teamClass(team)}">${esc(teamName(team))} ${count}</i>`)
        : picks.map(({ name, team }) => `<i class="${teamClass(team)}">${face(name)} ${esc(name)}</i>`);
    button.insertAdjacentHTML('beforeend', `<span class="vt">${tags.join('')}</span>`);
  });

  const summary = document.createElement('b');
  summary.style.display = 'block';
  summary.textContent = TEAMS.map((team) => {
    const votes = byTeam(team);
    const right = votes.filter((ballot) => ballot.choice === open.correct).length;
    return votes.length
      ? `${teamName(team)}: ${right} of ${votes.length} right, +${open.teamPoints[team]}. `
      : `${teamName(team)}: no votes. `;
  }).join('');
  $('fact').prepend(summary);
  $('who').textContent = `${teamName(0)} +${a}, ${teamName(1)} +${b}`;
  drawBar(a > b ? 0 : b > a ? 1 : undefined);
  save();
  celebrate(round1(a + b) > 0);
  push();
}
