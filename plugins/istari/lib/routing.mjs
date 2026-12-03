// Routing tables rendered from the registry into each SKILL.md, between markers.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const START = '<!-- istari:routing:start -->';
const END = '<!-- istari:routing:end -->';

const HOW = {
  skill: (id) => `Skill \`${id}\``,
  'read-file': (id) => `read: \`istari-locate ${id}\``,
  agent: (id) => `Agent \`${id}\``,
  command: (id) => `user runs \`${id}\``,
  hook: () => 'automatic (hook)',
  mcp: () => 'MCP tools',
  tool: () => 'built-in tool',
};

const code = (s) => `\`${s.id}\``;

export function renderAreaTable(reg, area, onlySteps = null) {
  const rows = ['| Step | Titular | Backup | Also | How to call |', '|---|---|---|---|---|'];
  for (const step of reg.areas[area].steps) {
    if (onlySteps && !onlySteps.includes(step)) continue;
    const here = reg.skills.filter((s) => s.area === area && s.step === step && s.role !== 'excluded');
    if (!here.length) continue;
    const pick = (role) => here.filter((s) => s.role === role);
    const [tit] = pick('titular');
    const [sup] = pick('suplente');
    const also = here.filter((s) => s.role === 'tool' || s.role === 'voice');
    const how = here.map((s) => HOW[s.invocation](s.id)).join('; ');
    rows.push(`| ${step} | ${tit ? code(tit) : '—'} | ${sup ? code(sup) : '—'} | ${also.map(code).join(', ') || '—'} | ${how} |`);
  }
  return rows.join('\n');
}

export function renderAreasTable(reg) {
  const rows = ['| Area | Command | Use for |', '|---|---|---|'];
  for (const [name, a] of Object.entries(reg.areas)) {
    if (a.command) rows.push(`| ${name} | \`${a.command}\` | ${a.summary} |`);
  }
  return rows.join('\n');
}

function replaceBlock(text, body) {
  const i = text.indexOf(START);
  const j = text.indexOf(END);
  if (i < 0 || j < i) return text;
  return `${text.slice(0, i + START.length)}\n${body}\n${text.slice(j)}`;
}

export function syncBlocks(pluginRoot, reg, { write }) {
  const targets = Object.keys(reg.areas)
    .filter((a) => reg.areas[a].command)
    .map((a) => [a, renderAreaTable(reg, a)]);
  const director = `${renderAreasTable(reg)}\n\nDirector-level voices and checks:\n\n${reg.areas.core ? renderAreaTable(reg, 'core') : ''}`;
  targets.push(['istari', director]);
  if (reg.areas.core) {
    targets.push(['council', renderAreaTable(reg, 'core', ['simplicity-review', 'cold-review', 'craft-review'])]);
    targets.push(['review', renderAreaTable(reg, 'core')]);
  }
  const changed = [];
  for (const [skill, body] of targets) {
    const file = join(pluginRoot, 'skills', skill, 'SKILL.md');
    if (!existsSync(file)) continue;
    const text = readFileSync(file, 'utf8');
    const next = replaceBlock(text, body);
    if (next !== text) {
      changed.push(file);
      if (write) writeFileSync(file, next);
    }
  }
  return { changed };
}
