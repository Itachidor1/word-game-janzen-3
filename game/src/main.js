// The game itself: state, the loop, the rules and the wiring.
// One small word game, start to finish: a 2-minute night in which the
// player draws lines through neighbouring stars to spell words.
import { makeRng } from './letters.js';
import { createSky, canExtend, pathWord, pathHasNova, refillSky, MIN_WORD } from './sky.js';
import { isWord } from './words.js';
import { scoreWord, GAME_SECONDS } from './scoring.js';
import { draw, VIEW_W, VIEW_H, starPos } from './render.js';
import { bindInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

/** A fresh game state, before the first night begins. */
export function freshState(seed) {
  const rng = makeRng(seed);
  return {
    screen: 'title',
    rulesOpen: false,
    sky: createSky(rng),
    rng,
    seed,
    path: [],
    cursor: 0,
    found: [],
    score: 0,
    streak: 0,
    bestWord: '',
    bestPoints: 0,
    longestWord: '',
    constellationCount: 0,
    timeLeft: GAME_SECONDS,
    currentWord: '',
    message: null,
    constellations: [],
    popups: [],
    startedAt: 0,
  };
}

// A ?seed= in the URL fixes the night's sky (handy for a reproducible
// board); without one the sky is dealt from the clock.
const seedParam = new URLSearchParams(window.location.search).get('seed');
const fixedSeed = seedParam === null ? null : (Number(seedParam) >>> 0) || 1;

const state = freshState(fixedSeed ?? ((Date.now() % 2147483647) || 1));

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function say(text, kind) {
  state.message = { text, kind, until: performance.now() + 2600 };
  announce(text);
}

/** Begin a new night: fresh sky, empty score, the clock running. */
export function startNight(seed) {
  const next = freshState(seed ?? fixedSeed ?? ((Date.now() % 2147483647) || 1));
  Object.keys(next).forEach((key) => { state[key] = next[key]; });
  state.screen = 'play';
  state.startedAt = performance.now();
  say('Draw a line through the stars to spell your first word.', 'info');
}

/** Add a star to the current path when the rules allow it. */
function extendPath(index) {
  if (state.path.includes(index)) {
    // Tapping the last star again takes it back off the path.
    if (state.path[state.path.length - 1] === index) {
      state.path.pop();
      state.currentWord = pathWord(state.sky, state.path);
    }
    return;
  }
  if (!canExtend(state.sky, state.path, index)) return;
  state.path.push(index);
  state.currentWord = pathWord(state.sky, state.path);
}

/** Grow the path during a drag: only ever adds stars, never pops one. */
function extendDrag(index) {
  if (state.path.includes(index)) return;
  if (!canExtend(state.sky, state.path, index)) return;
  state.path.push(index);
  state.currentWord = pathWord(state.sky, state.path);
}

/** A press that starts on a star: begin a word, or continue the one going. */
function pressStar(index) {
  if (state.path.length === 0) {
    state.path = [index];
    state.currentWord = pathWord(state.sky, state.path);
    return;
  }
  if (state.path.includes(index)) return; // a tap on it resolves on release
  if (canExtend(state.sky, state.path, index)) {
    state.path.push(index);
    state.currentWord = pathWord(state.sky, state.path);
    return;
  }
  // A far star starts a fresh word.
  state.path = [index];
  state.currentWord = pathWord(state.sky, state.path);
}

/** A tap (press without moving) on a star: pop, truncate, extend or restart. */
function tapStar(index) {
  if (state.path.length > 0 && state.path[state.path.length - 1] === index) {
    state.path.pop();
  } else if (state.path.includes(index)) {
    state.path = state.path.slice(0, state.path.indexOf(index) + 1);
  } else if (canExtend(state.sky, state.path, index)) {
    state.path.push(index);
  } else {
    state.path = [index];
  }
  state.currentWord = pathWord(state.sky, state.path);
}

/** Submit the current path as a word, if it is one. */
export function submitPath() {
  const now = performance.now();
  const word = pathWord(state.sky, state.path);
  if (state.path.length < MIN_WORD) {
    say(`Too short — words need at least ${MIN_WORD} letters.`, 'bad');
    return false;
  }
  if (!isWord(word)) {
    say(`“${word}” is not in the star chart — try another path.`, 'bad');
    state.streak = 0;
    state.path = [];
    state.currentWord = '';
    return false;
  }
  const nova = pathHasNova(state.sky, state.path);
  const streak = state.streak + 1;
  const result = scoreWord(word.length, nova, streak);
  state.score += result.points;
  state.streak = streak;
  state.found.push({ word, points: result.points });
  if (result.points > state.bestPoints) {
    state.bestPoints = result.points;
    state.bestWord = word;
  }
  if (word.length > state.longestWord.length) state.longestWord = word;
  // The word's path stays in the sky as a fading constellation.
  const points = state.path.map((index) => starPos(index, state.sky.size));
  state.constellations.push({ points, born: now });
  state.constellationCount += 1;
  const centre = points.reduce((acc, p) => ({ x: acc.x + p.x / points.length, y: acc.y + p.y / points.length }), { x: 0, y: 0 });
  state.popups.push({ x: centre.x, y: centre.y - 20, text: `+${result.points}`, color: nova ? '#ffd76a' : '#9fe8a8', born: now });
  say(
    nova
      ? `“${word}” — NOVA ×2! +${result.points}  (${result.breakdown})`
      : `“${word}” +${result.points}  (${result.breakdown})`,
    'good',
  );
  refillSky(state.sky, state.path, state.rng, now);
  state.path = [];
  state.currentWord = '';
  return true;
}

/** The night ends: the clock ran out, show the final card. */
function endNight() {
  state.screen = 'over';
  state.path = [];
  state.currentWord = '';
  announce(`Night over. You scored ${state.score} points with ${state.found.length} words.`);
}

function onButton(id) {
  if (id === 'play' || id === 'again') startNight();
  else if (id === 'resume') state.rulesOpen = false;
  else if (id === 'rules') state.rulesOpen = true;
  else if (id === 'submit') submitPath();
  else if (id === 'clear') {
    state.path = [];
    state.currentWord = '';
  }
}

function onKey(name) {
  if (state.screen === 'title') {
    if (name === 'Enter' || name === ' ') startNight();
    return;
  }
  if (state.screen === 'over') {
    if (name === 'Enter' || name === ' ') startNight();
    return;
  }
  if (state.rulesOpen) {
    if (name === 'Escape' || name === 'Enter') state.rulesOpen = false;
    return;
  }
  const size = state.sky.size;
  const row = Math.floor(state.cursor / size);
  const col = state.cursor % size;
  if (name === 'ArrowUp') state.cursor = Math.max(0, (row - 1)) * size + col;
  else if (name === 'ArrowDown') state.cursor = Math.min(size - 1, row + 1) * size + col;
  else if (name === 'ArrowLeft') state.cursor = row * size + Math.max(0, col - 1);
  else if (name === 'ArrowRight') state.cursor = row * size + Math.min(size - 1, col + 1);
  else if (name === ' ') extendPath(state.cursor);
  else if (name === 'Enter') submitPath();
  else if (name === 'Backspace') {
    state.path.pop();
    state.currentWord = pathWord(state.sky, state.path);
  } else if (name === 'Escape') {
    state.path = [];
    state.currentWord = '';
  }
}

bindInput(canvas, state, {
  button: onButton,
  starDown: (index) => pressStar(index),
  starEnter: (index) => extendDrag(index),
  tap: (index) => tapStar(index),
  dragEnd: () => {
    if (state.path.length >= MIN_WORD) submitPath();
  },
  key: onKey,
});

/** Fit the canvas to the window each frame (the view is 1280 x 800 logical). */
function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.floor(window.innerWidth * dpr);
  const h = Math.floor(window.innerHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.setTransform((w / VIEW_W), 0, 0, (h / VIEW_H), 0, 0);
}

let last = performance.now();
/** One frame: advance the clock, then paint. */
function frame(now) {
  fitCanvas();
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (state.screen === 'play' && !state.rulesOpen) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      endNight();
    }
  }
  state.popups = state.popups.filter((p) => now - p.born < 1400);
  state.constellations = state.constellations.filter((c) => now - c.born < 2600);
  draw(ctx, state, now);
  requestAnimationFrame(frame);
}

// A screenshot scene (?shot=start|play|end) stages a real game state
// through the same rules, so the shot is what a player really sees.
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  stageShot(shot, {
    state,
    startNight,
    submitPath,
    endNight,
  });
}

requestAnimationFrame(frame);
