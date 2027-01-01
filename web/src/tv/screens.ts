/** Switching between screens, the score bar and fitting everything to the TV. */
import type { TeamIndex } from '../shared/protocol.ts';
import { showBoard, showWinners } from './board.ts';
import { showCountdown, stopCountdown } from './countdown.ts';
import { $, all, esc } from './dom.ts';
import { showHub } from './hub.ts';
import { showCalendar, stopReveal } from './questions.ts';
import { stopTimer } from './round.ts';
import { runtime, type View } from './runtime.ts';
import { showStart } from './start.ts';
import { faceOf, state, TEAMS, teamClass, teamName, upName } from './state.ts';

const main = document.querySelector('main') as HTMLElement;
const tvShaped = matchMedia('(min-width:1000px) and (min-aspect-ratio:5/4)');

export const face = (name: string): string => {
  const image = faceOf(name);
  return image ? `<img class="av" src="${image}" alt="">` : '';
};

/** Shrinks the screen until nothing scrolls: first player lists (--g), then everything (--f). */
export function fitScreen() {
  const set = (name: string, value: number) => main.style.setProperty(name, String(value));
  const overflows = () => main.scrollHeight > main.clientHeight + 1;
  let scale = 1;
  let list = 1;
  set('--g', 1);
  set('--f', 1);
  if (!tvShaped.matches || !overflows()) return;
  set('--g', 0.55);
  while (overflows() && scale > 0.6) {
    scale *= 0.97;
    set('--f', scale);
  }
  set('--g', 1);
  while (overflows() && list > 0.55) {
    list = Math.max(0.55, list * 0.95);
    set('--g', list);
  }
}

export function drawBar(pop?: TeamIndex) {
  $('bar').innerHTML = TEAMS.map((team) => {
    const up = upName(team);
    return `<div class="${teamClass(team)} ${team === runtime.side ? 'on' : ''}"><span><b>${esc(teamName(team))}</b><small>${face(up)} Up: ${esc(up)}</small></span><span class="d ${pop === team ? 'pop' : ''}">${state.teams[team].score}</span></div>`;
  }).join('');
}

export function show(view: View) {
  stopTimer();
  stopReveal();
  runtime.view = view;
  for (const section of all('main > section')) section.hidden = section.id !== view;
  $('bar').hidden = view === 'start' || view === 'count';
  if (view !== 'count') {
    stopCountdown();
    if (location.hash === '#new-year') location.hash = 'games';
  }
  if (view !== 'play') runtime.side = state.turn;
  drawBar();
  scrollTo(0, 0);
  main.scrollTop = 0;
  fitScreen();
}

export function go(target: string) {
  if (runtime.busy) return;
  const screens: Record<string, () => void> = {
    start: showStart,
    hub: showHub,
    board: showBoard,
    win: showWinners,
    count: showCountdown,
    wall: showCalendar,
  };
  screens[target]?.();
}

export function setUpScreens() {
  new MutationObserver(fitScreen).observe(main, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['hidden'],
  });
  addEventListener('resize', fitScreen);
  document.fonts.ready.then(fitScreen);

  for (const button of all('[data-go]')) button.onclick = () => go(button.dataset.go ?? 'hub');
  $('bar').onclick = () => {
    if (runtime.view !== 'round') go('board');
  };

  for (const button of all('.fs')) {
    button.onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(() => {});
    };
  }
  document.addEventListener('fullscreenchange', () => {
    for (const button of all('.fs')) {
      button.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
    }
  });
}
