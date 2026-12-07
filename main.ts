// Senja Cup hand-in (Node 22, standard library only): the entry is the
// static game in this directory's game/ folder plus the screenshots/ the
// maker took of it. This program copies both into /output (or
// $MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json,
// the summary the judge reads, using the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// 1. Copy the game and the screenshots into the output directory.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// 2. Build the dossier under the scorer's caps, and print every refusal
//    instead of only the first one if the library stops early.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Senja Cup handed in: ' + join(out, 'dossier.json') + ' written.');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(listRefusals(out, caps, err));
  process.exitCode = 1;
}

// ---- refusal reporting (my own walk of the same rules buildDossier uses) ----

// Every problem buildDossier could raise for `dir` under `caps`, one line
// each: caps it is over, files the rules reject, or pieces that are missing.
function listRefusals(dir, caps, err) {
  const found = [];
  const fmt = (v) => v.toLocaleString('en-US');
  const tree = join(dir, 'game');
  const shots = join(dir, 'screenshots');
  const entries = (path, label) => {
    try { return readdirSync(path, { withFileTypes: true }); }
    catch { found.push(`dossier: ${label} cannot be read`); return []; }
  };

  // game/: plain files only, within the file/byte/path caps, index.html present.
  if (!isDir(tree)) {
    found.push('dossier: game/ is missing or not a directory');
  } else {
    let count = 0, bytes = 0, indexBytes = -1;
    const stack = [''];
    while (stack.length) {
      const rel = stack.pop();
      for (const e of entries(rel ? join(tree, rel) : tree, `game/${rel}`)) {
        const relPath = rel ? `${rel}/${e.name}` : e.name;
        count++;
        if (Buffer.byteLength(relPath) > caps.game_path_max_bytes) {
          found.push(`dossier cap: game/${relPath} is a path of ${fmt(Buffer.byteLength(relPath))} bytes (max ${fmt(caps.game_path_max_bytes)})`);
        }
        const st = lstatSync(join(tree, relPath));
        if (st.isDirectory()) stack.push(relPath);
        else if (st.isFile()) {
          bytes += st.size;
          if (relPath === 'index.html') indexBytes = st.size;
        } else found.push(`dossier: game/${relPath} is not a plain file`);
      }
    }
    if (count > caps.game_max_files) found.push(`dossier cap: game/ has ${fmt(count)} entries (max ${fmt(caps.game_max_files)})`);
    if (bytes > caps.game_max_bytes) found.push(`dossier cap: game/ is ${fmt(bytes)} bytes (max ${fmt(caps.game_max_bytes)})`);
    if (indexBytes === -1) found.push('dossier: game/index.html is missing');
    else if (indexBytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html is ${fmt(indexBytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  // screenshots/: 1-4 PNG/JPEG files under the byte cap.
  if (!isDir(shots)) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const names = entries(shots, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name).sort();
    if (names.length === 0) found.push('dossier: screenshots/ holds no image');
    if (names.length > caps.screenshots.max) found.push(`dossier cap: screenshots/ has ${names.length} files (max ${caps.screenshots.max})`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: bad file name`);
      }
      const path = join(shots, name);
      if (lstatSync(path).size > caps.screenshots.max_bytes) {
        found.push(`dossier cap: screenshots/${name} is ${fmt(lstatSync(path).size)} bytes (max ${fmt(caps.screenshots.max_bytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      const isPng = head.equals(png);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }

  const head = found.length === 0
    ? 'main.ts: no dossier.json written: ' + err.message
    : 'main.ts: no dossier.json written: buildDossier refuses this entry (' +
      found.length + (found.length === 1 ? ' reason' : ' reasons') + '):';
  return [head, ...found.map((l) => '  ' + l), `(buildDossier stopped at: ${err.message})`].join('\n');
}

function isDir(path) {
  try { return lstatSync(path).isDirectory(); }
  catch { return false; }
}
