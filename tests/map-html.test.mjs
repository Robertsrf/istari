import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { renderMapHtml } from '../plugins/istari/lib/map-html.mjs';

function mapDir() {
  const root = mkdtempSync(join(tmpdir(), 'istari-html-'));
  const d = join(root, '.istari', 'map');
  mkdirSync(join(d, 'areas'), { recursive: true });
  writeFileSync(join(d, 'INDEX.md'), '# demo · mapa\n\nUn sistema de prueba.\n\n## Cómo se conectan\n- caja → cuentas por identidad\n');
  writeFileSync(join(d, 'areas', 'caja.md'), '# Ficha: caja\n\n**Propósito:** caja diaria <script>alert(1)</script>.\n\n## Interfaz\n- `GET /dia` → `caja/src/dia.ts:28`\n\n## Invariantes\n- Nada se borra\n');
  writeFileSync(join(d, 'rules.md'), '# Reglas\n\n## caja\n\n| Regla | Fórmula / condición | Dónde | Prueba | Evidencia |\n|---|---|---|---|---|\n| Bs a $ | redondeo al centavo | `caja/src/lib/dinero.ts:66` | sin prueba | [code] |\n');
  writeFileSync(join(d, 'glossary.md'), '# Glosario\n\n## caja\n- **Fondo:** efectivo inicial.\n');
  writeFileSync(join(d, 'questions.md'), '# Preguntas\n\n## caja\n- [open] ¿Comisión de Cashea?\n- [answered] ¿Un día abierto? Sí.\n');
  return root;
}

test('the interactive map is one self-contained HTML file with modules, rules, glossary and questions', () => {
  const html = renderMapHtml(mapDir());
  assert.match(html, /^<!DOCTYPE html>/);
  for (const s of ['caja', 'Bs a $', 'Fondo', '¿Comisión de Cashea?', 'caja → cuentas por identidad']) assert.ok(html.includes(s), s);
  assert.ok(!/<script\s+src=|<link\s+rel="stylesheet"\s+href="http/.test(html), 'no external assets');
  assert.ok(html.includes('name="viewport"'), 'works on phones');
});

test('content from the map is escaped, never injected as HTML', () => {
  const html = renderMapHtml(mapDir());
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
});

test('rules without a test and open questions are counted per module', () => {
  const html = renderMapHtml(mapDir());
  assert.match(html, /data-untested="1"/);
  assert.match(html, /data-open="1"/);
});

test('rule cells carry their column label so phones can stack them', () => {
  const html = renderMapHtml(mapDir());
  assert.match(html, /<td data-label="Prueba">sin prueba<\/td>/);
  assert.match(html, /@media \(max-width:640px\)/);
});
