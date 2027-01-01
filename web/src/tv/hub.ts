/** The game menu and the rules page before each game. */
import { CREDITS } from '../data/photos.ts';
import { $, esc, hit } from './dom.ts';
import { GAMES, type GameId, gameById, isRound, played, rulesFor } from './games.ts';
import { votingIsOn } from './link.ts';
import { dealQuestion, showCalendar } from './questions.ts';
import { prepareRound } from './round.ts';
import { show } from './screens.ts';
import { state, teamName } from './state.ts';

let introGame: GameId = 'quiz';
export const currentIntro = (): GameId => introGame;

export function showHub() {
  $('ht').innerHTML = `<b>${esc(teamName(state.turn))}</b> goes next`;
  $('gs').innerHTML = GAMES.map((game) => {
    const progress = game.size ? `${played(game.id)} of ${game.size} played` : 'Play as many rounds as you like';
    return `<button data-game="${game.id}"><img src="${game.image}" alt=""><div><span class="d">${game.name}</span>${game.about}<small>${progress}</small></div></button>`;
  }).join('');
  show('hub');
}

function showIntro(id: GameId) {
  introGame = id;
  const game = gameById(id);
  $<HTMLImageElement>('ii').src = game.image;
  $('it').textContent = game.name;
  $('il').innerHTML = rulesFor(id, votingIsOn())
    .map((rule) => `<li>${esc(rule)}</li>`)
    .join('');
  show('intro');
}

export function setUpHub() {
  $('gs').onclick = (event) => {
    const button = hit(event, '[data-game]');
    if (button) showIntro(button.dataset.game as GameId);
  };
  $('is').onclick = () => {
    if (introGame === 'quiz') showCalendar();
    else if (isRound(introGame)) prepareRound(introGame);
    else dealQuestion(introGame);
  };
  $('cd').innerHTML = Object.values(CREDITS)
    .map(({ author, license, url }) => {
      const title = decodeURIComponent(url.split('File:')[1] ?? '').replaceAll('_', ' ');
      return `<li><a href="${url}">${esc(title)}</a>, ${esc(author)}, ${esc(license)}</li>`;
    })
    .join('');
}
