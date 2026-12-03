import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../plugins/istari/skills', import.meta.url));
const skills = existsSync(root) ? readdirSync(root).filter((d) => existsSync(join(root, d, 'SKILL.md'))) : [];

test('the director skill exists', () => assert.ok(skills.includes('istari')));

for (const dir of skills) {
  test(`skill ${dir}: frontmatter, invocation, markers and language`, () => {
    const text = readFileSync(join(root, dir, 'SKILL.md'), 'utf8');
    const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1];
    const name = (fm.match(/^name:\s*(.+)$/m) || [])[1]?.trim();
    const desc = (fm.match(/^description:\s*(.+)$/m) || [])[1]?.trim() ?? '';
    assert.equal(name, dir);
    assert.ok(desc.length >= 1 && desc.length <= 1024, `description length ${desc.length}`);
    const manual = /^disable-model-invocation:\s*true\s*$/m.test(fm);
    assert.equal(manual, dir !== 'istari', dir === 'istari' ? 'only the director auto-invokes' : 'areas are manual');
    assert.ok(text.includes('<!-- istari:routing:start -->') && text.includes('<!-- istari:routing:end -->'));
    assert.ok(text.includes("Reply in the user's language"));
  });
}

import { loadRegistry } from '../plugins/istari/lib/registry.mjs';

test('every plugin:skill id cited in skill prose exists in the registry', () => {
  const ids = new Set(loadRegistry().skills.map((s) => s.id));
  const prefixes = new Set([...ids].filter((i) => i.includes(':')).map((i) => i.split(':')[0]));
  const bad = [];
  for (const dir of skills) {
    const text = readFileSync(join(root, dir, 'SKILL.md'), 'utf8')
      .replace(/<!-- istari:routing:start -->[\s\S]*?<!-- istari:routing:end -->/, '');
    for (const [, id] of text.matchAll(/`([a-z0-9-]+:[a-z0-9-]+)`/g)) if (prefixes.has(id.split(':')[0]) && !ids.has(id)) bad.push(`${dir}: ${id}`);
  }
  assert.deepEqual(bad, []);
});

test('skill prose never tells the model to run an /istari: command (areas are read, not invoked)', () => {
  const bad = [];
  for (const dir of skills) {
    const text = readFileSync(join(root, dir, 'SKILL.md'), 'utf8')
      .replace(/<!-- istari:routing:start -->[\s\S]*?<!-- istari:routing:end -->/, '');
    for (const [m] of text.matchAll(/`\/istari:[a-z-]+`/g)) bad.push(`${dir}: ${m}`);
  }
  assert.deepEqual(bad, []);
});
