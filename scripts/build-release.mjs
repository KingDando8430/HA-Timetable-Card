#!/usr/bin/env node
// Builds the release asset into build/:
//
//   timetable-card.zip  timetable-card.js in the root, translations/ next to it.
//                       The Marketplace installs it from Home Assistant 2026.12 on.
//
// Usage: node scripts/build-release.mjs [--expect <version>]
//   --expect fails the build when the version inside dist/timetable-card.js differs (e.g. a wrong tag).

import { readFileSync, mkdirSync, rmSync, cpSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const out  = join(root, 'build');

const fail = (msg) => { console.error(`build-release: ${msg}`); process.exit(1); };

// ── Version check ───────────────────────────────────────────────
const source  = readFileSync(join(dist, 'timetable-card.js'), 'utf8');
const version = /const TC_VERSION = '([^']+)';/.exec(source)?.[1];
if (!version) fail('TC_VERSION not found in dist/timetable-card.js');
const i = process.argv.indexOf('--expect');
if (i !== -1) {
  const expected = (process.argv[i + 1] || '').replace(/^v/, '');
  if (expected !== version) fail(`dist/timetable-card.js is v${version}, but v${expected} was expected`);
}

// ── Translations must exist and be valid JSON ───────────────────
const tdir  = join(dist, 'translations');
const files = readdirSync(tdir).filter((f) => f.endsWith('.json'));
if (!files.includes('en.json')) fail('translations/en.json is missing');
for (const f of files) {
  try { JSON.parse(readFileSync(join(tdir, f), 'utf8')); }
  catch (e) { fail(`translations/${f} is not valid JSON: ${e.message}`); }
}

// ── ZIP: timetable-card.js in the root, translations/ next to it ─
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'zip'), { recursive: true });
cpSync(join(dist, 'timetable-card.js'), join(out, 'zip', 'timetable-card.js'));
cpSync(tdir, join(out, 'zip', 'translations'), { recursive: true });
execFileSync('zip', ['-r', '-X', '../timetable-card.zip', '.'], { cwd: join(out, 'zip'), stdio: 'inherit' });
rmSync(join(out, 'zip'), { recursive: true, force: true });

console.log(`build-release: v${version}  timetable-card.zip  ${statSync(join(out, 'timetable-card.zip')).size} bytes`);
