import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { indexSkills, locate, doctor, formatDoctor } from '../plugins/istari/lib/skills-index.mjs';

const skill = (dir, name, extra = '') => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'SKILL.md'), `---\nname: ${name}\ndescription: test\n${extra}---\nbody\n`);
};

function makeHome({ plugins = {}, loose = [], installed } = {}) {
  const home = mkdtempSync(join(tmpdir(), 'istari-home-'));
  const pdir = join(home, '.claude', 'plugins');
  mkdirSync(pdir, { recursive: true });
  const entries = {};
  for (const [key, p] of Object.entries(plugins)) {
    const installPath = join(home, p.dir || key.split('@')[0]);
    mkdirSync(join(installPath, '.claude-plugin'), { recursive: true });
    const manifest = { name: key.split('@')[0] };
    if (p.skillsArray) manifest.skills = p.skills.map((s) => `./custom/${s}`);
    writeFileSync(join(installPath, '.claude-plugin', 'plugin.json'), JSON.stringify(manifest));
    for (const s of p.skills || []) skill(join(installPath, p.skillsArray ? 'custom' : 'skills', s), s, p.extra || '');
    entries[key] = [{ installPath }];
  }
  writeFileSync(join(pdir, 'installed_plugins.json'), installed ?? JSON.stringify({ version: 2, plugins: entries }));
  for (const s of loose) skill(join(home, '.claude', 'skills', s), s);
  return home;
}

const reg = (skills, competitors = []) => ({ areas: {}, competitors, skills });

test('plugin skills (from a skills array) and loose skills are indexed; a loose copy is a duplicate', () => {
  const home = makeHome({ plugins: { 'mattpocock-skills@mattpocock': { skills: ['tdd'], skillsArray: true } }, loose: ['tdd'] });
  const idx = indexSkills({ home });
  assert.ok(idx.has('mattpocock-skills:tdd') && idx.has('tdd'));
  assert.deepEqual(doctor({ home, registry: reg([]) }).duplicates, [{ name: 'tdd', ids: ['tdd', 'mattpocock-skills:tdd'] }]);
});

test('an empty home does not throw and reports everything missing', () => {
  const home = mkdtempSync(join(tmpdir(), 'istari-empty-'));
  assert.equal(indexSkills({ home }).size, 0);
  const r = doctor({ home, registry: reg([{ id: 'p:a', source: 'plugin:p@m', invocation: 'skill' }]) });
  assert.deepEqual(r.missing, ['p:a']);
});

test('a broken installed_plugins.json does not throw', () => {
  const home = makeHome({ installed: '{' });
  assert.doesNotThrow(() => indexSkills({ home }));
});

test('locate returns the exact path under a folder with double spaces', () => {
  const home = makeHome({ plugins: { 'plug@m': { skills: ['skill-a'], dir: join('Mis proyectos  web', 'plug') } } });
  const p = locate('plug:skill-a', { home });
  assert.ok(p.includes('Mis proyectos  web'));
  assert.ok(p.endsWith('SKILL.md'));
  assert.equal(locate('skill-a', { home }), p, 'an id without prefix falls back to any plugin');
  assert.equal(locate('nope', { home }), null);
});

test('installed competitors are reported', () => {
  const home = makeHome({ plugins: { 'ingenieria-pro@nova-cz-skills': { skills: ['ingenieria-pro'] } } });
  assert.deepEqual(doctor({ home, registry: reg([], ['ingenieria-pro']) }).competitors, ['ingenieria-pro@nova-cz-skills']);
});

test('agent, hook and mcp entries count as present when their plugin is installed', () => {
  const entries = [
    { id: 'egm:egm-synthesizer', source: 'plugin:egm@egm', invocation: 'agent' },
    { id: 'security-guidance', source: 'plugin:security-guidance@o', invocation: 'hook' },
    { id: 'context7', source: 'extra:context7@o', invocation: 'mcp' },
    { id: 'builtin:x', source: 'builtin', invocation: 'command' },
  ];
  const withEgm = makeHome({ plugins: { 'egm@egm': {} } });
  assert.deepEqual(doctor({ home: withEgm, registry: reg(entries) }).missing, ['security-guidance', 'context7']);
});

test('critical entries present on disk are reported', () => {
  const home = makeHome({ loose: ['chief-of-staff'] });
  const r = doctor({ home, registry: reg([{ id: 'chief-of-staff', source: 'extra:mattpocock/skills', invocation: 'skill', risk: 'critical' }]) });
  assert.deepEqual(r.critical, ['chief-of-staff']);
});

test('disable-model-invocation is read from the frontmatter', () => {
  const home = makeHome({ plugins: { 'p@m': { skills: ['a'], extra: 'disable-model-invocation: true\n' } }, loose: ['b'] });
  const idx = indexSkills({ home });
  assert.equal(idx.get('p:a').disableModelInvocation, true);
  assert.equal(idx.get('b').disableModelInvocation, false);
});

test('formatDoctor says OK when nothing is wrong', () => {
  assert.match(formatDoctor({ missing: [], duplicates: [], competitors: [], critical: [], blocked: [], candidates: [] }), /OK/);
});

test('the CLI: locate exits 1 for an unknown id, doctor always exits 0', () => {
  const cli = fileURLToPath(new URL('../plugins/istari/lib/cli.mjs', import.meta.url));
  const home = mkdtempSync(join(tmpdir(), 'istari-cli-'));
  const env = { ...process.env, HOME: home, USERPROFILE: home };
  assert.throws(() => execFileSync(process.execPath, [cli, 'locate', 'nope'], { env, stdio: 'pipe' }), (e) => e.status === 1);
  assert.doesNotThrow(() => execFileSync(process.execPath, [cli, 'doctor'], { env, stdio: 'pipe' }));
});

test('doctor lists a missing skill once even if it serves two steps', () => {
  const home = mkdtempSync(join(tmpdir(), 'istari-empty2-'));
  const two = [{ id: 'p:a', source: 'plugin:p@m', invocation: 'skill', step: 'x' }, { id: 'p:a', source: 'plugin:p@m', invocation: 'skill', step: 'y' }];
  assert.deepEqual(doctor({ home, registry: reg(two) }).missing, ['p:a']);
});

test('a registry skill that is now disable-model-invocation is reported as blocked', () => {
  const home = makeHome({ plugins: { 'p@m': { skills: ['a'], extra: 'disable-model-invocation: true\n' } } });
  const r = doctor({ home, registry: reg([{ id: 'p:a', source: 'plugin:p@m', invocation: 'skill' }]) });
  assert.deepEqual(r.blocked, ['p:a']);
});

test('skills of dependency plugins missing from the registry are candidates; other plugins are not', () => {
  const home = makeHome({ plugins: { 'p@m': { skills: ['a', 'b'] }, 'other@x': { skills: ['c'] } } });
  const r = doctor({ home, registry: reg([{ id: 'p:a', source: 'plugin:p@m', invocation: 'skill' }]), pluginJson: { dependencies: ['p@m'] } });
  assert.deepEqual(r.candidates, ['p:b']);
});

test('a plugin disabled in settings.json does not count as installed', () => {
  const home = makeHome({ plugins: { 'egm@egm': {} } });
  writeFileSync(join(home, '.claude', 'settings.json'), JSON.stringify({ enabledPlugins: { 'egm@egm': false } }));
  const r = doctor({ home, registry: reg([{ id: 'egm:egm-synthesizer', source: 'plugin:egm@egm', invocation: 'agent' }]) });
  assert.deepEqual(r.missing, ['egm:egm-synthesizer']);
});

test('a manifest whose skills field is a string is read as one path', () => {
  const home = mkdtempSync(join(tmpdir(), 'istari-str-'));
  const root = join(home, 'plug');
  mkdirSync(join(root, '.claude-plugin'), { recursive: true });
  writeFileSync(join(root, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'plug', skills: './custom' }));
  skill(join(root, 'custom', 'one'), 'one');
  mkdirSync(join(home, '.claude', 'plugins'), { recursive: true });
  writeFileSync(join(home, '.claude', 'plugins', 'installed_plugins.json'), JSON.stringify({ plugins: { 'plug@m': [{ installPath: root }] } }));
  assert.ok(indexSkills({ home }).has('plug:one'));
});

test('a prefixed read-file id falls back to the loose copy with the same name', () => {
  const home = makeHome({ loose: ['to-spec'] });
  assert.ok(locate('mattpocock-skills:to-spec', { home }).endsWith(join('to-spec', 'SKILL.md')));
  const r = doctor({ home, registry: reg([{ id: 'mattpocock-skills:to-spec', source: 'plugin:mattpocock-skills@mattpocock', invocation: 'read-file' }]) });
  assert.deepEqual(r.missing, []);
});
