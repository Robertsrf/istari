import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { loadRegistry } from '../plugins/istari/lib/registry.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf8');

test('plugin.json version matches the first CHANGELOG entry', () => {
  const version = JSON.parse(read('plugins/istari/.claude-plugin/plugin.json')).version;
  const first = (read('CHANGELOG.md').match(/^## \[(\d+\.\d+\.\d+)\]/m) || [])[1];
  assert.equal(first, version);
});

test('every source in the registry, and nova-cz, is credited', () => {
  const credits = read('CREDITS.md');
  const repos = new Set(loadRegistry().skills.map((s) => s.repo).filter(Boolean));
  repos.add('nova-cz/claude-skills');
  for (const r of repos) assert.ok(credits.includes(r), `CREDITS.md is missing ${r}`);
});

const words = join(root, 'tests', 'private-words.local.txt');
test('no tracked file contains private names', { skip: existsSync(words) ? false : 'create tests/private-words.local.txt to enable' }, () => {
  const list = read('tests/private-words.local.txt').split(/\r?\n/).map((w) => w.trim().toLowerCase()).filter(Boolean);
  const files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
  const hits = [];
  for (const f of files) {
    const text = readFileSync(join(root, f), 'utf8').toLowerCase();
    for (const w of list) if (text.includes(w)) hits.push(`${f}: ${w}`);
  }
  assert.deepEqual(hits, []);
});

test('README exists in English and Spanish with the install command', () => {
  for (const f of ['README.md', 'README.es.md']) assert.ok(read(f).includes('/plugin install istari@emory-studios'), f);
});
