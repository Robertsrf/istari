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
  const out = {};
  for (const [key, list] of Object.entries(data?.plugins || {})) {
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
    const dirs = Array.isArray(manifest?.skills)
      ? manifest.skills.map((s) => resolve(root, s)).filter((d) => existsSync(join(d, 'SKILL.md')))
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
  }
  return null;
}

const pluginOf = (source) => {
  const m = /^(?:plugin|extra):([\w.-]+@[\w.-]+)$/.exec(source || '');
  return m ? m[1].split('@')[0] : null;
};

export function doctor({ home, registry }) {
  const idx = indexSkills({ home });
  const plugins = Object.keys(installedPlugins(home));
  const pluginNames = new Set(plugins.map((k) => k.split('@')[0]));
  const present = (s) => {
    if (['hook', 'agent', 'mcp'].includes(s.invocation)) return pluginNames.has(pluginOf(s.source));
    return idx.has(s.id);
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
  return { missing, duplicates, competitors, critical };
}

export function formatDoctor(r) {
  const parts = [];
  if (r.missing.length) parts.push(`Missing (Istari uses the backup or offers to install):\n${r.missing.map((x) => `  - ${x}`).join('\n')}`);
  if (r.duplicates.length) parts.push(`Duplicates (a loose skill and a plugin copy):\n${r.duplicates.map((d) => `  - ${d.ids.join(' = ')}`).join('\n')}`);
  if (r.competitors.length) parts.push(`Other directors installed (they compete with Istari):\n${r.competitors.map((x) => `  - ${x}`).join('\n')}`);
  if (r.critical.length) parts.push(`Critical-risk skills present (Istari will not use them without permission):\n${r.critical.map((x) => `  - ${x}`).join('\n')}`);
  return parts.length ? parts.join('\n\n') : 'Istari doctor: OK';
}
