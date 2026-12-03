// Optional extras: what is not a plugin dependency (loose skills, optional plugins, the agent-browser CLI).
import { spawnSync } from 'node:child_process';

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
const run = (command, args) => spawnSync(command, args, { stdio: 'inherit', shell: onWindows });

export function missingTools(steps) {
  const needed = [...new Set(steps.map((s) => s.command))];
  return needed.filter((c) => spawnSync(onWindows ? 'where' : 'which', [c], { stdio: 'ignore' }).status !== 0);
}

export function runExtras(steps) {
  const missing = missingTools(steps);
  if (missing.length) {
    console.log(`Missing on PATH: ${missing.join(', ')}. Nothing was installed.`);
    return 1;
  }
  let failed = 0;
  for (const s of steps) {
    const ok = run(s.command, s.args).status === 0;
    if (!ok) failed++;
    console.log(`${ok ? '✅' : '❌'} ${s.label}`);
  }
  return failed ? 1 : 0;
}
