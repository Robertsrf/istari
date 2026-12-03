import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderAreaTable, renderAreasTable, syncBlocks } from '../plugins/istari/lib/routing.mjs';
import { loadRegistry } from '../plugins/istari/lib/registry.mjs';

const e = (id, step, role, invocation = 'skill') => ({ id, step, role, invocation, area: 'engineering' });
const reg = {
  areas: {
    core: { command: null, summary: 'core', steps: ['verify'] },
    engineering: { command: '/istari:engineering', summary: 'Build code', steps: ['understand', 'build', 'debug'] },
  },
  skills: [
    e('p:tdd', 'build', 'titular'), e('p:spec', 'understand', 'titular', 'read-file'),
    e('p:old', 'build', 'suplente'), e('p:lint', 'build', 'tool', 'agent'), e('p:bad', 'build', 'excluded'),
    { id: 'p:v', area: 'core', step: 'verify', role: 'titular', invocation: 'skill' },
    e('builtin:web-search', 'understand', 'suplente', 'tool'),
  ],
};
const START = '<!-- istari:routing:start -->', END = '<!-- istari:routing:end -->';

test('area table follows step order and shows how to call each skill', () => {
  const t = renderAreaTable(reg, 'engineering');
  assert.match(t, /^\| Step \| Titular \| Backup \| Also \| How to call \|/);
  assert.ok(t.indexOf('understand') < t.indexOf('build'));
  assert.ok(!t.includes('debug'), 'steps without entries are omitted');
  assert.ok(t.includes('read: `istari-locate p:spec`'));
  assert.ok(t.includes('Agent `p:lint`'));
  assert.ok(!t.includes('p:bad'), 'excluded never appears');
  assert.ok(t.includes('built-in tool'), 'built-in tools are not user commands');
});

test('areas table lists only areas with a command', () => {
  const t = renderAreasTable(reg);
  assert.ok(t.includes('/istari:engineering'));
  assert.ok(!t.includes('| core'));
});

function tmpPlugin(body) {
  const root = mkdtempSync(join(tmpdir(), 'istari-'));
  mkdirSync(join(root, 'skills', 'engineering'), { recursive: true });
  writeFileSync(join(root, 'skills', 'engineering', 'SKILL.md'), body);
  return root;
}

test('syncBlocks replaces only the text between markers', () => {
  const root = tmpPlugin(`top\n${START}\nSTALE\n${END}\nbottom\n`);
  const { changed } = syncBlocks(root, reg, { write: true });
  assert.equal(changed.length, 1);
  const text = readFileSync(join(root, 'skills', 'engineering', 'SKILL.md'), 'utf8');
  assert.ok(text.startsWith('top\n') && text.endsWith('\nbottom\n'));
  assert.ok(text.includes('p:tdd') && !text.includes("STALE"));
  assert.deepEqual(syncBlocks(root, reg, { write: false }).changed, [], 'second run finds nothing to change');
});

test('check mode reports a stale block without writing it', () => {
  const root = tmpPlugin(`${START}\nSTALE\n${END}\n`);
  assert.equal(syncBlocks(root, reg, { write: false }).changed.length, 1);
  assert.ok(readFileSync(join(root, 'skills', 'engineering', 'SKILL.md'), 'utf8').includes('STALE'));
});

test('the routing blocks committed in the repo are up to date', () => {
  const root = fileURLToPath(new URL('../plugins/istari', import.meta.url));
  assert.deepEqual(syncBlocks(root, loadRegistry(), { write: false }).changed, []);
});

test('syncBlocks writes the core table into council and review', () => {
  const root = mkdtempSync(join(tmpdir(), 'istari-'));
  for (const s of ['council', 'review']) {
    mkdirSync(join(root, 'skills', s), { recursive: true });
    writeFileSync(join(root, 'skills', s, 'SKILL.md'), `${START}\n${END}\n`);
  }
  assert.equal(syncBlocks(root, reg, { write: true }).changed.length, 2);
  assert.ok(readFileSync(join(root, 'skills', 'review', 'SKILL.md'), 'utf8').includes('p:v'));
});

test('the council table shows only council voices, not verify', () => {
  const r = { ...reg, areas: { ...reg.areas, core: { command: null, summary: 'core', steps: ['simplicity-review', 'verify'] } },
    skills: [...reg.skills, { id: 'p:simple', area: 'core', step: 'simplicity-review', role: 'titular', invocation: 'skill' }] };
  const root = mkdtempSync(join(tmpdir(), 'istari-'));
  for (const s of ['council', 'review']) { mkdirSync(join(root, 'skills', s), { recursive: true }); writeFileSync(join(root, 'skills', s, 'SKILL.md'), `${START}\n${END}\n`); }
  syncBlocks(root, r, { write: true });
  const council = readFileSync(join(root, 'skills', 'council', 'SKILL.md'), 'utf8');
  assert.ok(council.includes('p:simple') && !council.includes('p:v'));
  assert.ok(readFileSync(join(root, 'skills', 'review', 'SKILL.md'), 'utf8').includes('p:v'));
});
