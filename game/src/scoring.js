// Scoring: longer words pay quadratically, a nova star doubles the word,
// and a streak of accepted words in a row adds a growing bonus.
export const GAME_SECONDS = 120;

/** Points for a word of `length`, before nova and streak. */
export function basePoints(length) {
  return 10 * length * length;
}

/** Streak bonus for the `streak`-th accepted word in a row (streak counts from 1). */
export function streakBonus(streak) {
  return 25 * Math.max(0, streak - 1);
}

/**
 * Score one accepted word: { points, nova, breakdown }.
 * `streak` is the streak including this word.
 */
export function scoreWord(length, nova, streak) {
  const base = basePoints(length);
  const doubled = nova ? base * 2 : base;
  const bonus = streakBonus(streak);
  return {
    points: doubled + bonus,
    nova,
    breakdown: nova
      ? `${base} x2 nova + ${bonus} streak`
      : `${base} + ${bonus} streak`,
  };
}
