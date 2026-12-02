// The vowel wheel: the vault's one trick. Every vowel in a word is rotated
// forward along A -> E -> I -> O -> U -> A by the round's shift (1 to 4
// steps). Consonants never move, so the word's skeleton stays visible and
// the player can always see what to unscramble.
export const VOWELS = ['A', 'E', 'I', 'O', 'U'];

/** True when the character is one of the five vowels. */
export function isVowel(ch) {
  return VOWELS.includes(ch);
}

/** Rotate one vowel forward by `shift` steps along the wheel. */
export function shiftVowel(ch, shift) {
  const i = VOWELS.indexOf(ch);
  if (i < 0) return ch;
  return VOWELS[(i + shift) % VOWELS.length];
}

/** Rotate one vowel backward by `shift` steps (the player's move). */
export function unshiftVowel(ch, shift) {
  const i = VOWELS.indexOf(ch);
  if (i < 0) return ch;
  return VOWELS[(i - shift + VOWELS.length * 2) % VOWELS.length];
}

/** The vault's encoding: every vowel in `word` moves forward `shift` steps. */
export function encodeWord(word, shift) {
  return [...word].map((ch) => shiftVowel(ch, shift)).join('');
}

/** The player's decoding: every vowel moves back `shift` steps. */
export function decodeWord(word, shift) {
  return [...word].map((ch) => unshiftVowel(ch, shift)).join('');
}

/**
 * One line of the wheel for the screen, e.g. shift 2 gives
 * "A→I  E→O  I→U  O→A  U→E": the whole mapping, so the player never has
 * to hold it in their head.
 */
export function wheelLine(shift) {
  return VOWELS.map((v) => `${v}→${shiftVowel(v, shift)}`).join('  ');
}

/** Short label for a shift, e.g. "+2". */
export function shiftLabel(shift) {
  return `+${shift}`;
}
