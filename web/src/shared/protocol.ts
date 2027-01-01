/** Messages between the phones, the server and the TV page. */

export type TeamIndex = 0 | 1;
export type RoundAction = 'go' | 'ok' | 'skip' | 'buzz';

export type PhoneMessage =
  | { type: 'join'; name: string }
  | { type: 'face'; image: string }
  | { type: 'vote'; questionId: number; choice: number }
  | { type: 'guess'; cardId: number; choice: number }
  | { type: 'action'; cardId: number; action: RoundAction };

export type PhoneScreen =
  | { kind: 'wait'; text: string }
  | { kind: 'rules'; title: string; rules: string[] }
  | {
      kind: 'vote';
      questionId: number;
      question: string;
      options: string[];
      choice: number;
      secondsLeft: number;
      points: number;
    }
  | { kind: 'result'; options: string[]; correct: number; choice: number; teamPoints: number; points: number }
  | { kind: 'ready'; text: string }
  | {
      kind: 'card';
      cardId: number;
      word: string;
      banned: string[];
      secondsLeft: number;
      mine: boolean;
      teamVotes: boolean;
    }
  | {
      kind: 'guess';
      cardId: number;
      options: string[];
      choice: number;
      secondsLeft: number;
      voted: number;
      voters: number;
    }
  | { kind: 'countdown'; secondsLeft: number; year: number }
  | { kind: 'newYear'; year: number };

export interface PhoneState {
  /** null until the player has joined. */
  name: string | null;
  error: string;
  hasFace: boolean;
  team: TeamIndex | null;
  score: number;
  teamNames: [string, string];
  teamScores: [number, number];
  screen: PhoneScreen;
}

/** What the TV page sends: one state for unknown phones, and one for each known phone. */
export interface HostUpdate {
  everyone: PhoneState;
  phones: Record<string, PhoneState>;
}

export interface Envelope {
  id: string;
  message: PhoneMessage;
}
