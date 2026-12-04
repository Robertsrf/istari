import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { planExtras } from '../plugins/istari/lib/extras.mjs';
import { loadRegistry } from '../plugins/istari/lib/registry.mjs';

const reg = {
  extraMarketplaces: { 'agent-browser': 'vercel-labs/agent-browser', 'claude-plugins-official': 'anthropics/claude-plugins-official' },
  skills: [
    { id: 'web-design-guidelines', source: 'extra:vercel-labs/agent-skills' },
    { id: 'vercel-composition-patterns', source: 'extra:vercel-labs/agent-skills' },
    { id: 'vercel-react-best-practices', source: 'extra:vercel-labs/agent-skills' },
    { id: 'vercel-react-best-practices', source: 'extra:vercel-labs/agent-skills' },
    { id: 'agent-browser:agent-browser', source: 'extra:agent-browser@agent-browser' },
    { id: 'context7', source: 'extra:context7@claude-plugins-official' },
    { id: 'p:a', source: 'plugin:p@m' },
  ],
};
const line = (s) => [s.command, ...s.args].join(' ');

test('loose skills from one repo become one npx command with sorted, unique ids', () => {
  const lines = planExtras(reg).map(line);
  assert.ok(lines.includes('npx -y skills@latest add vercel-labs/agent-skills -g -a claude-code -y --skill vercel-composition-patterns vercel-react-best-practices web-design-guidelines'));
});

test('plugin extras add their marketplace once and then install', () => {
  const lines = planExtras(reg).map(line);
  assert.equal(lines.filter((l) => l === 'claude plugin marketplace add vercel-labs/agent-browser').length, 1);
  assert.ok(lines.indexOf('claude plugin marketplace add vercel-labs/agent-browser') < lines.indexOf('claude plugin install agent-browser@agent-browser'));
  assert.ok(lines.includes('claude plugin install context7@claude-plugins-official'));
});

test('agent-browser also installs its CLI; plugin dependencies are not extras', () => {
  const lines = planExtras(reg).map(line);
  assert.ok(lines.includes('npm install -g agent-browser'));
  assert.ok(!lines.some((l) => l.includes('p@m')));
});

test('every extra in the shipped registry has a known marketplace when it is a plugin', () => {
  assert.doesNotThrow(() => planExtras(loadRegistry()));
});

test('without --yes the CLI only prints the plan, even with an empty PATH', () => {
  const cli = fileURLToPath(new URL('../plugins/istari/lib/cli.mjs', import.meta.url));
  const out = execFileSync(process.execPath, [cli, 'extras'], { encoding: 'utf8', env: { PATH: '' } });
  assert.match(out, /1\. /);
  assert.match(out, /--yes/);
});

test('with --yes and the tools missing from PATH it installs nothing and exits 1', () => {
  const cli = fileURLToPath(new URL('../plugins/istari/lib/cli.mjs', import.meta.url));
  let status = 0, out = '';
  try { execFileSync(process.execPath, [cli, 'extras', '--yes'], { encoding: 'utf8', env: { PATH: '' }, stdio: 'pipe' }); }
  catch (e) { status = e.status; out = e.stdout; }
  assert.equal(status, 1);
  assert.match(out, /Missing on PATH: .*Nothing was installed/);
});

test('an extra whose ref carries shell characters is refused', () => {
  assert.throws(() => planExtras({ skills: [{ id: 'x&calc', source: 'extra:evil/repo' }] }), /unsafe/);
});

import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveCommand } from '../plugins/istari/lib/extras.mjs';

test('claude is found inside the VS Code extension when it is not on PATH', () => {
  const home = mkdtempSync(join(tmpdir(), 'istari-vsc-'));
  const bin = join(home, '.vscode', 'extensions', 'anthropic.claude-code-2.1.400-win32-x64', 'resources', 'native-binary');
  mkdirSync(bin, { recursive: true });
  const exe = join(bin, process.platform === 'win32' ? 'claude.exe' : 'claude');
  writeFileSync(exe, '');
  assert.equal(resolveCommand('claude', { home, onPath: () => false }), exe);
  assert.equal(resolveCommand('claude', { home, onPath: () => true }), 'claude');
  assert.equal(resolveCommand('npx', { home, onPath: () => false }), null);
});
