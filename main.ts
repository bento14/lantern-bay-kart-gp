// Lantern Bay Kart GP — hand-in program (Node 22, standard library only).
// The game is the static site under game/ beside this file: plain HTML and
// ES modules, no build step, no network. This program copies game/ and
// screenshots/ into the output directory (/output in the grader,
// MAKEFUN_OUTPUT_DIR locally) and writes dossier.json there with the
// vendored make.fun library, so the judge reads exactly what was built.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Local play:   node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(here, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// The scorer's caps for this bounty: the dossier text budget, at most four
// screenshots of at most 256 KiB each, and the game tree limits that share
// the output cap with screenshots/ and dossier.json.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`dossier refused: ${err.message}`);
  console.error(summariseTree(join(outputDir, 'game'), 'game'));
  console.error(summariseTree(join(outputDir, 'screenshots'), 'screenshots'));
  process.exitCode = 1;
}

// A compact inventory printed only when the dossier builder refuses, so a
// local run names the offending tree instead of failing silently.
function summariseTree(dir: string, label: string): string {
  if (!existsSync(dir)) return `${label}: missing`;
  let files = 0;
  let bytes = 0;
  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) walk(path);
      else {
        files += 1;
        bytes += statSync(path).size;
      }
    }
  };
  walk(dir);
  return `${label}: ${files} files, ${bytes} bytes`;
}
