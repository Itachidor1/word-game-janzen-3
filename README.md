# ✦ STARSPELL — a constellation word game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Itachidor1/word-game-janzen-3/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Itachidor1/word-game-janzen-3/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Letters are stars. Draw a line through them to spell words — in the night sky, not on a board.

Built for the [make.fun bounty "Build a Word Game People Want to Play"](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## How to play

Drag the mouse across neighbouring stars (up, down, sideways, diagonal) to spell a word of 3 letters or more — then release to submit it. Keyboard works too: arrow keys move, Space adds a star, Enter submits, Esc clears.

**The twist:** every accepted word burns its stars out and draws a constellation in the sky — then new stars are born in their place. A gold **NOVA star** doubles the whole word. Chain words in a row for a streak bonus (+25, +50, +75…).

**Scoring:** points = 10 × word length² — a 3-letter word is 90, a 6-letter word 360. You have 2 minutes. The longest word pays best — hunt the nova!

## Run it

No build step, no network. Serve `game/` with any static server and open `index.html`:

```sh
node serve.ts
# open http://localhost:8080
```

## Files

- `game/index.html` — the page
- `game/src/main.js` — the game: state, loop, rules, wiring
- `game/src/sky.js` — the star grid: neighbours, refill, the nova star
- `game/src/words.js` — the star chart: every word the sky accepts
- `game/src/letters.js` — the letter bag and the seeded random deal
- `game/src/scoring.js` — points, nova doubling, streak bonus
- `game/src/render.js` — everything the player sees, drawn on one canvas
- `game/src/input.js` — mouse drag and keyboard, taps and drags kept apart
- `game/src/shots.js` — the `?shot=start|play|end` screenshot scenes
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — three real renders of the game (title, a night in progress, the night is over)
