#!/usr/bin/env node
// Keeps clients/dashboard-prototype/INDEX.md, the map agents read before they search, in step with the files: every
// source and test file of the prototype is named in it, and every `src/...` or `tests/...` path it names exists.
// Descriptions are not checked.
//
//   node scripts/check-prototype-index.mjs
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

process.chdir(resolve(import.meta.dirname, '../clients/dashboard-prototype'));

const git = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', 'src', 'tests'], {
  encoding: 'utf8',
});
if (git.status !== 0) {
  console.error(`check-prototype-index: git ls-files failed: ${git.stderr ?? git.error}`);
  process.exit(1);
}

const files = git.stdout
  .split('\n')
  .filter((f) => /^(src\/.*\.tsx?|tests\/.*\.spec\.ts)$/.test(f) && !f.endsWith('.d.ts') && existsSync(f));

// A path with a placeholder (`<language>`) is a pattern, not a file.
const named = new Set(
  [...readFileSync('INDEX.md', 'utf8').matchAll(/`((?:src|tests)\/[^`\s<*]*)`/g)].map((m) => m[1]),
);

const missing = files.filter((f) => !named.has(f));
const stale = [...named].filter((f) => !existsSync(f));

for (const f of missing) console.log(`not in INDEX.md: ${f}`);
for (const f of stale) console.log(`in INDEX.md but gone: ${f}`);
console.log(`prototype index: ${files.length} files, ${missing.length} missing, ${stale.length} stale`);
process.exitCode = missing.length || stale.length ? 1 : 0;
