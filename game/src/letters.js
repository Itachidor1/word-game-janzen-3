// The letter bag: how often each letter is born on a star.
// Weighted toward common English letters so real words keep appearing,
// with enough vowels (about 44% of the bag) that words stay spellable.
const BAG_TEXT = 'EEEEEEEEEEEEAAAAAAAAAIIIIIIIII OOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGG BBCCMMPPFFHHVVWWYYKJXQZ';
const BAG = BAG_TEXT.replace(/\s+/g, '').split('');

/** A seeded random function (mulberry32): the same seed always deals the same sky. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Draw one letter from the bag with `rng`. */
export function drawLetter(rng) {
  return BAG[Math.floor(rng() * BAG.length)];
}
