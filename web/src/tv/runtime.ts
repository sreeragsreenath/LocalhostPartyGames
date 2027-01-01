/** What is happening right now. Nothing here is saved. */
import type { TeamIndex } from '../shared/protocol.ts';

export type View = 'start' | 'hub' | 'intro' | 'wall' | 'play' | 'round' | 'board' | 'win' | 'count';

export const runtime = {
  view: 'start' as View,
  /** The team highlighted in the top bar. */
  side: 0 as TeamIndex,
  /** True while a celebration plays. Clicks that change the screen wait for it. */
  busy: false,
  /** True while the names spin during a shuffle. */
  shuffling: false,
};
