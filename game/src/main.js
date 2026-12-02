// Bootstrap: build the game, wire input, run the clock, and — only when
// the page is opened with ?shot=… — stage a fixed, deterministic state for
// screenshots. The live game never reads the query string.
import {
  createGame,
  nextRound,
  startGame,
  submitGuess,
  tick,
  typeLetter,
} from './game.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { sound } from './sound.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '20261203') || 20261203;

const state = createGame(seed);
const controls = bindInput(state, render);
let live = controls.getState();

render(live);

// The clock: a quarter-second tick; the last five seconds tick audibly.
setInterval(() => {
  const s = controls.getState();
  if (s.screen !== 'play' || s.awaitingNext || shot) return;
  const before = Math.ceil(s.secondsLeft);
  tick(s, 0.25);
  const after = Math.ceil(s.secondsLeft);
  if (after !== before && after <= 5 && after > 0) sound.tick();
  render(s);
}, 250);

// A handle for play-testing: the live state, read-only from the console.
window.__vault = {
  get state() {
    return controls.getState();
  },
};

if (shot) stageShot(shot);

/**
 * Stage one fixed state per screenshot name, using only the game's own
 * functions so the picture is a real render of real play. The clock is
 * frozen in these states.
 */
function stageShot(name) {
  const s = controls.getState();
  if (name === 'start') {
    // Title screen with the how-to panel, as dealt: nothing to do.
    render(s);
    return;
  }
  startGame(s);
  if (name === 'play') {
    // Round 3 in progress: two rounds cracked, a word half-typed, the
    // wheel and the clue on screen, time still on the clock.
    finishRound(s, true);
    nextRound(s);
    finishRound(s, true);
    nextRound(s);
    s.secondsLeft = 17;
    typeLetter(s, s.rounds[s.roundIndex].word[0]);
    typeLetter(s, s.rounds[s.roundIndex].word[1]);
    typeLetter(s, s.rounds[s.roundIndex].word[2]);
    s.feedback = {
      kind: 'info',
      text: 'Shift each vowel back along the wheel, then type the word.',
    };
    render(s);
    return;
  }
  if (name === 'cracked') {
    // The moment just after a crack: the +points banner and Next button.
    finishRound(s, true);
    nextRound(s);
    s.typed = s.rounds[s.roundIndex].word;
    submitGuess(s);
    render(s);
    return;
  }
  if (name === 'end') {
    // A finished game: 8 of 10 cracked, best streak 4.
    for (let i = 0; i < 10; i++) {
      const cracked = i !== 4 && i !== 7;
      finishRound(s, cracked);
      if (i < 9) nextRound(s);
    }
    if (s.screen === 'play') nextRound(s);
    render(s);
  }
}

/** Play one round to its end inside a staged state. */
function finishRound(s, cracked) {
  if (cracked) {
    s.typed = s.rounds[s.roundIndex].word;
    submitGuess(s);
  } else {
    s.secondsLeft = 0.01;
    tick(s, 0.1);
  }
  if (!s.awaitingNext) {
    // A missed round that the clock did not end (defensive): force it.
    s.awaitingNext = true;
    s.roundResult = { solved: false, points: 0, answer: s.rounds[s.roundIndex].word };
  }
}
