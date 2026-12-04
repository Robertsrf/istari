import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildContext, BASE_CONTEXT } from '../plugins/istari/hooks/session-start.mjs';

const tmp = () => mkdtempSync(join(tmpdir(), 'istari-hook-'));
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

function repoWithMap(meta) {
  const dir = tmp();
  git(dir, 'init', '-q');
  git(dir, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'one');
  const first = git(dir, 'rev-parse', 'HEAD');
  writeFileSync(join(dir, 'code.js'), 'export const a = 1;');
  git(dir, 'add', 'code.js');
  git(dir, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'two');
  mkdirSync(join(dir, '.istari', 'map'), { recursive: true });
  writeFileSync(join(dir, '.istari', 'map', 'meta.json'), meta ?? JSON.stringify({ commit: first }));
  writeFileSync(join(dir, '.istari', 'map', 'INDEX.md'), '# map');
  return dir;
}

test('outside a git repo the context is the fixed text, at most 15 lines', () => {
  const ctx = buildContext({ cwd: tmp() });
  assert.equal(ctx, BASE_CONTEXT);
  assert.ok(ctx.split('\n').length <= 15);
  assert.ok(ctx.includes("Reply in the user's language."));
});

test('a map one commit behind adds the staleness line', () => {
  assert.ok(buildContext({ cwd: repoWithMap() }).endsWith('is 1 commits behind; suggest /istari:map update.'));
});

test('a broken meta.json gives the age-unknown line and does not throw', () => {
  assert.equal(buildContext({ cwd: repoWithMap('{') }), `${BASE_CONTEXT}
- Project map: read .istari/map/INDEX.md before searching the code (age unknown).`);
});

test('the hook prints SessionStart JSON', () => {
  const script = fileURLToPath(new URL('../plugins/istari/hooks/session-start.mjs', import.meta.url));
  const out = JSON.parse(execFileSync(process.execPath, [script], { cwd: tmp(), encoding: 'utf8' }));
  assert.equal(out.hookSpecificOutput.hookEventName, 'SessionStart');
  assert.equal(out.hookSpecificOutput.additionalContext, BASE_CONTEXT);
});

import { symlinkSync, cpSync } from 'node:fs';

test('the hook still prints its JSON when run through a junction or symlink', () => {
  const hooks = fileURLToPath(new URL('../plugins/istari/hooks', import.meta.url));
  const link = join(tmp(), 'linked-hooks');
  symlinkSync(hooks, link, 'junction');
  const out = execFileSync(process.execPath, [join(link, 'session-start.mjs')], { cwd: tmp(), encoding: 'utf8' });
  assert.equal(JSON.parse(out).hookSpecificOutput.hookEventName, 'SessionStart');
});

test('a meta.json commit that looks like a git option is ignored', () => {
  assert.equal(buildContext({ cwd: repoWithMap(JSON.stringify({ commit: '--output=pwned' })) }), `${BASE_CONTEXT}
- Project map: read .istari/map/INDEX.md before searching the code (age unknown).`);
});

test('the always-on context carries the backup rule for missing skills', () => {
  assert.match(BASE_CONTEXT, /missing.*backup.*say so in one line/i);
});
