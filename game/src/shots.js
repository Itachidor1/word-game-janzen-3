// Screenshot scenes behind ?shot=start|play|end.
// Each one plays the real rules forward from a fresh sky with a fixed
// seed, so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { pathWord } from './sky.js';
import { isWord } from './words.js';

const DIRS = [-1, 0, 1];

/**
 * Find up to `max` words on `sky` by walking neighbouring stars,
 * depth-first, and checking each path against the star chart.
 * Returns [{ word, path }] with distinct words.
 */
export function findWords(sky, max) {
  const found = [];
  const seen = new Set();
  const size = sky.size;
  const visit = (index, path) => {
    if (found.length >= max) return;
    if (path.length >= 3) {
      const word = pathWord(sky, path);
      if (isWord(word) && !seen.has(word)) {
        seen.add(word);
        found.push({ word, path: [...path] });
      }
    }
    if (path.length >= 6) return;
    const row = Math.floor(index / size);
    const col = index % size;
    for (const dr of DIRS) {
      for (const dc of DIRS) {
        if (dr === 0 && dc === 0) continue;
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const next = r * size + c;
        if (path.includes(next)) continue;
        visit(next, [...path, next]);
        if (found.length >= max) return;
      }
    }
  };
  for (let start = 0; start < size * size && found.length < max; start += 1) {
    visit(start, [start]);
  }
  return found;
}

/**
 * Set `api`'s game to the named scene (start, play or end).
 * start: the title card over a fresh sky. play: a night in progress —
 * three words found, a fourth half-drawn. end: the night is over.
 */
export function stageShot(name, api) {
  const { state } = api;
  if (name === 'play') {
    api.startNight(1);
    // Spell three real words, then leave a fourth half-drawn on the sky.
    for (let round = 0; round < 3; round += 1) {
      const options = findWords(state.sky, 4);
      if (options.length === 0) break;
      state.path = [...options[0].path];
      state.currentWord = pathWord(state.sky, state.path);
      api.submitPath();
    }
    const next = findWords(state.sky, 1);
    if (next.length > 0) {
      state.path = [...next[0].path];
      state.currentWord = pathWord(state.sky, state.path);
    }
    state.timeLeft = 84;
    state.message = { text: 'Keep going — hunt the gold nova star!', kind: 'info', until: performance.now() + 60000 };
    return;
  }
  if (name === 'end') {
    api.startNight(7);
    for (let round = 0; round < 6; round += 1) {
      const options = findWords(state.sky, 4);
      if (options.length === 0) break;
      state.path = [...options[0].path];
      state.currentWord = pathWord(state.sky, state.path);
      api.submitPath();
    }
    state.timeLeft = 0;
    api.endNight();
    return;
  }
  // start: the title card over a fresh sky, as the game opens.
  state.screen = 'title';
}
