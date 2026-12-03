// The Istari skill registry: the single source of which skill runs at each step of each area.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROLES = ['titular', 'suplente', 'tool', 'voice', 'excluded'];
const INVOCATIONS = ['skill', 'read-file', 'agent', 'command', 'hook', 'mcp', 'tool'];
const RISKS = ['ok', 'medium', 'critical'];
const SOURCE = /^(plugin:[\w.-]+@[\w.-]+|extra:\S+|builtin)$/;

export const DEFAULT_REGISTRY = fileURLToPath(new URL('../registry/skills.json', import.meta.url));

export function loadRegistry(file = DEFAULT_REGISTRY) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

const depName = (d) => (typeof d === 'string' ? d : `${d.name}@${d.marketplace}`);

export function validateRegistry(reg, pluginJson) {
  const errors = [];
  const seen = new Set();
  const perStep = new Map();
  const deps = (pluginJson.dependencies || []).map(depName);
  const used = new Set();

  for (const s of reg.skills) {
    const key = `${s.id}|${s.area}|${s.step}`;
    if (seen.has(key)) errors.push(`duplicate entry: ${s.id} in ${s.area}/${s.step}`);
    seen.add(key);
    const area = reg.areas[s.area];
    if (!area) errors.push(`${s.id}: unknown area ${s.area}`);
    else if (!area.steps.includes(s.step)) errors.push(`${s.id}: step ${s.step} is not in ${s.area}`);
    if (!ROLES.includes(s.role)) errors.push(`${s.id}: bad role ${s.role}`);
    if (!INVOCATIONS.includes(s.invocation)) errors.push(`${s.id}: bad invocation ${s.invocation}`);
    if (!RISKS.includes(s.risk)) errors.push(`${s.id}: bad risk ${s.risk}`);
    if (!SOURCE.test(s.source)) errors.push(`${s.id}: bad source ${s.source}`);
    if (s.source !== 'builtin') {
      if (!s.repo) errors.push(`${s.id}: missing repo`);
      if (!s.license) errors.push(`${s.id}: missing license`);
    }
    if (s.source?.startsWith('plugin:')) {
      const dep = s.source.slice('plugin:'.length);
      used.add(dep);
      if (!deps.includes(dep)) errors.push(`${s.id}: plugin ${dep} is not in plugin.json dependencies`);
    }
    if (s.risk === 'critical' && s.role !== 'excluded') errors.push(`${s.id}: critical risk must use role excluded`);
    if (s.role === 'titular' || s.role === 'suplente') {
      const key = `${s.area}/${s.step}|${s.role}`;
      perStep.set(key, [...(perStep.get(key) || []), s.id]);
    }
  }
  for (const [key, ids] of perStep) {
    if (ids.length > 1) {
      const [step, role] = key.split('|');
      errors.push(`${step}: ${ids.length} ${role}s (${ids.join(', ')})`);
    }
  }
  for (const d of deps) if (!used.has(d)) errors.push(`unused dependency: ${d}`);
  return errors;
}
