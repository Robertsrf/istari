// Renders the project map (.istari/map/*.md) as one self-contained interactive HTML page.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Inline markdown after escaping: `code` and **bold** only.
const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const read = (f) => (existsSync(f) ? readFileSync(f, 'utf8').replace(/^﻿/, '') : '');

// "## heading" → lines under it.
function sections(text) {
  const out = [];
  let cur = null;
  for (const line of text.split(/\r?\n/)) {
    const h = /^##\s+(.+)$/.exec(line);
    if (h) { cur = { title: h[1].trim(), lines: [] }; out.push(cur); continue; }
    if (cur) cur.lines.push(line);
  }
  return out;
}
const bullets = (lines) => lines.filter((l) => /^\s*-\s+/.test(l)).map((l) => l.replace(/^\s*-\s+/, ''));
const tableRows = (lines) => lines.filter((l) => /^\|/.test(l) && !/^\|\s*-/.test(l)).slice(1)
  .map((l) => l.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim()));

function parse(root) {
  const dir = join(root, '.istari', 'map');
  const index = read(join(dir, 'INDEX.md'));
  const title = (/^#\s+(.+)$/m.exec(index) || [, 'Project map'])[1];
  const intro = index.split(/\r?\n/).find((l, i, a) => l.trim() && !l.startsWith('#') && i > 0 && !/^(Actualizado|Updated)/.test(l)) || '';
  const links = bullets((sections(index).find((s) => /conect|connect/i.test(s.title)) || { lines: [] }).lines);
  const areas = existsSync(join(dir, 'areas'))
    ? readdirSync(join(dir, 'areas')).filter((f) => f.endsWith('.md')).sort().map((f) => {
      const text = read(join(dir, 'areas', f));
      const name = ((/^#\s+(?:Ficha:\s*)?(.+)$/m.exec(text) || [])[1] || f.replace(/\.md$/, '')).trim();
      const purpose = ((/\*\*(?:Propósito|Purpose):\*\*\s*(.+)$/m.exec(text)) || [, ''])[1];
      return { name, purpose, parts: sections(text).map((s) => ({ title: s.title, items: bullets(s.lines) })).filter((s) => s.items.length) };
    })
    : [];
  const byModule = (file, pick) => Object.fromEntries(sections(read(join(dir, file))).map((s) => [s.title, pick(s.lines)]));
  const raw = index + areas.map((a) => a.name + a.purpose).join(' ') + read(join(dir, 'rules.md')).slice(0, 2000) + read(join(dir, 'glossary.md')).slice(0, 500);
  return { raw, title, intro, links, areas, rules: byModule('rules.md', tableRows), glossary: byModule('glossary.md', bullets), questions: byModule('questions.md', bullets) };
}

// shortcut: UI language guessed from the map's own words (Spanish or English); add a flag if a third language is needed.
const LABELS = {
  es: { modules: 'Módulos', rules: 'Reglas y cálculos', glossary: 'Glosario', questions: 'Preguntas', links: 'Cómo se conectan', all: 'Todos', search: 'Buscar regla…', rule: 'Regla', formula: 'Fórmula / condición', where: 'Dónde', test: 'Prueba', evidence: 'Evidencia', untested: 'sin prueba', open: 'abiertas', nrules: 'reglas', module: 'Módulo' },
  en: { modules: 'Modules', rules: 'Rules and calculations', glossary: 'Glossary', questions: 'Questions', links: 'How they connect', all: 'All', search: 'Search rules…', rule: 'Rule', formula: 'Formula / condition', where: 'Where', test: 'Test', evidence: 'Evidence', untested: 'untested', open: 'open', nrules: 'rules', module: 'Module' },
};

export function renderMapHtml(root) {
  const m = parse(root);
  const L = /Módulo|Regla|Propósito|Ficha|conectan|Glosario|Fórmula|Prueba/.test(m.raw) ? LABELS.es : LABELS.en;
  const untested = (rows) => rows.filter((r) => /sin prueba|no test|untested/i.test(r[3] || '')).length;
  const open = (qs) => qs.filter((q) => /^\[open\]/i.test(q)).length;
  const modules = [...new Set([...m.areas.map((a) => a.name), ...Object.keys(m.rules)])];

  const cards = m.areas.map((a) => {
    const rows = m.rules[a.name] || [];
    const qs = m.questions[a.name] || [];
    return `<details class="card" data-untested="${untested(rows)}" data-open="${open(qs)}">
<summary><span class="name">${esc(a.name)}</span><span class="badges"><span>${rows.length} ${L.nrules}</span>${untested(rows) ? `<span class="warn">${untested(rows)} ${L.untested}</span>` : ''}${open(qs) ? `<span class="q">${open(qs)} ${L.open}</span>` : ''}</span><span class="purpose">${inline(a.purpose)}</span></summary>
${a.parts.map((p) => `<h3>${esc(p.title)}</h3><ul>${p.items.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>`).join('\n')}
</details>`;
  }).join('\n');

  const ruleRows = Object.entries(m.rules).flatMap(([mod, rows]) => rows.map((r) =>
    `<tr data-mod="${esc(mod)}"${/sin prueba|no test|untested/i.test(r[3] || '') ? ' class="untested"' : ''}><td data-label="${L.module}">${esc(mod)}</td>${[L.rule, L.formula, L.where, L.test, L.evidence].map((lab, i) => `<td data-label="${lab}">${inline(r[i] || '')}</td>`).join('')}</tr>`)).join('\n');
  const listBlock = (obj, cls) => Object.entries(obj).map(([mod, items]) =>
    `<section><h3>${esc(mod)}</h3><ul class="${cls}">${items.map((i) => `<li${/^\[open\]/i.test(i) ? ' class="open"' : ''}>${inline(i)}</li>`).join('')}</ul></section>`).join('\n');

  return `<!DOCTYPE html>
<html lang="${L === LABELS.es ? 'es' : 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(m.title)}</title>
<style>
:root{--bg:#f6efdc;--ink:#1d2340;--muted:#5a5f73;--card:#fffaf0;--line:#d9c9a3;--gold:#9a6f1e;--navy:#1b2547;--warn:#9b2c1f;--q:#1f5a8a}
@media (prefers-color-scheme:dark){:root{--bg:#121626;--ink:#ece6d6;--muted:#a8abb8;--card:#1b2135;--line:#33395a;--gold:#d8b25a;--navy:#d8b25a;--warn:#ff8a7a;--q:#8cc4f0}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
header{padding:24px 20px 8px;max-width:1200px;margin:auto}h1{margin:0 0 6px;font-size:1.6rem;color:var(--navy)}header p{margin:0;color:var(--muted);max-width:70ch}
nav{position:sticky;top:0;z-index:1;background:var(--bg);border-bottom:1px solid var(--line)}nav div{display:flex;gap:4px;overflow-x:auto;max-width:1200px;margin:auto;padding:8px 16px}
nav a{padding:10px 14px;border-radius:8px;color:var(--ink);text-decoration:none;white-space:nowrap;min-height:44px;display:flex;align-items:center}nav a:hover{background:var(--card)}
main{max-width:1200px;margin:auto;padding:16px 20px 48px}section>h2{color:var(--navy);margin:32px 0 12px;font-size:1.25rem}
.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px}.card[open]{grid-column:1/-1}
summary{cursor:pointer;list-style:none;display:grid;gap:6px}summary::-webkit-details-marker{display:none}summary::before{content:"▸";color:var(--gold);float:left}.card[open] summary::before{content:"▾"}
.name{font-weight:700;font-size:1.1rem;text-transform:capitalize}.purpose{color:var(--muted);font-size:.95rem}
.badges{display:flex;gap:6px;flex-wrap:wrap;font-size:.8rem}.badges span{border:1px solid var(--line);border-radius:999px;padding:1px 8px}.badges .warn{color:var(--warn);border-color:currentColor}.badges .q{color:var(--q);border-color:currentColor}
.card h3{font-size:.95rem;margin:14px 0 4px;color:var(--gold)}ul{margin:0;padding-left:20px}li{margin:3px 0}
code{font-family:ui-monospace,Consolas,monospace;font-size:.85em;background:rgba(154,111,30,.1);padding:0 4px;border-radius:4px;overflow-wrap:anywhere}
.links li{margin:6px 0}.tools{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}
input,select{font:inherit;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:8px 10px;min-height:44px}input{flex:1;min-width:200px}
.table{overflow-x:auto;border:1px solid var(--line);border-radius:12px;background:var(--card)}table{border-collapse:collapse;width:100%;min-width:760px;font-size:.92rem}
th,td{text-align:left;vertical-align:top;padding:8px 10px;border-bottom:1px solid var(--line)}th{position:sticky;top:0;background:var(--card);color:var(--navy)}tr.untested td:nth-child(5){color:var(--warn);font-weight:600}
@media (max-width:640px){table{min-width:0}thead{display:none}table,tbody,tr,td{display:block;width:100%}tr{border-bottom:1px solid var(--line);padding:6px 0}td{border:0;padding:3px 12px}td::before{content:attr(data-label);display:block;font-size:.75rem;color:var(--muted);text-transform:uppercase;letter-spacing:.03em}}
li.open{color:var(--q)}a:focus-visible,summary:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
@media (prefers-reduced-motion:no-preference){.card{transition:border-color .15s}}.card:hover{border-color:var(--gold)}
</style>
</head>
<body>
<header><h1>${esc(m.title)}</h1><p>${inline(m.intro)}</p></header>
<nav aria-label="${L.modules}"><div><a href="#modulos">${L.modules}</a><a href="#reglas">${L.rules}</a><a href="#glosario">${L.glossary}</a><a href="#preguntas">${L.questions}</a></div></nav>
<main>
<section id="modulos"><h2>${L.modules}</h2><div class="grid">
${cards}
</div>
${m.links.length ? `<h2>${L.links}</h2><ul class="links">${m.links.map((l) => `<li>${inline(l)}</li>`).join('')}</ul>` : ''}
</section>
<section id="reglas"><h2>${L.rules}</h2>
<div class="tools"><label class="sr" hidden for="q">${L.search}</label><input id="q" type="search" placeholder="${L.search}" aria-label="${L.search}">
<select id="mod" aria-label="${L.module}"><option value="">${L.all}</option>${modules.map((x) => `<option>${esc(x)}</option>`).join('')}</select></div>
<div class="table"><table><thead><tr><th>${L.module}</th><th>${L.rule}</th><th>${L.formula}</th><th>${L.where}</th><th>${L.test}</th><th>${L.evidence}</th></tr></thead><tbody id="rules">
${ruleRows}
</tbody></table></div></section>
<section id="glosario"><h2>${L.glossary}</h2>${listBlock(m.glossary, 'glossary')}</section>
<section id="preguntas"><h2>${L.questions}</h2>${listBlock(m.questions, 'questions')}</section>
</main>
<script>
const q=document.getElementById('q'),mod=document.getElementById('mod'),rows=[...document.querySelectorAll('#rules tr')];
function filter(){const t=q.value.toLowerCase(),m=mod.value;for(const r of rows){r.hidden=!((!m||r.dataset.mod===m)&&r.textContent.toLowerCase().includes(t));}}
q.addEventListener('input',filter);mod.addEventListener('change',filter);
</script>
</body>
</html>
`;
}
