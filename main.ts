// STARSPELL — a constellation word game (Node 22, standard library only).
//
// The hand-in program for this entry. It copies the playable game (game/)
// and the screenshots (screenshots/) from beside this file into /output
// and writes /output/dossier.json, the summary the judge reads, using the
// vendored make.fun dossier library. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The game itself is plain static files: game/index.html opens in desktop
// Chrome and plays with mouse and keyboard, no build step, no network.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// Where this file lives, and where the hand-in goes.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (gate.json): text_max_bytes shapes the dossier;
// the rest refuse an entry the scorer would refuse — more than 4
// screenshots or one over 256 KiB, more than 993 files in game/ or
// 48 MiB of game files in all, or a path under game/ over 1000 bytes.
const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy the entry's hand-in trees into the output directory. */
function stageHandIn(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }
}

/** Every plain file under `dir`, by path relative to it, with its size. */
function walkFiles(dir: string, rel = ''): { path: string; bytes: number }[] {
  const found: { path: string; bytes: number }[] = [];
  for (const entry of readdirSync(join(dir, rel), { withFileTypes: true })) {
    const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
    if (entry.isDirectory()) found.push(...walkFiles(dir, path));
    else if (entry.isFile()) found.push({ path, bytes: lstatSync(join(dir, path)).size });
  }
  return found;
}

/**
 * Each reason buildDossier would refuse this hand-in, one line each.
 * buildDossier itself stops at the first refusal, so this walk lists
 * them all for a local run, where the grader's container keeps no output.
 */
function listRefusals(): string[] {
  const lines: string[] = [];
  const gameDir = join(outDir, 'game');
  const shotsDir = join(outDir, 'screenshots');
  if (!existsSync(gameDir)) {
    lines.push('dossier: game/ is missing (the playable game, its index.html at its root)');
  } else {
    const files = walkFiles(gameDir);
    if (files.length > dossierCaps.game_max_files) {
      lines.push(`dossier cap: game/ holds ${files.length} files (max ${dossierCaps.game_max_files})`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > dossierCaps.game_max_bytes) {
      lines.push(`dossier cap: game/ comes to ${total} bytes (max ${dossierCaps.game_max_bytes})`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (!index) lines.push('dossier: game/index.html is missing');
    else if (index.bytes > 1024 * 1024) lines.push(`dossier cap: game/index.html is ${index.bytes} bytes (max 1048576)`);
    for (const f of files) {
      if (Buffer.byteLength(f.path) > dossierCaps.game_path_max_bytes) {
        lines.push(`dossier cap: game/${f.path} is a path over ${dossierCaps.game_path_max_bytes} bytes`);
      }
    }
  }
  if (!existsSync(shotsDir)) {
    lines.push('dossier: screenshots/ is missing (3 or 4 PNG or JPEG renders of the game)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) lines.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > (dossierCaps.screenshots?.max ?? 4)) {
      lines.push(`dossier cap: screenshots/ has ${shots.length} files (max ${dossierCaps.screenshots?.max ?? 4})`);
    }
    for (const name of shots) {
      const bytes = readFileSync(join(shotsDir, name)).length;
      if (bytes > (dossierCaps.screenshots?.max_bytes ?? 262144)) {
        lines.push(`dossier cap: screenshots/${name} is ${bytes} bytes (max ${dossierCaps.screenshots?.max_bytes ?? 262144})`);
      }
    }
  }
  return lines;
}

stageHandIn();

try {
  const dossier = buildDossier(outDir, dossierCaps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  // A dossier that does not parse back is no hand-in at all: check it here,
  // while the run still has its output, rather than at submission time.
  // (buildDossier returns raw bytes, so decode them as UTF-8 first.)
  JSON.parse(new TextDecoder('utf-8').decode(dossier));
  console.log(`STARSPELL handed in: ${outDir}/dossier.json written (${dossier.length} bytes).`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const refusals = listRefusals();
  console.error(`main.ts: no dossier.json written: buildDossier refuses this entry (${refusals.length} reason${refusals.length === 1 ? '' : 's'}):`);
  for (const line of refusals) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
}
