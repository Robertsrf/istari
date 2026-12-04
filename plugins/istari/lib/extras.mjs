// Optional extras: what is not a plugin dependency (loose skills, optional plugins, the agent-browser CLI).
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export function planExtras(registry) {
  const repos = new Map();
  const plugins = [];
  for (const s of registry.skills) {
    const m = /^extra:(.+)$/.exec(s.source || '');
    if (!m) continue;
    if (m[1].includes('@')) {
      if (!plugins.includes(m[1])) plugins.push(m[1]);
    } else {
      const set = repos.get(m[1]) || new Set();
      set.add(s.id);
      repos.set(m[1], set);
    }
  }
  const steps = [];
  for (const [repo, ids] of repos) {
    steps.push({ label: `skills from ${repo}`, command: 'npx', args: ['-y', 'skills@latest', 'add', repo, '-g', '-a', 'claude-code', '-y', '--skill', ...[...ids].sort()] });
  }
  const added = new Set();
  for (const ref of plugins) {
    const mkt = ref.split('@')[1];
    const source = registry.extraMarketplaces?.[mkt];
    if (!source) throw new Error(`no marketplace source for ${ref}: add it to extraMarketplaces`);
    if (!added.has(mkt)) {
      added.add(mkt);
      steps.push({ label: `marketplace ${mkt}`, command: 'claude', args: ['plugin', 'marketplace', 'add', source] });
    }
    steps.push({ label: `plugin ${ref}`, command: 'claude', args: ['plugin', 'install', ref] });
  }
  if (plugins.includes('agent-browser@agent-browser')) {
    steps.push({ label: 'agent-browser CLI', command: 'npm', args: ['install', '-g', 'agent-browser'] });
  }
  // Windows runs these through cmd.exe: only plain tokens may reach it.
  for (const s of steps) for (const a of s.args) if (!/^[\w@./:-]+$/.test(a)) throw new Error(`unsafe argument in extras: ${a}`);
  return steps;
}

export function formatPlan(steps) {
  const lines = steps.map((s, i) => `${i + 1}. ${s.label}: ${[s.command, ...s.args].join(' ')}`);
  return `${lines.join('\n')}\n\nNothing was installed. Run again with --yes to install these.`;
}

const onWindows = process.platform === 'win32';
// npx and npm are .cmd files on Windows and need a shell; every argument here is a plain token without spaces.
const run = (command, args) => spawnSync(onWindows && /s/.test(command) ? `"${command}"` : command, args, { stdio: 'inherit', shell: onWindows });

const onPathDefault = (c) => spawnSync(onWindows ? 'where' : 'which', [c], { stdio: 'ignore' }).status === 0;

// A command's path: on PATH as is; for `claude`, also the binary of the VS Code extension (users without the CLI).
export function resolveCommand(command, { home = homedir(), onPath = onPathDefault } = {}) {
  if (onPath(command)) return command;
  if (command !== 'claude') return null;
  const ext = join(home, '.vscode', 'extensions');
  if (!existsSync(ext)) return null;
  const dirs = readdirSync(ext).filter((d) => d.startsWith('anthropic.claude-code-')).sort().reverse();
  for (const d of dirs) {
    const exe = join(ext, d, 'resources', 'native-binary', onWindows ? 'claude.exe' : 'claude');
    if (existsSync(exe)) return exe;
  }
  return null;
}

export function missingTools(steps) {
  const needed = [...new Set(steps.map((s) => s.command))];
  return needed.filter((c) => !resolveCommand(c));
}

export function runExtras(steps) {
  const missing = missingTools(steps);
  if (missing.length) {
    console.log(`Missing on PATH: ${missing.join(', ')}. Nothing was installed.`);
    return 1;
  }
  let failed = 0;
  for (const s of steps) {
    const ok = run(resolveCommand(s.command), s.args).status === 0;
    if (!ok) failed++;
    console.log(`${ok ? '✅' : '❌'} ${s.label}`);
  }
  return failed ? 1 : 0;
}
