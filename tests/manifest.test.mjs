import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const mk = read('.claude-plugin/marketplace.json');
const pj = read('plugins/istari/.claude-plugin/plugin.json');

test('marketplace lists istari from ./plugins/istari without a version', () => {
  assert.equal(mk.name, 'emory-studios');
  assert.equal(mk.owner.name, 'Emory Studios');
  const e = mk.plugins.find((p) => p.name === 'istari');
  assert.equal(e.source, './plugins/istari');
  assert.equal(e.version, undefined);
});

test('plugin.json: version, engines, license', () => {
  assert.equal(pj.name, 'istari');
  assert.match(pj.version, /^\d+\.\d+\.\d+$/);
  assert.equal(pj.engines['claude-code'], '>=2.1.323');
  assert.equal(pj.license, 'MIT');
});

test('every cross-marketplace dependency is allowed by the marketplace', () => {
  for (const d of pj.dependencies) {
    const m = d.split('@')[1];
    assert.ok(mk.allowCrossMarketplaceDependenciesOn.includes(m), d);
  }
});
