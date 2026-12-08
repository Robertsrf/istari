#!/usr/bin/env node
// istari-locate <id> | istari-doctor | istari-map <symbols|meta|stale|check|html> [root] | istari-extras [--yes] | istari-usage [session]
import { homedir } from 'node:os';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { loadRegistry } from './registry.mjs';
import { locate, doctor, formatDoctor } from './skills-index.mjs';
import { buildSymbolIndex, renderSymbols, mapStatus, checkMap } from './map.mjs';
import { planExtras, formatPlan, runExtras } from './extras.mjs';
import { renderMapHtml } from './map-html.mjs';
import { usageReport } from './usage.mjs';

const [cmd, ...args] = process.argv.slice(2);
const home = homedir();
const pluginJson = () => JSON.parse(readFileSync(new URL('../.claude-plugin/plugin.json', import.meta.url), 'utf8'));

function map(sub, rootArg) {
  const root = resolve(rootArg || process.cwd());
  const dir = join(root, '.istari', 'map');
  if (sub === 'symbols') {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'symbols.md'), renderSymbols(buildSymbolIndex(root)));
    console.log(`wrote ${join(dir, 'symbols.md')}`);
  } else if (sub === 'meta') {
    let commit = null;
    try { commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch {}
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'meta.json'), `${JSON.stringify({ commit, date: new Date().toISOString(), istari: pluginJson().version }, null, 2)}\n`);
    console.log(`wrote ${join(dir, 'meta.json')}`);
  } else if (sub === 'stale') {
    const s = mapStatus(root);
    console.log(!s.exists ? 'no map' : s.behind === null ? 'unknown age; run /istari:map update' : s.behind === 0 ? 'up to date' : `${s.behind} commits behind`);
  } else if (sub === 'html') {
    writeFileSync(join(dir, 'map.html'), renderMapHtml(root));
    console.log(`wrote ${join(dir, 'map.html')}`);
  } else if (sub === 'check') {
    const missing = checkMap(root);
    if (missing.length) { console.log(`Paths the map cites that no longer exist:\n${missing.map((p) => `  - ${p}`).join('\n')}`); process.exit(1); }
    console.log('map paths OK');
  } else {
    console.error('usage: istari-map <symbols|meta|stale|check|html> [root]');
    process.exit(2);
  }
}

if (cmd === 'locate') {
  const p = args[0] ? locate(args[0], { home }) : null;
  if (p) console.log(p);
  else { console.error(`not found: ${args[0] ?? ''}`); process.exit(1); }
} else if (cmd === 'doctor') {
  try { console.log(formatDoctor(doctor({ home, registry: loadRegistry(), pluginJson: pluginJson() }))); }
  catch (e) { console.log(`Istari doctor could not finish: ${e.message}`); }
} else if (cmd === 'map') {
  map(args[0], args[1]);
} else if (cmd === 'extras') {
  const steps = planExtras(loadRegistry());
  if (args.includes('--yes')) process.exit(runExtras(steps));
  console.log(formatPlan(steps));
} else if (cmd === 'usage') {
  if (args[0] && args[0] !== 'session') { console.error('usage: istari-usage [session]'); process.exit(2); }
  const configDir = process.env.CLAUDE_CONFIG_DIR || join(home, '.claude');
  try { console.log(usageReport({ configDir, sessionId: process.env.CLAUDE_CODE_SESSION_ID, wholeSession: args[0] === 'session' })); }
  catch (e) { console.log(`no usage data: ${e.message}`); }
} else {
  console.error('usage: cli.mjs locate <id> | doctor | map <symbols|meta|stale|check> [root] | extras [--yes] | usage [session]');
  process.exit(2);
}
