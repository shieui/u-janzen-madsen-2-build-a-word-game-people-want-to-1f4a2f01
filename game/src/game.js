// The game's rules, as pure state: no DOM here, so the same logic can be
// driven by the keyboard, the mouse, the screenshot states and a test.
// A game is 10 rounds. Each round the vault shows one word with every vowel
// rotated forward by that round's shift, plus a clue and the vowel wheel.
// The player types the real word and presses Enter.
import { WORDS } from './words.js';
import { encodeWord } from './vowel.js';
import { makeRng, pickDifferent, roll } from './rng.js';

export const ROUNDS_PER_GAME = 10;
export const SECONDS_PER_ROUND = 25;
export const BASE_POINTS = 100;
export const TIME_BONUS_PER_SECOND = 4;
export const STREAK_BONUS = 25;
export const WRONG_GUESS_COST = 10;
export const HINT_COST = 30;

/** A fresh game in its title state. `seed` fixes the dealt words. */
export function createGame(seed) {
  const rng = makeRng(seed >>> 0);
  const dealt = pickDifferent(rng, WORDS, ROUNDS_PER_GAME);
  const rounds = dealt.map((entry) => {
    const shift = roll(rng, 4);
    return {
      word: entry.w,
      clue: entry.c,
      shift,
      encoded: encodeWord(entry.w, shift),
    };
  });
  return {
    screen: 'title', // 'title' | 'play' | 'over'
    seed: seed >>> 0,
    rounds,
    roundIndex: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    cracked: 0,
    typed: '',
    revealed: new Set(),
    roundPenalty: 0,
    hintsUsed: 0,
    secondsLeft: SECONDS_PER_ROUND,
    awaitingNext: false,
    roundResult: null, // { solved, points, answer } once a round ends
    feedback: { kind: 'info', text: 'Type the real word, then press Enter.' },
  };
}

/** The round currently being played. */
export function currentRound(state) {
  return state.rounds[state.roundIndex];
}

/** Begin round `state.roundIndex` (or the first round after the title). */
export function beginRound(state) {
  state.typed = '';
  state.revealed = new Set();
  state.roundPenalty = 0;
  state.secondsLeft = SECONDS_PER_ROUND;
  state.awaitingNext = false;
  state.roundResult = null;
  state.feedback = { kind: 'info', text: 'Type the real word, then press Enter.' };
}

/** Leave the title screen and start round 1. */
export function startGame(state) {
  state.screen = 'play';
  state.roundIndex = 0;
  state.score = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.cracked = 0;
  state.hintsUsed = 0;
  beginRound(state);
}

/** Add one typed letter (A–Z only, no longer than the answer). */
export function typeLetter(state, letter) {
  if (state.screen !== 'play' || state.awaitingNext) return;
  const round = currentRound(state);
  const ch = String(letter).toUpperCase();
  if (!/^[A-Z]$/.test(ch)) return;
  if (state.typed.length >= round.word.length) return;
  state.typed += ch;
}

/** Delete the last typed letter. */
export function backspace(state) {
  if (state.screen !== 'play' || state.awaitingNext) return;
  state.typed = state.typed.slice(0, -1);
}

/**
 * Reveal one unrevealed vowel of the answer, for HINT_COST points.
 * Returns the revealed letter, or null when nothing is left to reveal.
 */
export function useHint(state) {
  if (state.screen !== 'play' || state.awaitingNext) return null;
  const round = currentRound(state);
  const vowelSpots = [...round.word]
    .map((ch, i) => ({ ch, i }))
    .filter((spot) => 'AEIOU'.includes(spot.ch) && !state.revealed.has(spot.i));
  if (vowelSpots.length === 0) {
    state.feedback = { kind: 'info', text: 'Every vowel is already showing.' };
    return null;
  }
  const spot = vowelSpots[Math.floor(Math.random() * vowelSpots.length)];
  state.revealed.add(spot.i);
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - HINT_COST);
  state.feedback = {
    kind: 'info',
    text: `Hint: one vowel is ${spot.ch}. (−${HINT_COST} points)`,
  };
  return spot.ch;
}

/**
 * Submit the typed word. A right answer scores base points plus a time
 * bonus plus a streak bonus, minus any wrong-guess penalties this round.
 * Returns 'correct' | 'wrong' | 'short' (too few letters to judge).
 */
export function submitGuess(state) {
  if (state.screen !== 'play' || state.awaitingNext) return 'short';
  const round = currentRound(state);
  if (state.typed.length !== round.word.length) {
    state.feedback = {
      kind: 'bad',
      text: `The word has ${round.word.length} letters — you typed ${state.typed.length}.`,
    };
    return 'short';
  }
  if (state.typed === round.word) {
    const timeBonus = Math.ceil(state.secondsLeft) * TIME_BONUS_PER_SECOND;
    const streakBonus = state.streak * STREAK_BONUS;
    const points = Math.max(
      0,
      BASE_POINTS + timeBonus + streakBonus - state.roundPenalty,
    );
    state.score += points;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.cracked += 1;
    state.awaitingNext = true;
    state.roundResult = { solved: true, points, answer: round.word };
    state.feedback = {
      kind: 'good',
      text: `CRACKED! ${round.word} — +${points} points.`,
    };
    return 'correct';
  }
  const guess = state.typed;
  state.roundPenalty += WRONG_GUESS_COST;
  state.typed = '';
  state.feedback = {
    kind: 'bad',
    text: `"${guess}" is not it — wrong guesses cost ${WRONG_GUESS_COST} points off this round. Try again!`,
  };
  return 'wrong';
}

/** Move on after a round ends: next round, or the game-over screen. */
export function nextRound(state) {
  if (state.screen !== 'play' || !state.awaitingNext) return;
  if (state.roundIndex + 1 >= ROUNDS_PER_GAME) {
    state.screen = 'over';
    return;
  }
  state.roundIndex += 1;
  beginRound(state);
}

/** Count the clock down; at zero the round is lost and its answer shown. */
export function tick(state, dtSeconds) {
  if (state.screen !== 'play' || state.awaitingNext) return;
  state.secondsLeft -= dtSeconds;
  if (state.secondsLeft <= 0) {
    state.secondsLeft = 0;
    const round = currentRound(state);
    state.streak = 0;
    state.awaitingNext = true;
    state.roundResult = { solved: false, points: 0, answer: round.word };
    state.feedback = {
      kind: 'bad',
      text: `Time! The word was ${round.word}. The vault keeps this one.`,
    };
  }
}

/** The letters to show in the answer slots: typed letters, plus hinted vowels. */
export function answerSlots(state) {
  const round = currentRound(state);
  return [...round.word].map((ch, i) => {
    if (state.revealed.has(i)) return ch;
    return state.typed[i] ?? '';
  });
}

/** A title for the final score, by how many words the player cracked. */
export function rankTitle(cracked) {
  if (cracked >= 10) return 'Legendary Safecracker';
  if (cracked >= 8) return 'Master Safecracker';
  if (cracked >= 6) return 'Expert Codebreaker';
  if (cracked >= 4) return 'Journeyman Lockpick';
  if (cracked >= 2) return 'Apprentice Thief';
  return 'The Vault Wins… For Now';
}
