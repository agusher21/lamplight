// LAMPLIGHT — the hand-in program (Node 22, standard library only).
// It copies the game and the four screenshots this repository holds to /output and writes
// /output/dossier.json, the summary the bounty's judge reads, using the kit's vendored library.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, restated so a local run refuses what the gate would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`lamplight handed in: dossier.json ${Buffer.byteLength(dossier).toLocaleString('en-US')} bytes`);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`lamplight: buildDossier refused this entry: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
