// What is installed on this machine: plugin skills and loose skills, and how that compares to the registry.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

function readJson(file) {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; }
}

function frontmatter(file) {
  const m = readFileSync(file, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fm = m ? m[1] : '';
  return {
    name: (fm.match(/^name:\s*["']?([^"'\r\n]+)/m) || [])[1]?.trim(),
    disableModelInvocation: /^disable-model-invocation:\s*true\s*$/m.test(fm),
  };
}

function skillDirs(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .map((n) => join(dir, n))
    .filter((p) => { try { return statSync(p).isDirectory() && existsSync(join(p, 'SKILL.md')); } catch { return false; } });
}

export function installedPlugins(home) {
  const data = readJson(join(home, '.claude', 'plugins', 'installed_plugins.json'));
  const enabled = readJson(join(home, '.claude', 'settings.json'))?.enabledPlugins || {};
  const out = {};
  for (const [key, list] of Object.entries(data?.plugins || {})) {
    if (enabled[key] === false) continue; // disabled in settings: not available to Claude
    if (Array.isArray(list) && list[0]?.installPath) out[key] = list[0].installPath;
  }
  return out;
}

export function indexSkills({ home }) {
  const idx = new Map();
  const add = (dir, source, plugin) => {
    const file = join(dir, 'SKILL.md');
    const { name, disableModelInvocation } = frontmatter(file);
    if (!name) return;
    const id = plugin ? `${plugin}:${name}` : name;
    idx.set(id, { id, name, path: file, source, plugin, disableModelInvocation });
  };
  for (const [key, root] of Object.entries(installedPlugins(home))) {
    const plugin = key.split('@')[0];
    const manifest = readJson(join(root, '.claude-plugin', 'plugin.json'));
    const declared = typeof manifest?.skills === 'string' ? [manifest.skills] : manifest?.skills;
    const dirs = Array.isArray(declared)
      ? declared.map((s) => resolve(root, s)).flatMap((d) => (existsSync(join(d, 'SKILL.md')) ? [d] : skillDirs(d)))
      : skillDirs(join(root, 'skills'));
    for (const d of dirs) add(d, 'plugin', plugin);
  }
  for (const d of skillDirs(join(home, '.claude', 'skills'))) add(d, 'loose');
  return idx;
}

export function locate(id, { home }) {
  const idx = indexSkills({ home });
  if (idx.has(id)) return idx.get(id).path;
  if (!id.includes(':')) {
    for (const s of idx.values()) if (s.name === id) return s.path;
  } else {
    const loose = idx.get(id.split(':')[1]);
    if (loose?.source === 'loose') return loose.path; // the plugin is missing but a loose copy exists
  }
  return null;
}

const pluginOf = (source) => {
  const m = /^(?:plugin|extra):([\w.-]+@[\w.-]+)$/.exec(source || '');
  return m ? m[1].split('@')[0] : null;
};

export function doctor({ home, registry, pluginJson }) {
  const idx = indexSkills({ home });
  const plugins = Object.keys(installedPlugins(home));
  const pluginNames = new Set(plugins.map((k) => k.split('@')[0]));
  const present = (s) => {
    if (['hook', 'agent', 'mcp'].includes(s.invocation)) return pluginNames.has(pluginOf(s.source));
    if (idx.has(s.id)) return true;
    const loose = s.id.includes(':') ? idx.get(s.id.split(':')[1]) : null;
    return s.invocation === 'read-file' && loose?.source === 'loose';
  };
  const unique = (xs) => [...new Set(xs)];
  const missing = unique(registry.skills.filter((s) => s.source !== 'builtin' && !present(s)).map((s) => s.id));
  const duplicates = [];
  for (const s of idx.values()) {
    if (s.source !== 'loose') continue;
    const copies = [...idx.values()].filter((o) => o.source === 'plugin' && o.name === s.name).map((o) => o.id);
    if (copies.length) duplicates.push({ name: s.name, ids: [s.id, ...copies] });
  }
  const competitors = plugins.filter((k) => (registry.competitors || []).includes(k.split('@')[0]));
  const critical = unique(registry.skills.filter((s) => s.risk === 'critical' && present(s)).map((s) => s.id));
  const blocked = unique(registry.skills.filter((s) => s.invocation === 'skill' && idx.get(s.id)?.disableModelInvocation).map((s) => s.id));
  const depNames = new Set((pluginJson?.dependencies || []).map((d) => (typeof d === 'string' ? d : d.name).split('@')[0]));
  const registered = new Set(registry.skills.map((s) => s.id));
  const candidates = [...idx.values()].filter((s) => s.source === 'plugin' && depNames.has(s.plugin) && !registered.has(s.id)).map((s) => s.id).sort();
  return { missing, duplicates, competitors, critical, blocked, candidates };
}

export function formatDoctor(r) {
  const parts = [];
  if (r.missing.length) parts.push(`Missing (Istari uses the backup or offers to install):\n${r.missing.map((x) => `  - ${x}`).join('\n')}`);
  if (r.duplicates.length) parts.push(`Duplicates (a loose skill and a plugin copy):\n${r.duplicates.map((d) => `  - ${d.ids.join(' = ')}`).join('\n')}`);
  if (r.competitors.length) parts.push(`Other directors installed (they compete with Istari):\n${r.competitors.map((x) => `  - ${x}`).join('\n')}`);
  if (r.blocked?.length) parts.push(`Registered as skill but now blocked (switch to read-file):\n${r.blocked.map((x) => `  - ${x}`).join('\n')}`);
  if (r.candidates?.length) parts.push(`Not in the registry yet (candidates for /istari:maintain):\n${r.candidates.map((x) => `  - ${x}`).join('\n')}`);
  if (r.critical.length) parts.push(`Critical-risk skills present (Istari will not use them without permission):\n${r.critical.map((x) => `  - ${x}`).join('\n')}`);
  return parts.length ? parts.join('\n\n') : 'Istari doctor: OK';
}
