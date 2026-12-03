import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadRegistry, validateRegistry } from '../plugins/istari/lib/registry.mjs';

const pj = JSON.parse(readFileSync(new URL('../plugins/istari/.claude-plugin/plugin.json', import.meta.url), 'utf8'));

const areas = {
  core: { command: null, summary: 'core', steps: ['verify'] },
  engineering: { command: '/istari:engineering', summary: 'eng', steps: ['build', 'debug'] },
};
const entry = (id, over = {}) => ({
  id, source: 'plugin:p@m', repo: 'o/r', area: 'engineering', step: 'build',
  role: 'tool', invocation: 'skill', license: 'MIT', risk: 'ok', notes: '', ...over,
});
const tit = (id) => entry(id, { role: 'titular' });
const regWith = (skills) => ({ version: 1, areas, competitors: [], skills });
const deps = { dependencies: ['p@m'] };

test('a valid registry has no errors', () => {
  assert.deepEqual(validateRegistry(regWith([tit('p:a')]), deps), []);
});
test('the same skill twice in one step is reported', () => {
  assert.ok(validateRegistry(regWith([entry('p:a'), entry('p:a')]), deps).includes('duplicate entry: p:a in engineering/build'));
});
test('the same skill may serve two steps', () => {
  assert.deepEqual(validateRegistry(regWith([entry('p:a', { role: 'suplente' }), entry('p:a', { step: 'debug', role: 'suplente' })]), deps), []);
});
test('unknown area or a step outside the area is reported', () => {
  const errs = validateRegistry(regWith([entry('p:a', { area: 'nope' }), entry('p:b', { step: 'verify' })]), deps);
  assert.ok(errs.includes('p:a: unknown area nope'));
  assert.ok(errs.includes('p:b: step verify is not in engineering'));
});
test('bad enums are reported', () => {
  const errs = validateRegistry(regWith([entry('p:a', { role: 'boss', invocation: 'magic', risk: 'huge' })]), deps);
  assert.ok(errs.includes('p:a: bad role boss'));
  assert.ok(errs.includes('p:a: bad invocation magic'));
  assert.ok(errs.includes('p:a: bad risk huge'));
});
test('two titulars in one step name the area and the step', () => {
  const errs = validateRegistry(regWith([tit('p:x'), tit('p:y')]), deps);
  assert.ok(errs.includes('engineering/build: 2 titulars (p:x, p:y)'));
});
test('two backups in one step are reported', () => {
  const errs = validateRegistry(regWith([entry('p:x', { role: 'suplente' }), entry('p:y', { role: 'suplente' })]), deps);
  assert.ok(errs.includes('engineering/build: 2 suplentes (p:x, p:y)'));
});
test('repo and license are required except for builtin', () => {
  const errs = validateRegistry(regWith([entry('p:a', { repo: '', license: '' }),
    entry('builtin:x', { source: 'builtin', repo: '', license: '' })]), deps);
  assert.ok(errs.includes('p:a: missing repo'));
  assert.ok(errs.includes('p:a: missing license'));
  assert.ok(!errs.some((e) => e.startsWith('builtin:x')));
});
test('a bad source is reported', () => {
  assert.ok(validateRegistry(regWith([entry('p:a', { source: 'somewhere' })]), deps).includes('p:a: bad source somewhere'));
});
test('a plugin source missing from dependencies is reported', () => {
  assert.ok(validateRegistry(regWith([entry('q:a', { source: 'plugin:q@m' })]), deps)
    .includes('q:a: plugin q@m is not in plugin.json dependencies'));
});
test('a dependency nobody uses is reported', () => {
  assert.ok(validateRegistry(regWith([]), { dependencies: ['egm@egm'] }).includes('unused dependency: egm@egm'));
});
test('critical risk requires the excluded role', () => {
  assert.ok(validateRegistry(regWith([entry('p:a', { risk: 'critical' })]), deps)
    .includes('p:a: critical risk must use role excluded'));
});
test('the shipped registry is valid against the shipped plugin.json', () => {
  assert.deepEqual(validateRegistry(loadRegistry(), pj), []);
});
