export interface QuizQuestion {
  image: string;
  question: string;
  options: string[];
  fact: string;
}

export interface FilmClue {
  cells: number[];
  options: string[];
}

export interface ZoomClue {
  cell: number;
  x: number;
  y: number;
  options: string[];
}

export interface Headline {
  real: boolean;
  text: string;
  fact: string;
}

export interface CharadesCard {
  category: 'B' | 'H' | 'A';
  title: string;
}

export interface WordCard {
  word: string;
  banned: string[];
}

export interface PhotoClue {
  photo: string;
  options: string[];
  fact: string;
}

export interface Quote {
  text: string;
  options: string[];
  fact: string;
}

export interface Credit {
  author: string;
  license: string;
  url: string;
}
