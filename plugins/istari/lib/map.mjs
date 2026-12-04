// The deterministic half of the project map: a symbol index and the map's freshness, no model involved.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { execFileSync } from 'node:child_process';

// shortcut: regex per line, not a parser; misses nested and dynamic definitions. Upgrade to tree-sitter if the map must be exact.
const P = {
  js: [
    [/^(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/, 'function', 1],
    [/^export\s+(?:default\s+)?(?:declare\s+)?(?:abstract\s+)?(?:async\s+)?(const\s+enum|function\*?|class|const|let|var|interface|type|enum)\s+([A-Za-z_$][\w$]*)/, 1, 2],
    [/^(?:async\s+)?(function)\*?\s+([A-Za-z_$][\w$]*)/, 1, 2],
    [/^module\.exports\.([A-Za-z_$][\w$]*)\s*=/, 'export', 1],
  ],
  py: [[/^(?:async\s+)?def\s+([A-Za-z_]\w*)/, 'function', 1], [/^class\s+([A-Za-z_]\w*)/, 'class', 1]],
  kt: [
    [/^(?:(?:public|internal|private|protected|data|sealed|abstract|open|enum|inline|value|annotation)\s+)*fun\s+interface\s+([A-Za-z_]\w*)/, 'interface', 1],
    [/^(?:(?:public|internal|private|protected|data|sealed|abstract|open|enum|inline|value|annotation)\s+)*(class|interface|object)\s+([A-Za-z_]\w*)/, 1, 2],
    [/^(?:(?:public|internal|private|protected|override|suspend|inline|operator|infix|tailrec|open|abstract)\s+)*fun\s+(?:<[^>]*>\s*)?(?:[\w<>?,. ]+\.)?([A-Za-z_]\w*)\s*\(/, 'function', 1],
  ],
  java: [
    [/^(?:(?:public|protected|private|abstract|final|static|sealed)\s+)*(class|interface|enum|record)\s+([A-Za-z_]\w*)/, 1, 2],
    [/^ {4}(?:public|protected)\s+(?:static\s+)?(?:final\s+)?[\w<>[\],.?\s]+?\s+([A-Za-z_]\w*)\s*\(/, 'method', 1],
  ],
  go: [[/^func\s+(?:\([^)]*\)\s*)?([A-Za-z_]\w*)/, 'function', 1], [/^type\s+([A-Za-z_]\w*)/, 'type', 1]],
  rs: [[/^pub(?:\([\w:]+\))?\s+(?:async\s+)?(fn|struct|enum|trait)\s+([A-Za-z_]\w*)/, 1, 2]],
  php: [
    [/^(?:abstract\s+|final\s+)?(class|interface|trait)\s+([A-Za-z_]\w*)/, 1, 2],
    [/^function\s+([A-Za-z_]\w*)/, 'function', 1],
    [/^\s+(?:public|protected)\s+(?:static\s+)?function\s+([A-Za-z_]\w*)/, 'method', 1],
  ],
  dart: [
    [/^(?:abstract\s+)?(class|mixin|enum)\s+([A-Za-z_]\w*)/, 1, 2],
    [/^(?:[\w<>?]+\s+)+([a-z_]\w*)\s*\(.*\)\s*(?:async\s*)?(?:\{|=>)/, 'function', 1],
  ],
};
const LANG = { js: 'js', jsx: 'js', ts: 'js', tsx: 'js', mjs: 'js', cjs: 'js', py: 'py', kt: 'kt', kts: 'kt', java: 'java', go: 'go', rs: 'rs', php: 'php', dart: 'dart' };
const KIND = { 'function*': 'function', let: 'const', var: 'const', fun: 'function', 'const enum': 'enum' };
const SKIP_DIR = new Set(['node_modules', '.git', 'dist', 'build', 'out', 'vendor', 'venv', '.venv', '__pycache__', 'coverage', '.next', 'target', '.istari', '.gradle', 'test', 'tests', '__tests__', 'spec']);
const SKIP_FILE = /(\.min\.|\.test\.|\.spec\.|_test\.)/;
const MAX_BYTES = 1_000_000;

export function extractSymbols(text, lang) {
  const out = [];
  text.replace(/^﻿/, '').split(/\r?\n/).forEach((line, i) => {
    for (const [re, kind, name] of P[lang] || []) {
      const m = re.exec(line);
      if (!m) continue;
      const k = typeof kind === 'number' ? m[kind] : kind;
      out.push({ line: i + 1, kind: KIND[k] || k, name: m[name] });
      break;
    }
  });
  return out;
}

const langOf = (file) => LANG[file.split('.').pop().toLowerCase()];
const keep = (rel, abs) => {
  const parts = rel.split('/');
  if (parts.slice(0, -1).some((p) => SKIP_DIR.has(p))) return false;
  if (SKIP_FILE.test(parts.at(-1)) || !langOf(rel)) return false;
  try { return statSync(abs).size <= MAX_BYTES; } catch { return false; }
};

function walk(root, dir = root, acc = []) {
  let entries;
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return acc; } // unreadable or missing folder
  for (const e of entries) {
    if (e.isSymbolicLink()) continue; // never follow links: they can loop
    const abs = join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP_DIR.has(e.name)) walk(root, abs, acc); }
    else if (e.isFile()) acc.push(relative(root, abs).split(sep).join('/'));
  }
  return acc;
}

export function listSourceFiles(root) {
  let files = [];
  try {
    // quotePath=false keeps accented names readable; --others adds new files that are not committed yet.
    files = execFileSync('git', ['-c', 'core.quotePath=false', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'],
      { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 }).split('\0').filter(Boolean);
  } catch {}
  if (!files.length) files = walk(root); // no git, or an ignored folder such as decompiled sources
  return files.filter((rel) => keep(rel, join(root, rel))).sort();
}

export function buildSymbolIndex(root) {
  const index = [];
  for (const file of listSourceFiles(root)) {
    const symbols = extractSymbols(readFileSync(join(root, file), 'utf8'), langOf(file));
    if (symbols.length) index.push({ file, symbols });
  }
  return index;
}

export function renderSymbols(index) {
  const lines = ['# Symbols', '', 'Generated by `istari-map symbols`. Top-level definitions only; regenerate after changes.', ''];
  for (const { file, symbols } of index) {
    lines.push(`## ${file}`, '');
    for (const s of symbols) lines.push(`- \`${s.name}\` (${s.kind}) · ${file}:${s.line}`);
    lines.push('');
  }
  return lines.join('\n');
}

export function mapStatus(cwd) {
  const meta = join(cwd, '.istari', 'map', 'meta.json');
  if (!existsSync(join(cwd, '.istari', 'map', 'INDEX.md'))) return { exists: false, behind: null };
  if (!existsSync(meta)) return { exists: true, behind: null };
  try {
    const { commit } = JSON.parse(readFileSync(meta, 'utf8'));
    if (!/^[0-9a-f]{7,64}$/i.test(commit || '')) return { exists: true, behind: null };
    const n = Number(execFileSync('git', ['rev-list', '--count', `${commit}..HEAD`, '--', '.', ':(exclude).istari'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
    return { exists: true, behind: Number.isInteger(n) ? n : null };
  } catch {
    return { exists: true, behind: null };
  }
}

const CITED = [/`([\w@./-]+\.[A-Za-z0-9]+)(?::\d+)?`/g, /(?<![\w/`.:])([\w@.-]+(?:\/[\w@.-]+)+\.[A-Za-z0-9]+):\d+/g];

export function checkMap(root) {
  const dir = join(root, '.istari', 'map');
  const docs = ['INDEX.md', 'rules.md'].map((f) => join(dir, f));
  for (const sub of ['areas', 'flows']) {
    if (existsSync(join(dir, sub))) for (const f of readdirSync(join(dir, sub))) if (f.endsWith('.md')) docs.push(join(dir, sub, f));
  }
  const missing = new Set();
  for (const doc of docs.filter(existsSync)) {
    const text = readFileSync(doc, 'utf8');
    for (const re of CITED) for (const [, p] of text.matchAll(re)) {
      if (!p.includes('/') || p.includes('://') || p.startsWith('/')) continue; // API routes and server paths are not repo files
      if (!existsSync(join(root, p)) && !existsSync(join(dir, p))) missing.add(p);
    }
  }
  return [...missing].sort();
}
