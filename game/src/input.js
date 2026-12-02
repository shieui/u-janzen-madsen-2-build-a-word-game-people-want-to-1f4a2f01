// Keyboard and mouse input: translates key presses and button clicks into
// the pure game functions, then asks the renderer to redraw. Enter on a
// finished round (or on the title / game-over screens) advances the game.
import {
  backspace,
  createGame,
  nextRound,
  startGame,
  submitGuess,
  typeLetter,
  useHint,
} from './game.js';
import { sound } from './sound.js';

/**
 * Wire the page up. `onChange` runs after every accepted action so the
 * caller can re-render; it receives the new state.
 */
export function bindInput(state, onChange) {
  let current = state;

  function refresh() {
    onChange(current);
  }

  function act(action) {
    if (action === 'start' && current.screen === 'title') {
      startGame(current);
      sound.correct();
    } else if (action === 'submit' && current.screen === 'play') {
      const result = submitGuess(current);
      if (result === 'correct') sound.correct();
      else if (result === 'wrong') sound.wrong();
      else sound.tick();
    } else if (action === 'hint' && current.screen === 'play') {
      if (useHint(current) !== null) sound.tick();
    } else if (action === 'next' && current.screen === 'play') {
      nextRound(current);
      if (current.screen === 'over') sound.win();
      else sound.key();
    } else if (action === 'restart' && current.screen === 'over') {
      current = createGame((Date.now() % 2147483647) >>> 0);
      startGame(current);
      sound.correct();
    }
    refresh();
  }

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (target) act(target.dataset.action);
  });

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (current.screen === 'title' && (key === 'Enter' || key === ' ')) {
      event.preventDefault();
      act('start');
      return;
    }
    if (current.screen === 'over' && (key === 'Enter' || key === 'r' || key === 'R')) {
      event.preventDefault();
      act('restart');
      return;
    }
    if (current.screen !== 'play') return;
    if (current.awaitingNext && key === 'Enter') {
      event.preventDefault();
      act('next');
      return;
    }
    if (key === ' ') {
      // Space is the hint key: it is never a letter, so it can never clash
      // with typing the word (words here hold H, so H cannot be the key).
      event.preventDefault();
      act('hint');
    } else if (/^[a-zA-Z]$/.test(key)) {
      typeLetter(current, key);
      sound.key();
      refresh();
    } else if (key === 'Backspace') {
      event.preventDefault();
      backspace(current);
      refresh();
    } else if (key === 'Enter') {
      event.preventDefault();
      act('submit');
    } else if (key === 'm' || key === 'M') {
      const muted = sound.toggleMute();
      current.feedback = {
        kind: 'info',
        text: muted ? 'Sounds off.' : 'Sounds on.',
      };
      refresh();
    }
  });

  return {
    /** The live state (a restart swaps it for a fresh game). */
    getState() {
      return current;
    },
    act,
  };
}
