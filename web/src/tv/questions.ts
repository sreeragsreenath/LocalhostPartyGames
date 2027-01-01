/** Every game with four answers: the quiz calendar, films, photos, quotes and pictures that clear up. */
import { FILMS } from '../data/films.ts';
import { HEADLINES } from '../data/headlines.ts';
import { ANIMALS, CREDITS, DISHES, PLACES } from '../data/photos.ts';
import { QUIZ } from '../data/quiz.ts';
import { QUOTES } from '../data/quotes.ts';
import type { PhotoClue, ZoomClue } from '../data/types.ts';
import { ZOOM } from '../data/zoom.ts';
import type { TeamIndex } from '../shared/protocol.ts';
import { tone } from './audio.ts';
import { $, all, esc, hit } from './dom.ts';
import { atlasCell, celebrate } from './effects.ts';
import { type GameId, gameById, isReveal, played, QUIZ_SIZE, type QuestionGame } from './games.ts';
import { showHub } from './hub.ts';
import { pick, shuffle } from './logic.ts';
import { runtime } from './runtime.ts';
import { drawBar, show } from './screens.ts';
import {
  addPlayerPoints,
  addTeamPoints,
  cardDone,
  cardsPlayed,
  nextCard,
  other,
  type Player,
  playerUp,
  type QuizResult,
  save,
  state,
  teamClass,
  teamName,
  upName,
} from './state.ts';
import { cancelVote, closeVote, currentVote, openVote } from './voting.ts';

export interface Question {
  game: GameId;
  heading: string;
  /** HTML for the picture side of the screen. */
  clue: string;
  text: string;
  /** The first option is the right one. */
  options: string[];
  keepOrder?: string[];
  fact: string;
  /** A photo to credit once the answer is shown. */
  photo?: string;
  points: () => number;
  canSteal: boolean;
  done: (result: QuizResult) => void;
  reveal?: () => void;
  nextLabel: () => string;
  next: () => void;
}

interface Asked extends Question {
  tries: number;
  over: boolean;
  firstTeam: TeamIndex;
}

let asked: Asked | null = null;
export const currentQuestion = (): Asked | null => asked;
export const optionButtons = (): HTMLButtonElement[] => all<HTMLButtonElement>('#ops button');

/* Asking and answering */

function ask(question: Question) {
  cancelVote();
  asked = { ...question, tries: 0, over: false, firstTeam: state.turn };
  runtime.side = state.turn;
  show('play');
  $('mt').textContent = question.heading;
  $('clue').innerHTML = question.clue;
  $('qt').textContent = question.text;
  $('fact').textContent = '';
  $('cred').innerHTML = '';
  $('nx').hidden = true;
  const right = question.options[0];
  $('ops').innerHTML = (question.keepOrder ?? shuffle([...question.options]))
    .map(
      (option, i) =>
        `<button data-right="${option === right}"><span class="d">${'ABCD'[i]}</span><span>${esc(option)}</span></button>`,
    )
    .join('');
  $('bk').textContent = question.game === 'quiz' ? 'Calendar' : 'All games';
  const points = question.points();
  say(`${upName(runtime.side)}, it's your turn for ${points} point${points > 1 ? 's' : ''}`);
  openVote(asked);
}

function say(text: string) {
  // While phones vote, this line belongs to the vote.
  if (currentVote()) return;
  $('who').style.removeProperty('--t');
  $('who').className = teamClass(runtime.side);
  $('who').textContent = text;
}

function answer(button: HTMLButtonElement) {
  const question = asked;
  if (!question || runtime.busy || question.over || button.disabled || currentVote()) return;
  const team = runtime.side;
  if (button.dataset.right === 'true') {
    const points = question.tries ? 1 : question.points();
    const player = playerUp(team);
    addTeamPoints(team, points, question.game);
    if (player) addPlayerPoints(player, points, question.game);
    finish(teamClass(team));
    offerCredit(team, points, question.game, player);
    drawBar(team);
    say(`${teamName(team)} +${points}`);
    celebrate(true);
    return;
  }
  button.disabled = true;
  button.classList.add('no');
  question.tries++;
  celebrate(false);
  if (question.tries === 1 && question.canSteal) {
    runtime.side = other(team);
    drawBar();
    say(`${teamName(runtime.side)} can steal for 1 point`);
    $('nx').hidden = false;
    $('nx').textContent = 'Pass, show the answer';
  } else {
    finish('none');
    drawBar();
    say(question.canSteal ? 'Nobody got it' : 'No points this time');
  }
}

/** Shows the right answer and passes the turn. */
export function finish(result: QuizResult) {
  const question = asked;
  if (!question) return;
  question.over = true;
  question.done(result);
  state.teams[question.firstTeam].turns++;
  state.turn = other(question.firstTeam);
  save();
  for (const button of optionButtons()) {
    button.disabled = true;
    if (button.dataset.right === 'true') button.classList.add('yes');
  }
  $('fact').textContent = question.fact;
  const credit = question.photo && CREDITS[question.photo];
  if (credit) {
    const line = document.createElement('small');
    line.textContent = ` Photo: ${credit.author}, ${credit.license}, Wikimedia Commons.`;
    $('fact').append(line);
  }
  question.reveal?.();
  $('nx').hidden = false;
  $('nx').textContent = question.nextLabel();
}

/** Lets the host give the points to the teammate who knew it. */
function offerCredit(team: TeamIndex, points: number, game: GameId, first: Player | undefined) {
  const { players } = state.teams[team];
  if (!first || players.length < 2) return;
  let credited = first;
  const draw = () => {
    const chips = players
      .map(
        (player, i) =>
          `<button class="chip ${player === credited ? 'on' : ''}" data-player="${i}" aria-pressed="${player === credited}">${esc(player.name)}</button>`,
      )
      .join('');
    $('cred').innerHTML = `<b>Who got it?</b><div class="row ${teamClass(team)}">${chips}</div>`;
  };
  draw();
  $('cred').onclick = (event) => {
    const player = players[Number(hit(event, '[data-player]')?.dataset.player)];
    if (!player) return;
    addPlayerPoints(credited, -points, game);
    credited = player;
    addPlayerPoints(credited, points, game);
    save();
    draw();
  };
}

/* The quiz calendar */

const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2026, i, 1).toLocaleString('en', { month: 'long' }));
/** Which question's picture stands for each month. */
const COVERS = [3, 1, 2, 0, 2, 0, 1, 3, 1, 3, 1, 1];
const DOTS: Record<QuizResult, string> = { A: 'A', B: 'B', both: 'T', none: 'n' };
const questionKey = (month: number, index: number) => `${month}-${index}`;
const questionsLeft = (month: number) =>
  (QUIZ[month] ?? []).filter((_, i) => !state.quiz[questionKey(month, i)]).length;

export function showCalendar() {
  const finished = played('quiz') === QUIZ_SIZE;
  $('wh').textContent = finished ? `All ${QUIZ_SIZE} done!` : `${teamName(state.turn)}, pick a month`;
  $('rnd').hidden = finished;
  $('cal').innerHTML = MONTHS.map((name, month) => {
    const questions = QUIZ[month] ?? [];
    const open = questionsLeft(month) > 0;
    const dots = questions
      .map((_, i) => {
        const result = state.quiz[questionKey(month, i)];
        return `<i class="${result ? DOTS[result] : ''}"></i>`;
      })
      .join('');
    return `<button data-month="${month}" class="${open ? '' : 'done'}" ${open ? '' : 'disabled'}><img src="/img/${questions[COVERS[month] ?? 0]?.image}.webp" alt=""><span><span class="d" style="padding:0">${name}</span><span class="dots" style="padding:0">${dots}</span></span></button>`;
  }).join('');
  show('wall');
}

function askMonth(month: number) {
  const questions = QUIZ[month] ?? [];
  const index = questions.findIndex((_, i) => !state.quiz[questionKey(month, i)]);
  const question = questions[index];
  if (!question) return showCalendar();
  ask({
    game: 'quiz',
    heading: `${MONTHS[month]}, question ${index + 1} of ${questions.length}`,
    clue: `<img src="/img/${question.image}.webp" alt="Picture clue">`,
    text: question.question,
    options: question.options,
    fact: question.fact,
    points: () => 2,
    canSteal: true,
    done: (result) => {
      state.quiz[questionKey(month, index)] = result;
    },
    nextLabel: () => (questionsLeft(month) ? 'Next question' : 'Back to the calendar'),
    next: () => (questionsLeft(month) ? askMonth(month) : showCalendar()),
  });
}

/* Card games */

const photoGame = (clue: PhotoClue) => ({
  clue: `<img src="/ph/${clue.photo}.webp" alt="Photo clue">`,
  options: clue.options,
  fact: clue.fact,
  photo: clue.photo,
});

export function dealQuestion(game: QuestionGame) {
  const size = gameById(game).size ?? 0;
  const card = nextCard(game, size);
  const shared = {
    game,
    heading: `${gameById(game).name}, ${cardsPlayed(game) + 1} of ${size}`,
    fact: '',
    points: () => 2,
    canSteal: true,
    done: () => cardDone(game),
    nextLabel: () => (cardsPlayed(game) >= size ? 'All done, back to games' : 'Next one'),
    next: () => (cardsPlayed(game) >= size ? showHub() : dealQuestion(game)),
  };

  if (game === 'films') {
    const film = FILMS[card];
    if (!film) return;
    const clue = `<div class="mv">${film.cells.map((cell) => atlasCell(cell)).join('')}</div>`;
    ask({ ...shared, clue, text: 'Which film is this?', options: film.options });
  } else if (game === 'fake') {
    const headline = HEADLINES[card];
    if (!headline) return;
    ask({
      ...shared,
      clue: `<div class="hl d">${esc(headline.text)}</div>`,
      text: 'Did this really happen in 2026?',
      options: headline.real ? ['True', 'Fake'] : ['Fake', 'True'],
      keepOrder: ['True', 'Fake'],
      fact: headline.fact,
      points: () => 1,
      canSteal: false,
    });
  } else if (game === 'said') {
    const quote = QUOTES[card];
    if (!quote) return;
    const clue = `<div class="hl d">“${esc(quote.text)}”</div>`;
    ask({ ...shared, clue, text: 'Who said it?', options: quote.options, fact: quote.fact });
  } else if (game === 'where') {
    const place = PLACES[card];
    if (place) ask({ ...shared, ...photoGame(place), text: 'Where is this?' });
  } else if (game === 'food') {
    const dish = DISHES[card];
    if (dish) ask({ ...shared, ...photoGame(dish), text: 'What is this dish?' });
  } else if (isReveal(game)) {
    askReveal(game, card, shared);
  }
}

/* Pictures that clear up, for fewer points each time */

const CANVAS = { width: 960, height: 600 };
/** How much of the picture shows when the question is worth 1, 2, 3, 4 and 5 points. */
const VISIBLE = [1, 0.72, 0.45, 0.26, 0.15];
const PIXELS = [0, 64, 34, 20, 12];
const SECONDS_PER_STEP = 6;
const SHEET_CELL = 640;
const SHEET_COLUMNS = 6;

const zoomSheet = new Image();
zoomSheet.src = '/fx/zsheet.webp';

let revealTimer: ReturnType<typeof setInterval> | undefined;
export const stopReveal = () => clearInterval(revealTimer);

const canvasContext = () => $('clue').querySelector('canvas')?.getContext('2d');

function drawZoom(clue: ZoomClue, worth: number) {
  const context = canvasContext();
  if (!context || !zoomSheet.naturalWidth) return;
  const size = SHEET_CELL * (VISIBLE[worth - 1] ?? 1);
  const from = (center: number) => Math.min(Math.max(center - size / 2, 0), SHEET_CELL - size);
  const column = clue.cell % SHEET_COLUMNS;
  const row = Math.floor(clue.cell / SHEET_COLUMNS);
  context.clearRect(0, 0, CANVAS.width, CANVAS.height);
  const x = column * SHEET_CELL + from(clue.x);
  const y = row * SHEET_CELL + from(clue.y);
  context.drawImage(zoomSheet, x, y, size, size, (CANVAS.width - CANVAS.height) / 2, 0, CANVAS.height, CANVAS.height);
}

function drawPixelated(image: HTMLImageElement, worth: number) {
  const context = canvasContext();
  if (!context || !image.naturalWidth) return;
  const columns = PIXELS[worth - 1];
  if (!columns) {
    context.imageSmoothingEnabled = true;
    context.drawImage(image, 0, 0, CANVAS.width, CANVAS.height);
    return;
  }
  const small = document.createElement('canvas');
  small.width = columns;
  small.height = Math.round((columns * CANVAS.height) / CANVAS.width);
  const smallContext = small.getContext('2d') as CanvasRenderingContext2D;
  smallContext.imageSmoothingQuality = 'high';
  smallContext.drawImage(image, 0, 0, small.width, small.height);
  context.imageSmoothingEnabled = false;
  context.drawImage(small, 0, 0, CANVAS.width, CANVAS.height);
}

type SharedFields = Omit<Question, 'clue' | 'text' | 'options'>;

function askReveal(game: QuestionGame, card: number, shared: SharedFields) {
  let worth = VISIBLE.length;
  let draw = () => {};
  const clue = `<canvas width="${CANVAS.width}" height="${CANVAS.height}" role="img" aria-label="Hidden picture"></canvas>`;
  const base = {
    ...shared,
    clue,
    points: () => worth,
    reveal: () => {
      stopReveal();
      worth = 1;
      draw();
    },
  };

  if (game === 'zoom') {
    const picture = ZOOM[card];
    if (!picture) return;
    draw = () => drawZoom(picture, worth);
    if (!zoomSheet.complete) zoomSheet.addEventListener('load', () => draw(), { once: true });
    ask({ ...base, text: 'What is it?', options: picture.options });
  } else {
    const animal = ANIMALS[card];
    if (!animal) return;
    const image = new Image();
    draw = () => drawPixelated(image, worth);
    image.onload = draw;
    image.src = `/ph/${animal.photo}.webp`;
    const { options, fact, photo } = animal;
    ask({ ...base, text: 'Which animal is this?', options, fact, photo });
  }

  draw();
  const question = asked;
  const announce = () => say(`${upName(runtime.side)}: ${worth} point${worth > 1 ? 's' : ''} now`);
  announce();
  let seconds = SECONDS_PER_STEP;
  revealTimer = setInterval(() => {
    if (runtime.busy || question?.over || question?.tries) return;
    if (--seconds > 0 || worth <= 1) return;
    worth--;
    seconds = SECONDS_PER_STEP;
    draw();
    tone([330], 0.09);
    announce();
  }, 1000);
}

export function setUpQuestions() {
  $('ops').onclick = (event) => {
    const button = hit(event, '[data-right]');
    if (button) answer(button as HTMLButtonElement);
  };
  $('nx').onclick = () => {
    const vote = currentVote();
    if (vote && !vote.done) return closeVote();
    if (runtime.busy || !asked) return;
    if (asked.over) return asked.next();
    finish('none');
    say('Nobody got it');
    drawBar();
  };
  $('bk').onclick = () => {
    if (runtime.busy) return;
    if (asked?.game === 'quiz') showCalendar();
    else showHub();
  };
  $('cal').onclick = (event) => {
    const button = hit(event, '[data-month]');
    if (button) askMonth(Number(button.dataset.month));
  };
  $('rnd').onclick = () => {
    const open = MONTHS.map((_, month) => month).filter(questionsLeft);
    if (open.length) askMonth(pick(open));
  };
}
