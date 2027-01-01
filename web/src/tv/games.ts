/** The ten games and how each one is explained. */
import { FILMS } from '../data/films.ts';
import { HEADLINES } from '../data/headlines.ts';
import { ANIMALS, DISHES, PLACES } from '../data/photos.ts';
import { QUOTES } from '../data/quotes.ts';
import { ZOOM } from '../data/zoom.ts';
import { cardsPlayed, state } from './state.ts';

export type QuestionGame = 'films' | 'zoom' | 'fake' | 'where' | 'food' | 'blur' | 'said';
export type RoundGame = 'act' | 'taboo';
export type GameId = 'quiz' | QuestionGame | RoundGame;

export interface Game {
  id: GameId;
  name: string;
  about: string;
  image: string;
  how: string;
  /** How many questions there are. Timed rounds have no end. */
  size?: number;
}

export const QUIZ_SIZE = 48;

export const GAMES: Game[] = [
  {
    id: 'quiz',
    name: '2026 quiz',
    about: '12 months, 4 questions each. 2 points, or steal for 1.',
    image: '/img/mar1.webp',
    how: 'Pick a month. Each one has 4 questions about 2026, each with a picture clue.',
    size: QUIZ_SIZE,
  },
  {
    id: 'films',
    name: 'Name that film',
    about: 'Three pictures, one film. Bollywood and Hollywood.',
    image: '/fx/films.webp',
    how: 'Three pictures make one film title. Name the film.',
    size: FILMS.length,
  },
  {
    id: 'zoom',
    name: 'Zoomed in',
    about: 'What is it? 5 points if you guess early, fewer as it zooms out.',
    image: '/fx/zoom.webp',
    how: 'You see a tiny part of an object. It zooms out every 6 seconds.',
    size: ZOOM.length,
  },
  {
    id: 'fake',
    name: 'True or fake',
    about: 'Did this 2026 headline really happen? 1 point.',
    image: '/fx/fake.webp',
    how: 'Read the headline. Did it really happen in 2026, or did we make it up?',
    size: HEADLINES.length,
  },
  {
    id: 'act',
    name: 'Dumb charades',
    about: 'Act it out, no talking. 60 seconds, 1 point a card.',
    image: '/fx/act.webp',
    how: 'One player acts out the card. No talking, no sounds, no mouthing words.',
  },
  {
    id: 'taboo',
    name: "Don't say it",
    about: 'Describe the word without the banned words. 60 seconds.',
    image: '/fx/taboo.webp',
    how: 'One player describes the word without saying any of the 4 banned words.',
  },
  {
    id: 'where',
    name: 'World tour',
    about: 'A real photo of a famous place. Where in the world is it?',
    image: '/ph/petra.webp',
    how: 'You see a photo of a famous place. Say where it is.',
    size: PLACES.length,
  },
  {
    id: 'food',
    name: 'Foodie face-off',
    about: 'Name the dish from the photo. 2 points, or steal for 1.',
    image: '/ph/jalebi.webp',
    how: 'You see a photo of a dish. Name it.',
    size: DISHES.length,
  },
  {
    id: 'blur',
    name: 'Blurry beasts',
    about: 'A pixelated animal slowly clears up. 5 points if you spot it early.',
    image: '/ph/redpanda.webp',
    how: 'A pixelated animal clears up every 6 seconds.',
    size: ANIMALS.length,
  },
  {
    id: 'said',
    name: 'Who said it?',
    about: 'Real quotes from 2026. Whose words are they? 2 points.',
    image: '/fx/said.webp',
    how: 'Read the quote from 2026. Who said it?',
    size: QUOTES.length,
  },
];

export const gameById = (id: GameId): Game => GAMES.find((game) => game.id === id) as Game;
export const isRound = (id: GameId): id is RoundGame => id === 'act' || id === 'taboo';
/** Games where the picture clears up, and the points go down with it. */
export const isReveal = (id: GameId): boolean => id === 'zoom' || id === 'blur';
export const played = (id: GameId): number => (id === 'quiz' ? Object.keys(state.quiz).length : cardsPlayed(id));

export function rulesFor(id: GameId, voting: boolean): string[] {
  const { how } = gameById(id);
  if (isRound(id)) {
    const taboo = id === 'taboo';
    return [
      how,
      voting
        ? "The card shows only on that player's phone. Teammates vote on theirs."
        : taboo
          ? 'Your team guesses out loud. Someone from the other team watches the card.'
          : 'Hold the screen so only you can see it. Your team guesses out loud.',
      'You have 60 seconds. Get as many as you can, and skip the hard ones.',
      voting
        ? "1 point a card. If the team's vote is split, you get part of the point."
        : '1 point for each card your team gets.',
      ...(taboo ? ['Say a banned word and the other team can buzz. Each buzz costs 1 point.'] : []),
      'Then the other team plays.',
    ];
  }
  const fake = id === 'fake';
  return [
    how,
    voting
      ? `Both teams answer at the same time, on your phones. You have ${isReveal(id) ? 32 : 25} seconds and can change your vote.`
      : `Teams take turns. ${fake ? 'One guess each time.' : 'Talk it over, then tap one answer.'}`,
    isReveal(id)
      ? 'A right answer is worth 5 points at first, then 1 less each time the picture changes.'
      : `A right answer is worth ${fake ? '1 point' : '2 points'}.`,
    voting
      ? 'Your team plays its most popular answer. If the vote is split, you get part of the points.'
      : fake
        ? 'A wrong answer scores nothing.'
        : 'Get it wrong and the other team can steal it for 1 point.',
  ];
}
