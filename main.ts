// Taman Embun — main.ts (Node 22, standard library only).
// Hands the entry in: copies game/ and screenshots/ from beside this file to
// /output (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program never removes /output itself: it only clears the three entries
// it owns (game/, screenshots/, dossier.json), chmoding any read-only
// leftovers writable first, because the grader may mount /output read-only
// for anything else.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Remove one of our own output entries, making read-only files writable first. */
function clearOwned(path: string): void {
  if (!existsSync(path)) return;
  const forceWritable = (p: string): void => {
    const st = statSync(p);
    if (st.isDirectory()) {
      for (const name of readdirSync(p)) forceWritable(join(p, name));
    }
    try {
      chmodSync(p, 0o700);
    } catch {
      // A file we cannot chmod is still removed below if the directory allows it.
    }
  };
  forceWritable(path);
  rmSync(path, { recursive: true, force: true });
}

mkdirSync(out, { recursive: true });
clearOwned(join(out, 'game'));
clearOwned(join(out, 'screenshots'));
clearOwned(join(out, 'dossier.json'));
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(listProblems(out));
  process.exitCode = 1;
}

/**
 * Every problem buildDossier could refuse this entry for, one line each:
 * game/ shape (plain files only, file count, total bytes, index.html),
 * screenshots/ shape (at most 4 PNG/JPEG files under the byte cap, sane names).
 */
function listProblems(dir: string): string {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  const countFiles = (path: string): { files: number; bytes: number; bad: string[] } => {
    let files = 0;
    let bytes = 0;
    const bad: string[] = [];
    const walk = (p: string, rel: string): void => {
      for (const entry of readdirSync(p, { withFileTypes: true })) {
        const child = join(p, entry.name);
        const childRel = rel ? `${rel}/${entry.name}` : entry.name;
        files += 1;
        if (Buffer.byteLength(childRel) > GAME_PATH_MAX_BYTES) bad.push(`game/${childRel}: path over ${GAME_PATH_MAX_BYTES} bytes`);
        if (entry.isDirectory()) walk(child, childRel);
        else if (entry.isFile()) bytes += statSync(child).size;
        else bad.push(`game/${childRel}: not a plain file or directory`);
      }
    };
    walk(path, '');
    return { files, bytes, bad };
  };
  if (!existsSync(gameDir)) {
    problems.push('game/ is missing');
  } else {
    const { files, bytes, bad } = countFiles(gameDir);
    problems.push(...bad);
    if (files > caps.game_max_files!) problems.push(`game/ has ${files} entries (max ${caps.game_max_files})`);
    if (bytes > caps.game_max_bytes!) problems.push(`game/ totals ${bytes} bytes (max ${caps.game_max_bytes})`);
    const indexPath = join(gameDir, 'index.html');
    if (!existsSync(indexPath)) problems.push('game/index.html is missing');
    else if (statSync(indexPath).size > INDEX_HTML_MAX_BYTES) problems.push('game/index.html is over 1 MiB');
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image');
    if (shots.length > DOSSIER_MAX_IMAGES) problems.push(`screenshots/ has ${shots.length} files (max ${DOSSIER_MAX_IMAGES})`);
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > DOSSIER_MAX_BYTES) problems.push(`screenshots/${name} is ${size} bytes (max ${DOSSIER_MAX_BYTES})`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name}: bad file name`);
    }
  }
  return problems.length > 0 ? problems.map((p) => `  - ${p}`).join('\n') : '  (no further problems found by the local listing)';
}
