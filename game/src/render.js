// Draws every screen of Vowel Vault into the page's DOM, from the pure
// game state in game.js. Nothing here decides rules; it only shows them.
import {
  ROUNDS_PER_GAME,
  SECONDS_PER_ROUND,
  answerSlots,
  currentRound,
  rankTitle,
} from './game.js';
import { wheelLine } from './vowel.js';

const app = document.getElementById('app');

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function button(label, action, cls) {
  const b = el('button', cls || 'btn', label);
  b.type = 'button';
  b.dataset.action = action;
  return b;
}

/** A row of letter tiles for a word; `filled` overrides what each tile
 *  shows (the player's typed letters), and without it the word itself shows. */
function tileRow(word, filled) {
  const row = el('div', 'tiles');
  [...word].forEach((ch, i) => {
    const shown = filled ? filled[i] || '' : ch;
    const tile = el('span', 'tile', shown);
    if (shown) tile.classList.add('filled');
    if (ch === ' ') tile.classList.add('space');
    row.appendChild(tile);
  });
  return row;
}

/** The vowel wheel panel: the current shift, the full mapping, and a nudge. */
function wheelPanel(shift) {
  const panel = el('section', 'panel wheel');
  panel.appendChild(el('h2', null, '🔑 The Vowel Wheel'));
  panel.appendChild(
    el('p', 'wheel-shift', `This round the vault shifted every vowel ${shift > 0 ? '+' : ''}${shift}.`),
  );
  panel.appendChild(el('p', 'wheel-map', wheelLine(shift)));
  panel.appendChild(
    el('p', 'wheel-hint', 'Shift each vowel BACK along the wheel to read the real word.'),
  );
  return panel;
}

/** The title screen: name, the twist, a worked example, controls, Start. */
function renderTitle(state) {
  const wrap = el('div', 'screen title-screen');
  wrap.appendChild(el('p', 'kicker', 'A WORD GAME WITH A TWIST'));
  wrap.appendChild(el('h1', 'game-title', 'VOWEL VAULT'));
  wrap.appendChild(
    el('p', 'tagline', 'The vault stole the vowels — and scrambled the ones it left behind. Crack the code, steal the word back.'),
  );

  const howto = el('section', 'panel howto');
  howto.appendChild(el('h2', null, 'How to play'));
  const steps = el('ol', 'howto-steps');
  [
    'The vault shows a scrambled word. Only its vowels moved — every consonant stayed put.',
    'Read the Vowel Wheel: it shows how far the vowels were shifted this round.',
    'Shift each vowel BACK along the wheel in your head, then type the real word and press Enter.',
    'Crack all 10 words before the clock runs out. Faster cracks score more; streaks pay a bonus.',
  ].forEach((step) => steps.appendChild(el('li', null, step)));
  howto.appendChild(steps);

  const example = el('div', 'example');
  example.appendChild(el('p', 'example-label', 'Worked example — shift +1, so E→I and O→U:'));
  example.appendChild(tileRow('HILLU'));
  const arrow = el('p', 'example-arrow', '↓  shift the vowels back  ↓');
  example.appendChild(arrow);
  example.appendChild(tileRow('HELLO'));
  example.appendChild(el('p', 'example-answer', 'HILLU is really HELLO.'));
  howto.appendChild(example);
  wrap.appendChild(howto);

  const controls = el('section', 'panel controls');
  controls.appendChild(el('h2', null, 'Controls'));
  const list = el('ul', 'controls-list');
  [
    ['Type A–Z', 'enter letters'],
    ['Enter', 'submit your word'],
    ['Backspace', 'delete a letter'],
    ['Space', 'hint — reveals one vowel (−30 points)'],
    ['M', 'mute the sounds'],
    ['Mouse', 'click Start, Hint and Next'],
  ].forEach(([key, action]) => {
    const li = el('li');
    li.appendChild(el('kbd', null, key));
    li.appendChild(document.createTextNode(` — ${action}`));
    list.appendChild(li);
  });
  controls.appendChild(list);
  wrap.appendChild(controls);

  const start = button('▶  Start cracking', 'start', 'btn big primary');
  wrap.appendChild(start);
  wrap.appendChild(
    el('p', 'foot', '10 words · 25 seconds each · no two rounds shift the vowels the same way.'),
  );
  return wrap;
}

/** The play screen: HUD, scrambled word, wheel, clue, answer slots, feedback. */
function renderPlay(state) {
  const round = currentRound(state);
  const wrap = el('div', 'screen play-screen');

  const hud = el('header', 'hud');
  hud.appendChild(el('span', 'hud-item', `Word ${state.roundIndex + 1} / ${ROUNDS_PER_GAME}`));
  hud.appendChild(el('span', 'hud-item score', `Score ${state.score}`));
  hud.appendChild(el('span', 'hud-item', `Streak 🔥 ${state.streak}`));
  hud.appendChild(el('span', 'hud-item', `Cracked ${state.cracked}`));
  wrap.appendChild(hud);

  const timer = el('div', 'timer');
  const fill = el('div', 'timer-fill');
  fill.style.width = `${(state.secondsLeft / SECONDS_PER_ROUND) * 100}%`;
  if (state.secondsLeft <= 5) fill.classList.add('low');
  timer.appendChild(fill);
  timer.appendChild(el('span', 'timer-label', `${Math.ceil(state.secondsLeft)}s`));
  wrap.appendChild(timer);

  wrap.appendChild(el('p', 'clue', `💡 ${round.clue}`));
  wrap.appendChild(el('p', 'scrambled-label', 'The vault shows you:'));
  const scrambled = tileRow(round.encoded);
  scrambled.classList.add('scrambled');
  wrap.appendChild(scrambled);
  wrap.appendChild(wheelPanel(round.shift));

  wrap.appendChild(el('p', 'answer-label', 'Your answer:'));
  const slots = tileRow(round.word, answerSlots(state));
  slots.classList.add('answer');
  wrap.appendChild(slots);

  const feedback = el('p', `feedback ${state.feedback.kind}`, state.feedback.text);
  wrap.appendChild(feedback);

  const actions = el('div', 'actions');
  actions.appendChild(button('Submit ⏎', 'submit', 'btn primary'));
  actions.appendChild(button('Hint (Space) −30', 'hint', 'btn'));
  if (state.awaitingNext) {
    actions.appendChild(
      button(
        state.roundIndex + 1 >= ROUNDS_PER_GAME ? 'See my score →' : 'Next word →',
        'next',
        'btn primary',
      ),
    );
  }
  wrap.appendChild(actions);
  return wrap;
}

/** The game-over screen: score, tally, rank, Play again. */
function renderOver(state) {
  const wrap = el('div', 'screen over-screen');
  wrap.appendChild(el('p', 'kicker', 'THE VAULT IS OPEN'));
  wrap.appendChild(el('h1', 'game-title', 'GAME OVER'));
  wrap.appendChild(el('p', 'rank', `🏆 ${rankTitle(state.cracked)}`));
  wrap.appendChild(el('p', 'final-score', `${state.score} points`));

  const tally = el('div', 'tally');
  [
    ['Words cracked', `${state.cracked} / ${ROUNDS_PER_GAME}`],
    ['Best streak', `${state.bestStreak}`],
    ['Hints used', `${state.hintsUsed}`],
  ].forEach(([label, value]) => {
    const row = el('div', 'tally-row');
    row.appendChild(el('span', 'tally-label', label));
    row.appendChild(el('span', 'tally-value', value));
    tally.appendChild(row);
  });
  wrap.appendChild(tally);

  const blurb =
    state.cracked >= 8
      ? 'The vault never stood a chance. Come back and crack all ten.'
      : state.cracked >= 4
        ? 'A respectable haul. The wheel turns again — one more run?'
        : 'The vault kept most of its words this time. The wheel is patient. Try again?';
  wrap.appendChild(el('p', 'tagline', blurb));
  wrap.appendChild(button('↻  Play again', 'restart', 'btn big primary'));
  wrap.appendChild(el('p', 'foot', 'Tip: read the wheel first — the shift changes every round.'));
  return wrap;
}

/** Rebuild the whole screen from the current state. */
export function render(state) {
  app.replaceChildren();
  if (state.screen === 'title') app.appendChild(renderTitle(state));
  else if (state.screen === 'play') app.appendChild(renderPlay(state));
  else app.appendChild(renderOver(state));
}
