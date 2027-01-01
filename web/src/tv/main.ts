import '@fontsource/bowlby-one/400.css';
import '@fontsource-variable/outfit/index.css';
import './tv.css';
import { setUpAudio } from './audio.ts';
import { setUpBoard } from './board.ts';
import { setUpCountdown, showCountdown, tickCountdown } from './countdown.ts';
import { setUpHub, showHub } from './hub.ts';
import { setUpLink } from './link.ts';
import { setUpQuestions } from './questions.ts';
import { checkGuess, setUpRound } from './round.ts';
import { setUpScreens } from './screens.ts';
import { setUpStart, showStart } from './start.ts';
import { state } from './state.ts';
import { checkVote } from './voting.ts';

setUpScreens();
setUpAudio();
setUpStart();
setUpHub();
setUpQuestions();
setUpRound();
setUpBoard();
setUpCountdown();
setUpLink();

if (location.hash === '#new-year') showCountdown();
else if (state.started) showHub();
else showStart();

tickCountdown();
setInterval(tickCountdown, 100);
setInterval(checkVote, 250);
setInterval(checkGuess, 150);
