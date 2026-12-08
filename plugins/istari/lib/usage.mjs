// Token usage per task, read from Claude Code's local transcripts. Their format is internal and may change:
// when it is not recognized, report no data rather than a guess. Nothing leaves the machine.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const WEEK = 7 * 24 * 3600e3;
const HORIZON = 4 * WEEK; // Claude Code deletes transcripts after about 30 days

// USD per million tokens: [input, output, cache read]. List prices of 2026-11-03; the first matching prefix wins.
// shortcut: fast mode and Haiku 5.5's long-prompt price are not modelled; add them if the share drifts from the real one.
const PRICES = [
  ['claude-fable-5-2', 8, 40, 0.2], ['claude-fable-5-1', 10, 50, 0.25], ['claude-fable-5', 10, 50, 1],
  ['claude-opus-5-5', 4, 20, 0.2], ['claude-opus-5', 5, 25, 0.5], ['claude-opus-4-8', 5, 25, 0.5], ['claude-opus-4-7', 5, 25, 0.5], ['claude-opus-4-6', 5, 25, 0.5],
  ['claude-sonnet-5-5', 2, 10, 0.1], ['claude-sonnet-5', 2, 10, 0.2], ['claude-sonnet-4-6', 3, 15, 0.3],
  ['claude-haiku-5-5', 0.1, 0.5, 0.01], ['claude-haiku-4-5', 1, 5, 0.1],
];

function costOf(model, u) {
  const price = PRICES.find(([prefix]) => model.startsWith(prefix));
  if (!price) return null;
  const [, input, output, cacheRead] = price;
  const write = u.cache_creation_input_tokens || 0;
  const write1h = u.cache_creation?.ephemeral_1h_input_tokens || 0;
  return ((u.input_tokens || 0) * input + (write - write1h) * input * 1.25 + write1h * input * 2
    + (u.cache_read_input_tokens || 0) * cacheRead + (u.output_tokens || 0) * output) / 1e6;
}

function* rows(file, types) {
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!types.some((t) => line.includes(`"type":"${t}"`))) continue;
    let row = null;
    try { row = JSON.parse(line); } catch {} // a line still being written
    if (row && types.includes(row.type)) yield row;
  }
}

// One entry per reply: a reply is written as several rows that repeat the same usage.
function entryOf(row) {
  const { id, model, usage } = row.message ?? {};
  if (!id || !usage || !model || model === '<synthetic>') return null;
  return { id, model, usage, at: Date.parse(row.timestamp), skill: row.attributionSkill ?? null, cost: costOf(model, usage) };
}

function sessionFile(configDir, sessionId) {
  const projects = join(configDir, 'projects');
  if (!sessionId || !existsSync(projects)) return null;
  return readdirSync(projects).map((p) => join(projects, p, `${sessionId}.jsonl`)).find((f) => existsSync(f)) ?? null;
}

// The editor puts context blocks (<ide_opened_file>…) around what the person wrote.
function textOf(content) {
  const text = typeof content === 'string' ? content : (content ?? []).map((c) => c.text ?? '').join(' ');
  return text.replace(/<([\w-]+)[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<\/?[\w-]+[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
}

// A task starts at each message the person wrote; notifications and tool results continue it.
function tasksOf(file) {
  const tasks = [];
  const taskOfPrompt = new Map();
  const start = (row, text) => tasks.push({ at: Date.parse(row.timestamp), text, entries: new Map(), agents: [] });
  for (const row of rows(file, ['user', 'assistant'])) {
    if (row.type === 'user') {
      if (row.origin?.kind === 'human' && !row.isMeta) start(row, textOf(row.message?.content));
      if (row.promptId && tasks.length && !taskOfPrompt.has(row.promptId)) taskOfPrompt.set(row.promptId, tasks.at(-1));
      continue;
    }
    const entry = entryOf(row);
    if (!entry) continue;
    if (!tasks.length) start(row, '');
    tasks.at(-1).entries.set(entry.id, entry);
  }

  // A subagent's rows carry the id of the prompt that launched or resumed it.
  const dir = join(file.replace(/\.jsonl$/, ''), 'subagents');
  const agentFiles = existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.jsonl')) : [];
  for (const name of agentFiles) {
    let type = 'subagent';
    try { type = JSON.parse(readFileSync(join(dir, name.replace(/\.jsonl$/, '.meta.json')), 'utf8')).agentType || type; } catch {}
    let task = null;
    for (const row of rows(join(dir, name), ['user', 'assistant'])) {
      if (row.type === 'user') { task = taskOfPrompt.get(row.promptId) ?? task; continue; }
      const entry = entryOf(row);
      if (!entry) continue;
      task ??= tasks.findLast((t) => t.at <= entry.at);
      if (!task) continue;
      let agent = task.agents.find((a) => a.name === name);
      if (!agent) task.agents.push(agent = { name, type, ids: new Set() });
      agent.ids.add(entry.id);
      task.entries.set(entry.id, entry);
    }
  }
  return tasks;
}

const transcripts = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const path = join(dir, e.name);
  return e.isDirectory() ? transcripts(path) : e.name.endsWith('.jsonl') ? [path] : [];
});

// What one transcript adds to the week: the cost of each reply and the weekly limits it hit.
function weekDataOf(file) {
  const spent = new Map();
  const hits = [];
  for (const row of rows(file, ['assistant'])) {
    const entry = entryOf(row);
    if (entry?.cost) spent.set(entry.id, [entry.id, entry.at, entry.cost]);
    const info = row.apiErrorParams?.rate_limit_info;
    if (info?.status === 'rejected' && info.rateLimitType === 'seven_day') hits.push({ reset: info.resetsAt * 1000, at: Date.parse(row.timestamp) });
  }
  return { spent: [...spent.values()], hits };
}

// What this machine spent in the current week, and what it had spent when it last hit the weekly limit.
// Use on other machines or on claude.ai is not recorded here, so the share is an estimate.
function weekOf(configDir, now) {
  // Transcripts add up to hundreds of MB: read again only those that changed.
  const cacheFile = join(configDir, 'istari', 'usage-cache.json');
  const prices = JSON.stringify(PRICES);
  let old = {};
  try { const c = JSON.parse(readFileSync(cacheFile, 'utf8')); if (c.prices === prices) old = c.files; } catch {}
  const files = {};
  for (const file of transcripts(join(configDir, 'projects'))) {
    const { mtimeMs, size } = statSync(file);
    if (mtimeMs < now - HORIZON) continue;
    files[file] = old[file]?.mtimeMs === mtimeMs && old[file].size === size ? old[file] : { mtimeMs, size, ...weekDataOf(file) };
  }
  try {
    mkdirSync(join(configDir, 'istari'), { recursive: true });
    writeFileSync(cacheFile, JSON.stringify({ prices, files }));
  } catch {} // no cache: only slower

  const spent = new Map(Object.values(files).flatMap((f) => f.spent.map(([id, at, cost]) => [id, { at, cost }])));
  // The latest week that hit its limit, at its first hit; its transcripts must all be within the horizon.
  const [hit] = Object.values(files).flatMap((f) => f.hits)
    .filter((h) => h.reset - WEEK >= now - HORIZON)
    .sort((x, y) => y.reset - x.reset || x.at - y.at);
  const between = (from, to) => costSum([...spent.values()].filter((e) => e.at >= from && e.at <= to));
  const start = hit ? hit.reset + Math.floor((now - hit.reset) / WEEK) * WEEK : now - WEEK;
  return { hit, cost: between(start, now), limit: hit ? between(hit.reset - WEEK, hit.at) : 0 };
}

const sum = (entries, f) => [...entries].reduce((total, e) => total + (f(e) || 0), 0);
const costSum = (entries) => sum(entries, (e) => e.cost);
const usd = (n) => `≈$${n.toFixed(2)}`;
const short = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n));
const share = (cost, limit) => { const p = (cost / limit) * 100; return `${p < 0.1 ? '<0.1' : `≈${+p.toFixed(1)}`}% of the weekly limit`; };

function summary(entries, limit) {
  const cost = costSum(entries);
  return [
    `${short(sum(entries, (e) => e.usage.output_tokens))} output`,
    `${short(sum(entries, (e) => e.usage.cache_read_input_tokens))} cache read`,
    limit ? share(cost, limit) : `${usd(cost)} at API prices`,
  ].join(' · ');
}

// "label ≈$cost · …", most expensive first
function breakdown(entries, labelOf) {
  const groups = new Map();
  for (const e of entries) groups.set(labelOf(e), (groups.get(labelOf(e)) ?? 0) + e.cost);
  return [...groups].sort((a, b) => b[1] - a[1]).map(([label, cost]) => `${label} ${usd(cost)}`).join(' · ');
}

function taskReport(task, limit) {
  const entries = [...task.entries.values()];
  const priced = entries.filter((e) => e.cost !== null);
  const unpriced = [...new Set(entries.filter((e) => e.cost === null).map((e) => e.model))];
  const agentTypes = [...new Set(task.agents.map((a) => a.type))].map((type) => {
    const agents = task.agents.filter((a) => a.type === type);
    return `${type} ×${agents.length} ${usd(costSum(entries.filter((e) => agents.some((a) => a.ids.has(e.id)))))}`;
  });
  return [
    `Usage: ${summary(entries, limit)}`,
    `Models: ${breakdown(priced, (e) => e.model)}`,
    `Subagents: ${agentTypes.join(' · ') || 'none'}`,
    `Active skill: ${breakdown(priced, (e) => e.skill ?? 'none')}`,
    ...(unpriced.length ? [`No price for: ${unpriced.join(', ')} (its tokens count, its cost does not)`] : []),
  ];
}

export function usageReport({ configDir, sessionId, wholeSession = false, now = Date.now() }) {
  const file = sessionFile(configDir, sessionId);
  const tasks = file ? tasksOf(file).filter((t) => t.entries.size) : [];
  if (!tasks.length) return 'no usage data';
  const { hit, cost, limit } = weekOf(configDir, now);
  const lines = wholeSession
    ? [`Usage (whole session): ${summary(tasks.flatMap((t) => [...t.entries.values()]), limit)}`, ...tasks.map((t) => `${new Date(t.at).toLocaleString('sv').slice(0, 16)} · ${summary([...t.entries.values()], limit)} · ${t.text}`)]
    : taskReport(tasks.at(-1), limit);
  lines.push(limit
    ? `This week: ${usd(cost)} at API prices, ${share(cost, limit)} (estimated from the limit hit on ${new Date(hit.at).toLocaleDateString('sv')})`
    : `Last 7 days: ${usd(cost)} at API prices (no weekly limit hit recorded here, so no percentage)`);
  return lines.join('\n');
}
