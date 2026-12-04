import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { extractSymbols, listSourceFiles, buildSymbolIndex, renderSymbols, mapStatus } from '../plugins/istari/lib/map.mjs';

const tmp = () => mkdtempSync(join(tmpdir(), 'istari-map-'));
const put = (root, rel, text) => { mkdirSync(join(root, rel, '..'), { recursive: true }); writeFileSync(join(root, rel), text); };

test('extractSymbols: JavaScript/TypeScript exports and functions with line numbers', () => {
  const src = "import x from 'y';\nexport function total(a) {}\nexport const RATE = 3;\nfunction helper() {}\nexport default class Cart {}\n";
  assert.deepEqual(extractSymbols(src, 'js'), [
    { line: 2, kind: 'function', name: 'total' },
    { line: 3, kind: 'const', name: 'RATE' },
    { line: 4, kind: 'function', name: 'helper' },
    { line: 5, kind: 'class', name: 'Cart' },
  ]);
});

test('extractSymbols: Python top level only', () => {
  const src = 'import os\ndef margin(f):\n    def inner():\n        pass\nclass Report:\n    pass\nasync def load():\n    pass\n';
  assert.deepEqual(extractSymbols(src, 'py').map((s) => `${s.line}:${s.kind}:${s.name}`), ['2:function:margin', '5:class:Report', '7:function:load']);
});

test('extractSymbols: Kotlin top level', () => {
  const src = 'package a\nclass Invoice(val n: Int)\nfun total(): Int = 1\nobject Rates {\n    fun inner() {}\n}\n';
  assert.deepEqual(extractSymbols(src, 'kt').map((s) => `${s.line}:${s.name}`), ['2:Invoice', '3:total', '4:Rates']);
});

test('listSourceFiles without git skips vendored, minified, huge and test files', () => {
  const root = tmp();
  put(root, 'node_modules/x.js', 'export const a = 1;');
  put(root, 'src/a.min.js', 'export const a = 1;');
  put(root, 'src/big.js', `export const a = 1;\n${'x'.repeat(1_200_000)}`);
  put(root, 'tests/a.test.js', 'export const a = 1;');
  put(root, 'src/ok.ts', '\n\nexport function foo() {}\n');
  assert.deepEqual(listSourceFiles(root), ['src/ok.ts']);
});

test('renderSymbols lists name, kind and path:line', () => {
  const root = tmp();
  put(root, 'src/ok.ts', '\n\nexport function foo() {}\n');
  assert.ok(renderSymbols(buildSymbolIndex(root)).includes('- `foo` (function) · src/ok.ts:3'));
});

test('mapStatus: an old meta.json without commit is unknown', () => {
  const root = tmp();
  put(root, '.istari/map/meta.json', '{}');
  put(root, '.istari/map/INDEX.md', '# map');
  assert.deepEqual(mapStatus(root), { exists: true, behind: null });
  assert.deepEqual(mapStatus(tmp()), { exists: false, behind: null });
});

test('istari-map check exits 1 and lists paths the map cites that no longer exist', () => {
  const root = tmp();
  put(root, 'src/here.ts', 'export const a = 1;');
  put(root, '.istari/map/INDEX.md', 'Totals: `src/here.ts`, removed: src/gone.ts:4\n');
  const cli = fileURLToPath(new URL('../plugins/istari/lib/cli.mjs', import.meta.url));
  let out = '', status = 0;
  try { execFileSync(process.execPath, [cli, 'map', 'check', root], { encoding: 'utf8', stdio: 'pipe' }); }
  catch (e) { status = e.status; out = e.stdout; }
  assert.equal(status, 1);
  assert.ok(out.includes('src/gone.ts') && !out.includes('src/here.ts'));
});

import { symlinkSync } from 'node:fs';
import { checkMap } from '../plugins/istari/lib/map.mjs';
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: 'pipe' });

test('tracked files with accents and untracked files are both listed', () => {
  const root = tmp();
  git(root, 'init', '-q');
  put(root, 'src/facturación.ts', 'export const total = 1;');
  git(root, 'add', '.');
  put(root, 'src/nuevo.ts', 'export const fresh = 1;');
  assert.deepEqual(listSourceFiles(root), ['src/facturación.ts', 'src/nuevo.ts']);
});

test('an ignored folder inside a repo (decompiled sources) falls back to walking the disk', () => {
  const root = tmp();
  git(root, 'init', '-q');
  put(root, '.gitignore', 'decompiled/\n');
  put(root, 'decompiled/com/app/Main.java', 'public class Main {}\n');
  assert.deepEqual(listSourceFiles(join(root, 'decompiled')), ['com/app/Main.java']);
});

test('a missing root and a symlink loop do not crash the walk', () => {
  assert.deepEqual(listSourceFiles(join(tmp(), 'nope')), []);
  const root = tmp();
  put(root, 'src/ok.ts', 'export const a = 1;');
  symlinkSync(root, join(root, 'src', 'loop'), 'junction');
  assert.deepEqual(listSourceFiles(root), ['src/ok.ts']);
});

test('extractSymbols: Kotlin extension, suspend and fun interface', () => {
  const src = 'fun String.ext2() = 1\nfun <T> List<T>.ext() = 1\nsuspend fun load() {}\nprivate suspend fun save() {}\nfun interface Foo { fun x() }\n';
  assert.deepEqual(extractSymbols(src, 'kt').map((s) => s.name), ['ext2', 'ext', 'load', 'save', 'Foo']);
});

test('check does not report the map\'s own files', () => {
  const root = tmp();
  put(root, '.istari/map/areas/billing.md', '# Billing');
  put(root, '.istari/map/INDEX.md', 'See `areas/billing.md`.\n');
  assert.deepEqual(checkMap(root), []);
});

test('extractSymbols: more TypeScript forms and a BOM on line 1', () => {
  const src = '﻿export function first() {}\nexport const enum CE { A }\nexport abstract class Base {}\nexport declare function decl(): void;\nconst App = () => null;\nexport default App;\n';
  assert.deepEqual(extractSymbols(src, 'js').map((s) => `${s.line}:${s.name}`), ['1:first', '2:CE', '3:Base', '4:decl', '5:App']);
});

test('check ignores URLs with a line suffix', () => {
  const root = tmp();
  put(root, '.istari/map/INDEX.md', 'Trace: https://example.com/a/b.js:80\n');
  assert.deepEqual(checkMap(root), []);
});

test('istari-map stale suggests update when the age is unknown', () => {
  const root = tmp();
  put(root, '.istari/map/INDEX.md', '# x');
  put(root, '.istari/map/meta.json', '{}');
  const cli = fileURLToPath(new URL('../plugins/istari/lib/cli.mjs', import.meta.url));
  assert.match(execFileSync(process.execPath, [cli, 'map', 'stale', root], { encoding: 'utf8' }), /unknown.*\/istari:map update/);
});

test('the map counts as present only when INDEX.md exists', () => {
  const root = tmp();
  put(root, '.istari/map/meta.json', '{}');
  assert.equal(mapStatus(root).exists, false);
});

test('check ignores API routes and absolute server paths', () => {
  const root = tmp();
  put(root, '.istari/map/INDEX.md', 'Route `/reportes/creditos.csv` and secret `/run/secretos/ventas.json`.\n');
  assert.deepEqual(checkMap(root), []);
});

test('commits that only touch .istari/ do not make the map stale', () => {
  const root = tmp();
  git(root, 'init', '-q');
  put(root, 'src/a.js', 'export const a = 1;');
  git(root, 'add', '.'); git(root, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'code');
  const head = git(root, 'rev-parse', 'HEAD').trim();
  put(root, '.istari/map/INDEX.md', '# map');
  put(root, '.istari/map/meta.json', JSON.stringify({ commit: head }));
  git(root, 'add', '.'); git(root, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'map');
  assert.deepEqual(mapStatus(root), { exists: true, behind: 0 });
  put(root, 'src/b.js', 'export const b = 1;');
  git(root, 'add', '.'); git(root, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'more code');
  assert.equal(mapStatus(root).behind, 1);
});
