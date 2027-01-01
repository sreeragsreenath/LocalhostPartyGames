/** The New Year countdown. Midnight is taken from this computer's clock. */
import { tone } from './audio.ts';
import { $, calm } from './dom.ts';
import { confetti } from './effects.ts';
import { startFireworks, stopFireworks } from './fireworks.ts';
import { showHub } from './hub.ts';
import { clock, newYearFor } from './logic.ts';
import { endRound, roundIsRunning } from './round.ts';
import { runtime } from './runtime.ts';
import { show } from './screens.ts';
import { showStart } from './start.ts';
import { state } from './state.ts';

/** When the practice run ends, or 0. */
let practiceEnd = 0;
let openedItself = false;
let lastDrawn: number | null = null;

export const countdownYear = (): number => newYearFor(new Date());
const midnight = (): number => new Date(countdownYear(), 0, 1).getTime();
export const countdownMs = (): number => (practiceEnd || midnight()) - Date.now();

export function stopCountdown() {
  stopFireworks();
  practiceEnd = 0;
  lastDrawn = null;
}

export function showCountdown() {
  stopCountdown();
  show('count');
  tickCountdown();
  if (location.hash !== '#new-year') location.hash = 'new-year';
}

/** Runs ten times a second, on every screen. */
export function tickCountdown() {
  const year = countdownYear();
  const real = midnight() - Date.now();
  const greeting = `Happy New Year ${year}!`;
  const label = real <= 0 ? greeting : `New Year in ${clock(Math.ceil(real / 1000), true)}`;
  if ($('cb').textContent !== label) $('cb').textContent = label;

  // One minute before midnight, the countdown takes over the TV.
  if (!openedItself && real > 0 && real <= 60_000) {
    openedItself = true;
    if (roundIsRunning()) endRound();
    showCountdown();
    return;
  }

  const seconds = Math.ceil(countdownMs() / 1000);
  if (runtime.view !== 'count' || seconds === lastDrawn) return;
  const before = lastDrawn;
  lastDrawn = seconds;
  $('count').className = seconds <= 0 ? 'hny' : seconds <= 10 ? 'ten' : '';
  $('ct').hidden = seconds <= 60;

  if (seconds > 0) {
    $('cl').textContent = practiceEnd
      ? 'Practice run'
      : seconds <= 60
        ? 'Get your drinks ready'
        : `Seattle, ${year} starts in`;
    $('cn').textContent = clock(seconds);
    if (seconds > 10) return;
    if (!calm) {
      $('cn').animate(
        [
          { transform: 'scale(1.7)', opacity: 0.2 },
          { transform: 'none', opacity: 1 },
        ],
        {
          duration: 350,
          easing: 'ease-out',
        },
      );
    }
    tone([seconds <= 3 ? 880 : 587], 0.16, 'square');
    return;
  }

  $('cl').textContent = practiceEnd ? 'Practice run' : 'Cheers, everyone!';
  $('cn').textContent = greeting;
  if (before !== null && before > 0) {
    tone([523, 659, 784, 1047, 1319, 1047, 1319, 1568], 0.17);
    confetti(300);
  }
  startFireworks();
}

export function setUpCountdown() {
  addEventListener('hashchange', () => {
    const free = !runtime.busy && runtime.view !== 'round' && runtime.view !== 'count';
    if (location.hash === '#new-year' && free) showCountdown();
  });
  $('cx').onclick = () => (state.started ? showHub() : showStart());
  $('ct').onclick = () => {
    stopCountdown();
    practiceEnd = Date.now() + 10_900;
    tone([660], 0.08);
    tickCountdown();
  };
}
