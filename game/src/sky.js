// The sky: a grid of stars, each carrying one letter.
// A word is a path of neighbouring stars (8 directions, no star twice).
// When a word is accepted its stars burn out and new ones are born in their place.
import { drawLetter } from './letters.js';

export const SKY_SIZE = 6;
export const MIN_WORD = 3;

/** Build a fresh sky of `size` x `size` stars with `rng`, one of them a nova star. */
export function createSky(rng, size = SKY_SIZE) {
  const cells = [];
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      cells.push({ letter: drawLetter(rng), nova: false, born: 0 });
    }
  }
  const sky = { size, cells };
  placeNova(sky, rng);
  return sky;
}

/** Move the nova star to a random star that is not already a nova. */
export function placeNova(sky, rng) {
  for (const cell of sky.cells) cell.nova = false;
  const index = Math.floor(rng() * sky.cells.length);
  sky.cells[index].nova = true;
  return index;
}

/** The row and column of a cell index. */
export function cellRowCol(sky, index) {
  return { row: Math.floor(index / sky.size), col: index % sky.size };
}

/** True when two cells touch (8 directions, not the same cell). */
export function areNeighbours(sky, a, b) {
  if (a === b) return false;
  const ra = cellRowCol(sky, a);
  const rb = cellRowCol(sky, b);
  return Math.abs(ra.row - rb.row) <= 1 && Math.abs(ra.col - rb.col) <= 1;
}

/** True when `index` can extend `path`: a neighbour not already in the path. */
export function canExtend(sky, path, index) {
  if (path.includes(index)) return false;
  if (path.length === 0) return true;
  return areNeighbours(sky, path[path.length - 1], index);
}

/** The word spelled by `path` on `sky`. */
export function pathWord(sky, path) {
  return path.map((index) => sky.cells[index].letter).join('');
}

/** True when any star in `path` is the nova star. */
export function pathHasNova(sky, path) {
  return path.some((index) => sky.cells[index].nova);
}

/**
 * Burn out the stars of `path` and birth new ones in their place.
 * A burnt-out nova is reborn on another star, so the sky always has one.
 */
export function refillSky(sky, path, rng, now) {
  const usedNova = pathHasNova(sky, path);
  for (const index of path) {
    const cell = sky.cells[index];
    cell.letter = drawLetter(rng);
    cell.nova = false;
    cell.born = now;
  }
  if (usedNova) placeNova(sky, rng);
}
