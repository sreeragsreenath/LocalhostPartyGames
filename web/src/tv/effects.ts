/** Celebrations, groans and confetti. */
import { tone } from './audio.ts';
import { $, calm } from './dom.ts';
import { pick } from './logic.ts';
import { runtime } from './runtime.ts';

/** Positions in fx/atlas.webp, which is 12 cells wide and 8 high. */
const CELLS = {
  balloon: 21,
  poop: 61,
  tomato: 73,
  monkey: 74,
  dancer: 75,
  man: 76,
  disco: 77,
  party: 78,
  cry: 79,
  clown: 80,
  clap: 81,
  popper: 82,
  sparkle: 83,
  trophy: 84,
} as const;
type Sprite = keyof typeof CELLS;

const COLUMNS = 12;
const ROWS = 8;
const layer = $('fx');
const main = document.querySelector('main') as HTMLElement;

export const atlasPosition = (cell: number): string =>
  `${((cell % COLUMNS) / (COLUMNS - 1)) * 100}% ${(Math.floor(cell / COLUMNS) / (ROWS - 1)) * 100}%`;
export const spritePosition = (sprite: Sprite): string => atlasPosition(CELLS[sprite]);
export const atlasCell = (cell: number, className = '', style = ''): string =>
  `<div class="e ${className}" style="background-position:${atlasPosition(cell)};${style}"></div>`;

const add = (sprite: Sprite, className: string, style = '') =>
  layer.insertAdjacentHTML('beforeend', atlasCell(CELLS[sprite], className, style));
const times = (count: number, action: (i: number) => void) => {
  for (let i = 0; i < count; i++) action(i);
};

const cheers = [
  () =>
    (['dancer', 'man', 'disco', 'party'] as const).forEach((sprite, i) => {
      add(sprite, 'dance', `left:${4 + i * 25}%;animation-delay:${i * 0.09}s,0s`);
    }),
  () =>
    times(14, (i) =>
      add(
        pick(['balloon', 'popper', 'sparkle', 'trophy'] as const),
        'float',
        `left:${i * 7}%;animation-delay:${Math.random() * 0.7}s;width:${80 + Math.random() * 80}px`,
      ),
    ),
  () => {
    add('party', 'peek');
    add('clap', 'dance', 'left:6%');
    add('clap', 'dance', 'right:6%');
  },
];

const groans = [
  () =>
    times(9, (i) =>
      add(
        'tomato',
        'fly',
        `left:${Math.random() * 82}%;top:${8 + Math.random() * 65}%;--dx:${Math.floor(Math.random() * 80 - 40)}vw;animation-delay:${i * 0.09}s`,
      ),
    ),
  () => add('monkey', 'peek'),
  () =>
    times(16, (i) =>
      add(
        pick(['cry', 'clown', 'poop'] as const),
        'pour',
        `left:${i * 6.2}%;animation-delay:${Math.random() * 0.5}s;width:${70 + Math.random() * 70}px`,
      ),
    ),
];

let cheerCount = 0;
let groanCount = 0;

export function celebrate(good: boolean) {
  runtime.busy = true;
  const banner = document.createElement('div');
  banner.className = `say d${good ? '' : ' bad'}`;
  banner.textContent = good
    ? pick(['Nailed it!', 'Boom!', 'Genius!', 'Too easy!', 'On fire!', 'Shabash!'])
    : pick(['Oh no!', 'Nope!', 'So close!', 'Ouch!', 'Plot twist!', 'Arre yaar!']);
  layer.replaceChildren(banner);
  if (good) {
    tone([523, 659, 784, 1047], 0.11);
    confetti(170);
    cheers[cheerCount++ % cheers.length]?.();
  } else {
    tone([311, 293, 277, 233], 0.24, 'sawtooth', 0.93);
    main.classList.add('shake');
    groans[groanCount++ % groans.length]?.();
  }
  setTimeout(
    () => {
      runtime.busy = false;
      for (const element of layer.querySelectorAll('.e,.say')) element.remove();
      main.classList.remove('shake');
    },
    calm ? 1200 : 2300,
  );
}

export function confetti(count: number) {
  if (calm) return;
  const canvas = document.createElement('canvas');
  layer.append(canvas);
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  const { width, height } = canvas;
  const context = canvas.getContext('2d') as CanvasRenderingContext2D;
  const colors = ['#e0115f', '#00798c', '#fff', '#ff7a1a', '#7b2ff7', '#1fbf5b'];
  const pieces = Array.from({ length: count }, (_, i) => ({
    x: i % 2 ? 0 : width,
    y: height * 0.75,
    vx: (i % 2 ? 1 : -1) * (3 + (Math.random() * width) / 70),
    vy: -8 - (Math.random() * height) / 50,
    angle: Math.random() * 6,
    size: 6 + Math.random() * 9,
    color: colors[i % colors.length] as string,
  }));
  let frames = 0;
  const frame = () => {
    context.clearRect(0, 0, width, height);
    for (const piece of pieces) {
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.vy += 0.38;
      piece.vx *= 0.985;
      piece.angle += 0.2;
      context.save();
      context.translate(piece.x, piece.y);
      context.rotate(piece.angle);
      context.fillStyle = piece.color;
      const thickness = piece.size * 0.6 * Math.abs(Math.cos(piece.angle)) + 1;
      context.fillRect(-piece.size / 2, -piece.size / 3, piece.size, thickness);
      context.restore();
    }
    if (++frames < 190 && canvas.isConnected) requestAnimationFrame(frame);
    else canvas.remove();
  };
  frame();
}
