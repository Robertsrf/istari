import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appendFileSync, existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../plugins/istari/lib/cli.mjs', import.meta.url));
const HOUR = 3600e3;
const DAY = 24 * HOUR;
const ago = (ms) => new Date(Date.now() - ms).toISOString();

// A throwaway Claude config folder with the given transcripts: { 'session.jsonl': [rows], ... }
function config(files) {
  const dir = mkdtempSync(join(tmpdir(), 'istari-usage-'));
  for (const [name, rows] of Object.entries(files)) {
    const path = join(dir, 'projects', 'my-project', name);
    mkdirSync(join(path, '..'), { recursive: true });
    writeFileSync(path, Array.isArray(rows) ? rows.map((r) => JSON.stringify(r)).join('\n') : JSON.stringify(rows));
  }
  return dir;
}
const usage = (dir, args = [], session = 's1') => execFileSync(process.execPath, [cli, 'usage', ...args], {
  encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: dir, CLAUDE_CODE_SESSION_ID: session },
});

const prompt = (promptId, text, at, kind = 'human') => ({ type: 'user', promptId, origin: { kind }, timestamp: ago(at), message: { content: text } });
const toolResult = (promptId, content, at) => ({ type: 'user', promptId, timestamp: ago(at), message: { content: [{ type: 'tool_result', content }] } });
const reply = (id, at, { model = 'claude-opus-5-5', out = 0, read = 0, write = 0, skill } = {}) => ({
  type: 'assistant', timestamp: ago(at), ...(skill && { attributionSkill: skill }),
  message: { id, model, usage: { input_tokens: 0, output_tokens: out, cache_read_input_tokens: read, cache_creation_input_tokens: write, cache_creation: { ephemeral_1h_input_tokens: write, ephemeral_5m_input_tokens: 0 } } },
});
// Opus 5.5: 100K output ($2) + 10M cache read ($2) + 1M written to the 1-hour cache ($8) = $12
const twelve = { out: 100_000, read: 10_000_000, write: 1_000_000 };
const limitHit = (at, resetsAt, rateLimitType = 'seven_day') => ({
  type: 'assistant', timestamp: ago(at), isApiErrorMessage: true,
  apiErrorParams: { rate_limit_info: { status: 'rejected', rateLimitType, resetsAt: Math.round((Date.now() + resetsAt) / 1000) } },
  message: { id: `hit-${rateLimitType}-${at}`, model: '<synthetic>', usage: { input_tokens: 0, output_tokens: 0 } },
});

test('the current task: a reply split over several rows counts once, earlier tasks do not count', () => {
  const dir = config({ 's1.jsonl': [
    prompt('p1', 'first', 3 * HOUR), reply('a', 3 * HOUR, { out: 900_000 }),
    prompt('p2', 'second', HOUR), reply('b', HOUR, twelve), reply('b', HOUR, twelve),
  ] });
  const [line] = usage(dir).split('\n');
  assert.equal(line, 'Usage: 100K output · 10M cache read · ≈$12.00 at API prices');
});

test('notifications and tool results continue the task instead of starting one', () => {
  const dir = config({ 's1.jsonl': [
    prompt('p1', 'go', HOUR), reply('a', HOUR, { out: 100_000 }),
    prompt('p2', 'done', HOUR, 'task-notification'), reply('b', HOUR, { out: 50_000 }),
  ] });
  assert.match(usage(dir), /^Usage: 150K output/);
});

test('no transcript for this session: says so instead of using another session', () => {
  const dir = config({ 's1.jsonl': [prompt('p1', 'go', HOUR), reply('a', HOUR, twelve)] });
  assert.equal(usage(dir, [], 'other').trim(), 'no usage data');
  assert.equal(usage(mkdtempSync(join(tmpdir(), 'istari-usage-'))).trim(), 'no usage data');
});

test('a subagent counts in the task that launched it, even if it finishes during the next one', () => {
  const dir = config({
    's1.jsonl': [
      prompt('p1', 'first', 3 * HOUR), reply('a', 3 * HOUR, { out: 100_000 }),
      prompt('p2', 'second', HOUR), reply('b', HOUR, { out: 200_000 }),
    ],
    's1/subagents/agent-x.jsonl': [toolResult('p1', 'work', 2 * HOUR), reply('x', HOUR / 2, { model: 'claude-sonnet-5-5', out: 700_000 })],
    's1/subagents/agent-y.jsonl': [toolResult('p2', 'work', HOUR), reply('y', HOUR / 2, { model: 'claude-sonnet-5-5', out: 300_000 })],
    's1/subagents/agent-y.meta.json': { agentType: 'istari-writer' },
  });
  const out = usage(dir);
  assert.match(out, /^Usage: 500K output/);
  assert.match(out, /^Subagents: istari-writer ×1 ≈\$3\.00$/m);
  assert.match(out, /^Models: claude-opus-5-5 ≈\$4\.00 · claude-sonnet-5-5 ≈\$3\.00$/m);
});

test('reports the active skill, and names a model it has no price for', () => {
  const dir = config({ 's1.jsonl': [
    prompt('p1', 'go', HOUR), reply('a', HOUR, { out: 100_000, skill: 'istari:istari' }), reply('b', HOUR, { out: 50_000 }),
    reply('c', HOUR, { model: 'claude-future-9', out: 10_000 }),
  ] });
  const out = usage(dir);
  assert.match(out, /^Active skill: istari:istari ≈\$2\.00 · none ≈\$1\.00$/m);
  assert.match(out, /^No price for: claude-future-9 \(its tokens count, its cost does not\)$/m);
});

test('the weekly share is measured against the last weekly limit hit on this machine', () => {
  const dir = config({
    's1.jsonl': [prompt('p1', 'go', HOUR), reply('a', HOUR, twelve)],
    // Last week: $120 until the limit was hit; the $240 after it and the week before do not count.
    'old.jsonl': [
      reply('w0', 10 * DAY, { out: 12_000_000 }), reply('w1', 5 * DAY, { out: 6_000_000 }),
      limitHit(4 * DAY, -2 * DAY), reply('w2', 3 * DAY, { out: 12_000_000 }), limitHit(2.5 * DAY, -2 * DAY),
    ],
  });
  const out = usage(dir);
  assert.equal(out.split('\n')[0], 'Usage: 100K output · 10M cache read · ≈10% of the weekly limit');
  assert.match(out, /^This week: ≈\$12\.00 at API prices, ≈10% of the weekly limit \(estimated from the limit hit on \d{4}-\d\d-\d\d\)$/m);
});

test('a five-hour limit, or a limit only quoted in a tool result, does not calibrate the week', () => {
  const dir = config({ 's1.jsonl': [
    prompt('p1', 'go', 2 * HOUR), reply('a', 2 * HOUR, twelve), limitHit(HOUR, DAY, 'five_hour'),
    toolResult('p1', JSON.stringify(limitHit(HOUR, DAY)), HOUR),
  ] });
  const out = usage(dir);
  assert.match(out, /^Usage: .* ≈\$12\.00 at API prices$/m);
  assert.match(out, /^Last 7 days: ≈\$12\.00 at API prices \(no weekly limit hit recorded here, so no percentage\)$/m);
});

test('istari-usage session lists every task, without the context blocks the editor adds', () => {
  const dir = config({ 's1.jsonl': [
    prompt('p1', [{ type: 'text', text: '<ide_opened_file>secret path</ide_opened_file>' }, { type: 'text', text: 'fix the\nlogin' }], 3 * HOUR), reply('a', 3 * HOUR, { out: 100_000 }),
    prompt('p2', 'deploy', HOUR), reply('b', HOUR, { out: 50_000 }),
  ] });
  const out = usage(dir, ['session']);
  assert.match(out, /^Usage \(whole session\): 150K output · 0 cache read · ≈\$3\.00 at API prices\n/);
  assert.match(out, /100K output · 0 cache read · ≈\$2\.00 at API prices · fix the login$/m);
  assert.match(out, /50K output · 0 cache read · ≈\$1\.00 at API prices · deploy$/m);
  assert.doesNotMatch(out, /secret path/);
});

test('an unknown argument is an error', () => {
  assert.throws(() => execFileSync(process.execPath, [cli, 'usage', 'sesion'], { stdio: 'ignore' }), (e) => e.status === 2);
});

test('the week is cached: a transcript that changed is read again, a broken cache is ignored', () => {
  const dir = config({
    's1.jsonl': [prompt('p1', 'go', HOUR), reply('a', HOUR, twelve)],
    'old.jsonl': [reply('w1', 5 * DAY, { out: 6_000_000 }), limitHit(4 * DAY, -2 * DAY)],
  });
  const cache = join(dir, 'istari', 'usage-cache.json');
  const first = usage(dir);
  assert.ok(existsSync(cache));
  assert.equal(usage(dir), first);
  appendFileSync(join(dir, 'projects', 'my-project', 's1.jsonl'), `\n${JSON.stringify(reply('b', HOUR / 2, twelve))}`);
  assert.match(usage(dir), /^This week: ≈\$24\.00 at API prices, ≈20%/m);
  writeFileSync(cache, '{"broken');
  assert.match(usage(dir), /^This week: ≈\$24\.00 at API prices, ≈20%/m);
});

test('the cache keeps no conversation text', () => {
  const dir = config({ 's1.jsonl': [prompt('p1', 'a private question', HOUR), reply('a', HOUR, twelve)] });
  usage(dir);
  assert.doesNotMatch(readFileSync(join(dir, 'istari', 'usage-cache.json'), 'utf8'), /private question/);
});

test('a subagent whose launching prompt is unknown counts in the task that was running', () => {
  const dir = config({
    's1.jsonl': [prompt('p1', 'go', HOUR), reply('a', HOUR, { out: 100_000 })],
    's1/subagents/agent-z.jsonl': [reply('z', HOUR / 2, { out: 50_000 })],
  });
  assert.match(usage(dir), /^Usage: 150K output/);
});
