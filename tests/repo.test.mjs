import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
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

test('bin shims are executable in git (mode 100755)', () => {
  const out = execFileSync('git', ['ls-files', '-s', 'plugins/istari/bin'], { cwd: root, encoding: 'utf8' });
  for (const line of out.split('\n').filter((l) => l && !l.endsWith('.cmd'))) assert.ok(line.startsWith('100755'), line);
});

test('NORMS.md ships inside the plugin', () => {
  assert.ok(existsSync(join(root, 'plugins', 'istari', 'NORMS.md')));
  assert.ok(read('plugins/istari/skills/istari/SKILL.md').includes('${CLAUDE_PLUGIN_ROOT}/NORMS.md'));
});

test('both READMEs list every area command in the registry', () => {
  const commands = Object.values(loadRegistry().areas).map((a) => a.command).filter(Boolean);
  for (const f of ['README.md', 'README.es.md']) {
    const text = read(f);
    for (const c of commands) assert.ok(text.includes(`| \`${c}\` |`), `${f} table is missing ${c}`);
  }
});

test('the nova-cz credit names every skill adapted from it', () => {
  const novaRow = read('CREDITS.md').split('\n').find((l) => l.includes('nova-cz/claude-skills'));
  const skillsDir = join(root, 'plugins', 'istari', 'skills');
  for (const d of readdirSync(skillsDir)) {
    const m = /Adapted from \*([\w-]+)\* by nova-cz/.exec(read(`plugins/istari/skills/${d}/SKILL.md`));
    if (m) assert.ok(novaRow.includes(m[1]), `CREDITS nova-cz row is missing ${m[1]}`);
  }
});

test('both READMEs tell users to add every dependency marketplace before installing', () => {
  const mk = JSON.parse(read('.claude-plugin/marketplace.json'));
  const official = new Set(['claude-plugins-official']);
  const repos = { ponytail: 'DietrichGebert/ponytail', egm: 'google/elephant-goldfish-model', mattpocock: 'mattpocock/skills', 'claude-code-workflows': 'wshobson/agents', trailofbits: 'trailofbits/skills', 'ui-ux-pro-max-skill': 'nextlevelbuilder/ui-ux-pro-max-skill', emilkowalski: 'emilkowalski/skills', impeccable: 'pbakaus/impeccable', unslop: '0design/unslop-skill', marketingskills: 'coreyhaines31/marketingskills', 'anthropic-agent-skills': 'anthropics/skills' };
  for (const f of ['README.md', 'README.es.md']) {
    const text = read(f);
    for (const m of mk.allowCrossMarketplaceDependenciesOn) {
      if (official.has(m)) continue;
      assert.ok(repos[m], `no repo known for marketplace ${m}`);
      assert.ok(text.includes(`/plugin marketplace add ${repos[m]}`), `${f} misses ${repos[m]}`);
    }
  }
});
