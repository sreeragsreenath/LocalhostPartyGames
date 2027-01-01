/** The phone page. It asks the server what to show, and sends back what the player taps. */
import './phone.css';
import type { PhoneMessage, PhoneScreen, PhoneState, RoundAction } from '../shared/protocol.ts';
import { drawnFace, selfie } from './face.ts';

type Child = Node | string | null;

const byId = (id: string) => document.getElementById(id) as HTMLElement;
const main = byId('m');
const filePicker = byId('f') as HTMLInputElement;

const store = {
  get(key: string): string {
    try {
      return localStorage.getItem(key) ?? '';
    } catch {
      return '';
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Private windows may refuse. The phone then only forgets the player on a refresh.
    }
  },
};

const id = store.get('pid') || `p${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
store.set('pid', id);
let name = store.get('pname');
let picture = store.get('ppic') || drawnFace();

let state: PhoneState | null = null;
/** Messages that have not reached the server yet. */
const outbox: PhoneMessage[] = [];
let sending = false;
let failures = 0;
let lastJoin = 0;
let lastFace = 0;
/** Set while the player changes their name. */
let renaming: { wanted: string } | null = null;
/** The player's own choice, shown at once instead of after the next reply. */
let choice: { key: string; value: number } | null = null;
let drawn = '';
let drawnKind = '';

/* Building the page */

function element(tag: string, className: string, ...children: Child[]): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children.filter((child) => child !== null));
  return node;
}

const heading = (text: string) => element('h1', '', text);
const paragraph = (text: string) => element('p', '', text);

function button(text: string, className: string, onClick?: () => void): HTMLElement {
  const node = element('button', className, text);
  if (onClick) node.onclick = onClick;
  return node;
}

/** The part that changes every second. It is updated without redrawing the rest. */
function timer(text: string, large = false): HTMLElement {
  const node = paragraph(text);
  node.id = 'left';
  if (large) node.style.fontSize = '34px';
  return node;
}

const buzz = (pattern: number | number[]) => navigator.vibrate?.(pattern);

/* Talking to the server */

function send(message: PhoneMessage) {
  outbox.push(message);
  poll();
}

async function poll() {
  if (sending) return;
  sending = true;
  let message = outbox.shift();
  // A phone that was in the game joins again by itself, for example after a refresh.
  if (!message && state?.name === null && name && !state.error && Date.now() - lastJoin > 3000) {
    lastJoin = Date.now();
    message = { type: 'join', name };
  }
  try {
    const response = await fetch(`/api/phone?id=${id}`, {
      method: 'POST',
      body: JSON.stringify(message ?? {}),
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) throw new Error(`The server answered ${response.status}`);
    const next = (await response.json()) as Partial<PhoneState>;
    // Before the TV page opens, the server has nothing to show.
    state = next.screen ? (next as PhoneState) : null;
    failures = 0;
  } catch {
    failures++;
    if (message) outbox.unshift(message);
  }
  sending = false;
  draw();
  if (outbox.length && !failures) setTimeout(poll, 30);
}

/* Name and picture */

const cleanName = (text: string) =>
  text
    .replace(/[\n,;<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function keepName(next: string) {
  name = next;
  store.set('pname', next);
}

function sendPicture() {
  lastFace = Date.now();
  send({ type: 'face', image: picture });
}

function setPicture(next: string) {
  picture = next;
  store.set('ppic', next);
  for (const image of document.querySelectorAll<HTMLImageElement>('.mypic')) image.src = next;
  if (state?.name) sendPicture();
}

filePicker.onchange = async () => {
  const file = filePicker.files?.[0];
  if (file) {
    try {
      setPicture(await selfie(file));
    } catch {
      main.append(paragraph('That picture did not open. Try another.'));
    }
  }
  filePicker.value = '';
};

function pictureBox(): HTMLElement {
  const image = element('img', 'pic mypic') as HTMLImageElement;
  image.src = picture;
  image.alt = 'Your picture';
  const buttons = element(
    'div',
    'two',
    button('Take a selfie', '', () => filePicker.click()),
    button('New face', '', () => setPicture(drawnFace())),
  );
  buttons.style.marginTop = '12px';
  return element('div', '', image, buttons);
}

function nameForm(error: string): Child[] {
  const input = element('input', '') as HTMLInputElement;
  input.maxLength = 16;
  input.placeholder = 'Your name';
  input.setAttribute('aria-label', 'Your name');
  input.value = name;
  input.autocomplete = 'off';
  const submit = () => {
    const wanted = cleanName(input.value);
    if (!wanted) return;
    if (renaming) renaming.wanted = wanted;
    else keepName(wanted);
    lastJoin = Date.now();
    if (state) state.error = '';
    send({ type: 'join', name: wanted });
  };
  input.onkeydown = (event) => {
    if (event.key === 'Enter') submit();
  };
  return [
    heading(renaming ? 'Change your name' : 'Join the party'),
    renaming ? null : pictureBox(),
    input,
    button(renaming ? 'Save' : 'Join', 'c', submit),
    renaming
      ? button('Cancel', '', () => {
          renaming = null;
          draw();
        })
      : null,
    error ? paragraph(error) : null,
  ];
}

/* Screens */

const act = (action: RoundAction, cardId: number) => () => send({ type: 'action', action, cardId });

/** Votes and guesses share their buttons: one tap picks, another tap changes it. */
function choices(
  options: string[],
  key: string,
  saved: number,
  toMessage: (value: number) => PhoneMessage,
  letters: boolean,
) {
  const picked = choice?.key === key ? choice.value : saved;
  return options.map((option, value) =>
    button(`${letters ? `${'ABCD'[value]}  ` : ''}${option}`, picked === value ? 'on' : '', () => {
      choice = { key, value };
      send(toMessage(value));
      draw();
    }),
  );
}

const points = (count: number) => `${count} point${count > 1 ? 's' : ''}`;

function timerText(screen: PhoneScreen): string {
  if (screen.kind === 'vote') return `${screen.secondsLeft}s left, ${points(screen.points)}`;
  return 'secondsLeft' in screen ? String(screen.secondsLeft) : '';
}

function screenContent(now: PhoneState): Child[] {
  const { screen } = now;
  switch (screen.kind) {
    case 'rules':
      return [
        heading(screen.title),
        element('ul', '', ...screen.rules.map((rule) => element('li', '', rule))),
        paragraph('Starting soon. Watch the TV.'),
      ];
    case 'vote': {
      const { questionId } = screen;
      const key = `vote-${questionId}`;
      const voted = screen.choice >= 0 || choice?.key === key;
      return [
        heading(screen.question),
        timer(timerText(screen)),
        ...choices(screen.options, key, screen.choice, (value) => ({ type: 'vote', questionId, choice: value }), true),
        paragraph(voted ? 'Locked in. Tap another to change it.' : 'Tap your answer'),
      ];
    }
    case 'result': {
      const right = screen.choice === screen.correct;
      return [
        heading(screen.choice < 0 ? 'You did not vote' : right ? `Right! +${screen.points} for you` : 'Not this time'),
        ...screen.options.map((option, i) => button(option, i === screen.correct ? 'yes' : 'bad')),
        paragraph(`Your team gets +${screen.teamPoints}`),
      ];
    }
    case 'ready':
      return [heading("You're up!"), paragraph(screen.text), button('Start 60 seconds', 'c', act('go', 0))];
    case 'card':
      return [
        timer(timerText(screen), true),
        heading(screen.word),
        ...screen.banned.map((word) => element('div', 'ban', word)),
        ...(screen.mine
          ? [
              screen.teamVotes
                ? paragraph('Your team is voting on their phones')
                : button('Got it', 'c grn', act('ok', screen.cardId)),
              button('Skip', 'c', act('skip', screen.cardId)),
            ]
          : [paragraph('If they say a banned word:'), button('Buzz!', 'c red', act('buzz', screen.cardId))]),
      ];
    case 'guess': {
      const { cardId } = screen;
      return [
        timer(timerText(screen), true),
        heading('What is it?'),
        ...choices(
          screen.options,
          `guess-${cardId}`,
          screen.choice,
          (value) => ({ type: 'guess', cardId, choice: value }),
          false,
        ),
        paragraph(`${screen.voted} of ${screen.voters} voted`),
      ];
    }
    case 'countdown': {
      const last = element('div', 'big', screen.secondsLeft <= 60 ? String(screen.secondsLeft) : '');
      if (screen.secondsLeft <= 60) last.id = 'left';
      return [heading(`Almost ${screen.year}!`), last];
    }
    case 'newYear':
      return [heading(`Happy New Year ${screen.year}!`), paragraph('Cheers, everyone!')];
    case 'wait': {
      const [a, b] = now.teamNames;
      const [scoreA, scoreB] = now.teamScores;
      const idle = now.team === null || screen.text === 'Look at the TV';
      return [
        heading(screen.text),
        ...(idle
          ? [
              pictureBox(),
              button('Change my name', '', () => {
                renaming = { wanted: '' };
                if (state) state.error = '';
                draw();
              }),
            ]
          : []),
        now.team === null ? null : paragraph(`${a} ${scoreA}, ${b} ${scoreB}`),
      ];
    }
  }
}

function drawHeader(now: PhoneState) {
  document.body.className = now.team === 0 ? 'A' : now.team === 1 ? 'B' : '';
  const title = byId('h1');
  const text = now.name ? now.name + (now.team === null ? '' : ` · ${now.teamNames[now.team]}`) : 'NYE Party Games';
  if (title.dataset.drawn !== text) {
    title.dataset.drawn = text;
    const image = element('img', 'mypic') as HTMLImageElement;
    image.src = picture;
    image.alt = '';
    title.replaceChildren(...(now.name ? [image] : []), text);
  }
  byId('h2').textContent = now.team === null ? '' : `You ${now.score} · Team ${now.teamScores[now.team]}`;
}

/** Everything that needs a redraw when it changes, which leaves out the clock. */
function fingerprint(now: PhoneState): string {
  const { name: player, team, teamNames, teamScores, screen } = now;
  const still: Record<string, unknown> = { ...screen };
  if (screen.kind === 'countdown') still.secondsLeft = screen.secondsLeft <= 60;
  else delete still.secondsLeft;
  if (screen.kind === 'vote') delete still.points;
  return JSON.stringify([player, team, teamNames, screen.kind === 'wait' ? teamScores : 0, still, choice]);
}

const VIBRATIONS: Partial<Record<PhoneScreen['kind'], number | number[]>> = {
  vote: 60,
  ready: 200,
  newYear: [80, 60, 80, 60, 300],
};

function draw() {
  if (failures > 4) {
    drawn = '';
    main.replaceChildren(
      heading('Lost the party'),
      paragraph('Check that you are on the same Wi-Fi as the TV computer.'),
    );
    return;
  }
  const now = state;
  if (!now) {
    if (drawn !== 'waiting') main.replaceChildren(paragraph('Waiting for the TV screen...'));
    drawn = 'waiting';
    return;
  }

  // Stop renaming once it worked, or when the game needs the player.
  const renamed = renaming?.wanted && now.name?.toLowerCase() === renaming.wanted.toLowerCase();
  if (now.screen.kind !== 'wait' || !now.name || renamed) renaming = null;
  if (now.name && !renaming && !outbox.length && name !== now.name) keepName(now.name);
  drawHeader(now);
  if (now.name && !now.hasFace && Date.now() - lastFace > 3000) sendPicture();

  const left = document.getElementById('left');
  const time = timerText(now.screen);
  if (left && time) left.textContent = time;

  const form = !now.name || renaming !== null;
  const next = form ? `form ${renaming !== null} ${now.error}` : fingerprint(now);
  if (next === drawn) return;
  drawn = next;
  main.replaceChildren(...(form ? nameForm(now.error) : screenContent(now)).filter((child) => child !== null));

  const kind = form ? 'form' : now.screen.kind;
  if (kind === drawnKind) return;
  drawnKind = kind;
  const { screen } = now;
  if (screen.kind === 'result' && !form) buzz(screen.choice === screen.correct ? [40, 60, 40] : 200);
  else if (!form && VIBRATIONS[screen.kind]) buzz(VIBRATIONS[screen.kind] as number);
}

setInterval(poll, 800);
poll();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) poll();
});
