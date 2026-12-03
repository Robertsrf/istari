import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildStandalone } from '../scripts/eval-build.mjs';

test('the standalone copy keeps skills, agents, hooks and evals but drops dependencies and old results', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'istari-eval-')), 'istari');
  buildStandalone(out);
  const pj = JSON.parse(readFileSync(join(out, '.claude-plugin', 'plugin.json'), 'utf8'));
  assert.equal(pj.dependencies, undefined);
  assert.equal(pj.name, 'istari');
  for (const p of ['skills/istari/SKILL.md', 'agents/istari-reviewer.md', 'hooks/hooks.json', 'evals/no-stack-assumption/prompt.md']) assert.ok(existsSync(join(out, p)), p);
  assert.ok(!existsSync(join(out, 'evals', 'results')));
});
