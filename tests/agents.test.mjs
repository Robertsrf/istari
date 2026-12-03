import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const expected = {
  'istari-scout': { model: 'haiku', tools: ['Read', 'Grep', 'Glob'] },
  'istari-writer': { model: 'sonnet', tools: ['Read', 'Grep', 'Glob', 'Edit', 'Write', 'Bash'] },
  'istari-planner': { model: 'opus', tools: ['Read', 'Grep', 'Glob', 'Write'] },
  'istari-reviewer': { model: 'opus', tools: ['Read', 'Grep', 'Glob'] },
};

function parse(name) {
  const text = readFileSync(new URL(`../plugins/istari/agents/${name}.md`, import.meta.url), 'utf8');
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1];
  const get = (k) => (fm.match(new RegExp(`^${k}:\s*(.+)$`, 'm')) || [])[1]?.trim();
  const tools = get('tools').replace(/[[\]]/g, '').split(',').map((s) => s.trim());
  return { name: get('name'), model: get('model'), tools, body: text };
}

for (const [name, want] of Object.entries(expected)) {
  test(`${name}: name, model and tools`, () => {
    const a = parse(name);
    assert.equal(a.name, name);
    assert.equal(a.model, want.model);
    assert.deepEqual(a.tools, want.tools);
    assert.ok(a.body.includes('Reply in the language of the request'));
  });
}

test('the scout and the reviewer cannot change files', () => {
  for (const n of ['istari-scout', 'istari-reviewer']) {
    for (const t of ['Edit', 'Write', 'Bash']) assert.ok(!parse(n).tools.includes(t), `${n} has ${t}`);
  }
});
