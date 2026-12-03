# Istari · Plan 1: fundación instalable — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un plugin `istari` instalable desde el marketplace `emory-studios`, con el director, las áreas `engineering` y `security`, el registro de skills como fuente única, 4 agentes con modelo fijo, el hook de inicio, `istari-locate` / `istari-doctor`, y README, CHANGELOG, NORMS y CREDITS, todo con pruebas.

**Architecture:** Un repo-marketplace con el plugin en `plugins/istari/`. `registry/skills.json` es la única fuente de qué skill se usa en cada paso; las tablas de ruteo de cada `SKILL.md` se generan desde él entre marcadores y una prueba exige que estén al día. La lógica de Node vive en `plugins/istari/lib/` (sin dependencias de npm), la usan `bin/`, el hook y las pruebas.

**Tech Stack:** Node ≥ 18 (ESM, `node:test`, `node:fs`, `node:child_process`), Markdown, JSON. Sin paquetes de npm.

**Spec:** `docs/specs/2026-12-03-istari-design.md`

## Hoja de ruta (4 planes)

| Plan | Entrega | Deja funcionando |
|---|---|---|
| **1 · Fundación (este)** | manifiestos, registro, ruteo generado, locate/doctor, agentes, hook, director, `engineering`, `security`, documentos | Instalar Istari y usarlo en ingeniería y seguridad |
| 2 · Áreas restantes | `design`, `content`, `video`, `docs`, `council`, `review` + sus dependencias | Todas las áreas y el consejo |
| 3 · Mapa y proyecto | `bin/istari-map`, `map`, `setup`, `maintain`, `scripts/install-extras` | Mapa del código, primera vez en un proyecto y mantenimiento |
| 4 · Comportamiento y publicación | 5 casos de `claude plugin eval`, ajuste del director, tag v0.1.0, repo público | v0.1.0 pública |

## Global Constraints

- Node ≥ 18; **cero dependencias de npm**; solo módulos `node:*`. ESM (`"type": "module"`).
- Marketplace `name: "emory-studios"`, `owner: { "name": "Emory Studios", "url": "https://github.com/Robertsrf" }`; plugin `name: "istari"`, `source: "./plugins/istari"`.
- La versión (`0.1.0`) va **solo** en `plugins/istari/.claude-plugin/plugin.json`, nunca en la entrada del marketplace.
- `plugin.json` lleva `"engines": { "claude-code": ">=2.1.323" }` y `"license": "MIT"`.
- El nombre de la carpeta de cada skill es igual al `name` de su frontmatter. **Solo `istari` se activa solo**; toda otra skill de Istari lleva `disable-model-invocation: true`.
- Las instrucciones internas (SKILL.md, agentes, hook, NORMS) van en inglés. Toda skill de Istari dice: reply in the user's language.
- Modelos: `istari-scout` → `haiku`, `istari-writer` → `sonnet`, `istari-planner` → `opus`, `istari-reviewer` → `opus`.
- Trail of Bits (CC-BY-SA-4.0) y Vercel (sin licencia): **solo se llaman**; ningún texto suyo se adapta.
- Lo adaptado de nova-cz (MIT, © 2026 Miguel Angel Cruz Reyes) lleva crédito al pie del `SKILL.md` y en `CREDITS.md`.
- Ningún archivo versionado contiene nombres de proyectos o personas privadas (prueba de privacidad, Tarea 9).
- Las rutas se arman con `node:path` y se pasan como argumentos, nunca concatenadas en una cadena de shell: deben funcionar con espacios dobles (`D:\Mis proyectos  web\...`).
- En esta máquina el CLI es ``<claude-cli>`` (en los pasos se escribe `claude`).

## Review Focus

1. **Skills de Matt duplicadas** (sueltas en `~/.claude/skills` y además en el plugin `mattpocock-skills`): `istari-doctor` las lista como duplicadas sin fallar. Prueba en la Tarea 4.
2. **`installed_plugins.json` ausente o roto** (máquina nueva u otro sistema): `locate` y `doctor` no se caen; `doctor` sale con 0 y avisa, `locate` sale con 1 y dice «not found». Prueba en la Tarea 4.
3. **Hook fuera de un repo git o sin `.istari/`**: imprime el contexto base sin la línea del mapa y nunca lanza error. Prueba en la Tarea 6.
4. **Rutas con espacios dobles**: `istari-locate` devuelve la ruta exacta. Prueba con un fixture `Mis proyectos  web` en la Tarea 4.
5. **Registro editado con dos titulares en el mismo paso**: el validador da un error que nombra el área y el paso. Prueba en la Tarea 2.

---

### Task 1: Esqueleto y manifiestos

**Files:**
- Create: `.claude-plugin/marketplace.json`
- Create: `plugins/istari/.claude-plugin/plugin.json`
- Create: `package.json`, `LICENSE` (MIT, «Copyright (c) 2026 Emory Studios»)
- Modify: `.gitignore` (agregar `*.local.txt`)
- Test: `tests/manifest.test.mjs`

**Interfaces:**
- Produces: `plugin.json` con `name`, `version: "0.1.0"`, `description`, `author: { "name": "Emory Studios" }`, `license`, `engines`, `homepage: "https://github.com/Robertsrf/istari"`, `dependencies` (lista abajo). `marketplace.json` con `allowCrossMarketplaceDependenciesOn`.

Dependencias del plan 1 (strings `name@marketplace`):
`superpowers@claude-plugins-official`, `security-guidance@claude-plugins-official`, `ponytail@ponytail`, `egm@egm`, `mattpocock-skills@mattpocock`, `backend-development@claude-code-workflows`, `database-design@claude-code-workflows`, `python-development@claude-code-workflows`, `javascript-typescript@claude-code-workflows`, `backend-api-security@claude-code-workflows`, `static-analysis@trailofbits`, `supply-chain-risk-auditor@trailofbits`.

`allowCrossMarketplaceDependenciesOn`: `["claude-plugins-official", "ponytail", "egm", "mattpocock", "claude-code-workflows", "trailofbits"]`.

`package.json`: `{ "name": "istari-dev", "private": true, "type": "module", "engines": { "node": ">=18" }, "scripts": { "test": "node --test tests/", "routing:check": "node scripts/render-routing.mjs --check", "routing:write": "node scripts/render-routing.mjs --write" } }`.

- [ ] **Step 1: Write the failing test** `tests/manifest.test.mjs`

```js
test('marketplace lists istari from ./plugins/istari without a version', () => {
  assert.equal(mk.name, 'emory-studios');
  assert.equal(mk.owner.name, 'Emory Studios');
  const e = mk.plugins.find(p => p.name === 'istari');
  assert.equal(e.source, './plugins/istari');
  assert.equal(e.version, undefined);
});
test('plugin.json: version, engines, license', () => {
  assert.match(pj.version, /^\d+\.\d+\.\d+$/);
  assert.equal(pj.engines['claude-code'], '>=2.1.323');
  assert.equal(pj.license, 'MIT');
});
test('every cross-marketplace dependency is allowed by the marketplace', () => {
  for (const d of pj.dependencies) {
    const m = d.split('@')[1];
    assert.ok(mk.allowCrossMarketplaceDependenciesOn.includes(m), d);
  }
});
```

- [ ] **Step 2: Run** `node --test tests/manifest.test.mjs` → FAIL (`ENOENT` en los manifiestos).
- [ ] **Step 3: Create** los manifiestos, `package.json`, `LICENSE` y la línea de `.gitignore`.
- [ ] **Step 4: Run** `node --test tests/manifest.test.mjs` → PASS. Run `claude plugin validate .` y `claude plugin validate plugins/istari` → sin errores (los avisos por las skills aún ausentes se aceptan hasta la Tarea 7).
- [ ] **Step 5: Commit** `git commit -m "feat: marketplace emory-studios y manifiesto de istari"`

---

### Task 2: Registro de skills y validador

**Files:**
- Create: `plugins/istari/registry/skills.json` (esqueleto: `version`, `areas` con `core`, `engineering` y `security`, `competitors`, `skills: []`; las entradas llegan en las Tareas 7, 8 y 9)
- Create: `plugins/istari/lib/registry.mjs`
- Test: `tests/registry.test.mjs`

**Interfaces:**
- Produces:
  - `loadRegistry(file?: string): Registry`, por defecto `plugins/istari/registry/skills.json` resuelto desde el propio módulo (`new URL('../registry/skills.json', import.meta.url)`).
  - `validateRegistry(reg: Registry, pluginJson: object): string[]`: lista de errores; vacía si está bien.
  - Forma de `Registry`:

```json
{
  "version": 1,
  "areas": {
    "core":        { "command": null, "summary": "Director-level voices and checks", "steps": ["simplicity-review", "cold-review", "verify"] },
    "engineering": { "command": "/istari:engineering", "summary": "...", "steps": ["understand", "spec", "multi-session-spec", "design", "library-docs", "build", "language", "debug", "review", "finish", "execute-plan"] },
    "security":    { "command": "/istari:security", "summary": "...", "steps": ["dependencies", "static-analysis", "backend", "final-review", "edit-warnings", "guardrails"] }
  },
  "competitors": ["ingenieria-pro", "disenio-web-pro", "seguridad-web"],
  "skills": [
    { "id": "mattpocock-skills:tdd", "source": "plugin:mattpocock-skills@mattpocock", "repo": "mattpocock/skills",
      "area": "engineering", "step": "build", "role": "titular", "invocation": "skill",
      "license": "MIT", "risk": "ok", "notes": "" }
  ]
}
```

Enums: `role` ∈ `titular | suplente | tool | voice | excluded`; `invocation` ∈ `skill | read-file | agent | command | hook | mcp`; `risk` ∈ `ok | medium | critical`; `source` ∈ `plugin:<name>@<marketplace>` | `extra:<ref>` | `builtin`.

Reglas, cada una con su error:
1. `id` único.
2. `area` existe; `step` está en `areas[area].steps`.
3. Enums válidos.
4. Por (`area`, `step`): como mucho 1 `titular` y como mucho 1 `suplente`. Error exacto: `"<area>/<step>: 2 titulars (<id1>, <id2>)"`.
5. `repo` y `license` no vacíos salvo `source: "builtin"`.
6. Cada `plugin:<name>@<mkt>` está en `pluginJson.dependencies`.
7. Cada dependencia la usa al menos una entrada (`"unused dependency: <dep>"`).
8. `risk: "critical"` exige `role: "excluded"`.

- [ ] **Step 1: Write the failing tests** en `tests/registry.test.mjs`, uno por regla, con un registro mínimo en memoria. Incluye:

```js
test('two titulars in one step name the area and the step', () => {
  const errs = validateRegistry(regWith([tit('a:x'), tit('a:y')]), pj);
  assert.ok(errs.includes('engineering/build: 2 titulars (a:x, a:y)'));
});
test('a dependency nobody uses is reported', () => {
  assert.ok(validateRegistry(regWith([]), { dependencies: ['egm@egm'] })
    .includes('unused dependency: egm@egm'));
});
test('the shipped registry is valid against the shipped plugin.json', () => {
  assert.deepEqual(validateRegistry(loadRegistry(), pj), []);
});
```

La última prueba fallará por «unused dependency» hasta que las Tareas 7 a 9 agreguen entradas: se marca `test.todo` aquí y se convierte en `test` en la Tarea 9, Paso 1.
- [ ] **Step 2: Run** `node --test tests/registry.test.mjs` → FAIL (`Cannot find module`).
- [ ] **Step 3: Implement** `loadRegistry` y `validateRegistry` en `plugins/istari/lib/registry.mjs`.
- [ ] **Step 4: Run** → PASS (con la prueba del registro real como todo).
- [ ] **Step 5: Commit** `git commit -m "feat: registro de skills y validador"`

---

### Task 3: Ruteo generado desde el registro

**Files:**
- Create: `plugins/istari/lib/routing.mjs`, `scripts/render-routing.mjs` (CLI)
- Test: `tests/routing.test.mjs`

**Interfaces:**
- Consumes: `loadRegistry` (Tarea 2).
- Produces:
  - `renderAreaTable(reg, area): string`: tabla Markdown `| Step | Titular | Backup | Also | How to call |` con los pasos en el orden de `areas[area].steps`. Se omiten los pasos sin entradas; `tool` y `voice` van en «Also»; `excluded` nunca aparece.
  - `renderAreasTable(reg): string`: `| Area | Command | Use for |`, solo áreas con `command` no nulo.
  - `syncBlocks(pluginRoot, reg, { write }): { changed: string[] }`: reemplaza el contenido entre `<!-- istari:routing:start -->` y `<!-- istari:routing:end -->` de `skills/<area>/SKILL.md` (tabla del área) y de `skills/istari/SKILL.md` (tabla de áreas y, debajo, la tabla del área `core`). Si un `SKILL.md` no existe todavía, lo salta.
  - Texto de «How to call» por `invocation`: `skill` → ``Skill `<id>` ``; `read-file` → ``read: `istari-locate <id>` ``; `agent` → ``Agent `<id>` ``; `command` → ``user runs `<id>` ``; `hook` → `automatic (hook)`; `mcp` → `MCP tools`.
  - CLI: `--check` sale con 1 y lista los archivos desactualizados; `--write` los reescribe.

- [ ] **Step 1: Write the failing tests**: tabla de un área con titular, suplente y tool en el orden de los pasos; `excluded` no aparece; `syncBlocks` sobre un directorio temporal reemplaza solo lo que está entre marcadores y deja intacto el resto; `--check` con un bloque viejo devuelve `changed` no vacío; y la prueba de repo «los bloques versionados están al día» (`syncBlocks(root, loadRegistry(), { write: false }).changed` vacío).
- [ ] **Step 2: Run** `node --test tests/routing.test.mjs` → FAIL.
- [ ] **Step 3: Implement** `routing.mjs` y la CLI.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -m "feat: tablas de ruteo generadas desde el registro"`

---

### Task 4: Índice de skills instaladas, `istari-locate` e `istari-doctor`

**Files:**
- Create: `plugins/istari/lib/skills-index.mjs`, `plugins/istari/lib/cli.mjs`
- Create: `plugins/istari/bin/istari-locate`, `bin/istari-locate.cmd`, `bin/istari-doctor`, `bin/istari-doctor.cmd`
- Test: `tests/skills-index.test.mjs`, fixtures en `tests/fixtures/home*/`

**Interfaces:**
- Consumes: `loadRegistry`.
- Produces:
  - `indexSkills({ home }): Map<string, SkillInfo>`, con `SkillInfo = { id, name, path, source: 'plugin' | 'loose', plugin?: string, disableModelInvocation: boolean }`.
    - Plugins: lee `<home>/.claude/plugins/installed_plugins.json` (`plugins[key][0].installPath`). Las skills salen del array `skills` de su `.claude-plugin/plugin.json` si existe (rutas relativas a `installPath`); si no, de `<installPath>/skills/*/SKILL.md`. Id `<pluginName>:<name del frontmatter>`.
    - Sueltas: `<home>/.claude/skills/*/SKILL.md`, siguiendo symlinks. Id = `name`.
    - Archivo ausente o JSON roto: se ignora esa fuente (sin excepción).
  - `locate(id, { home }): string | null`: ruta absoluta del `SKILL.md`. Si `id` no tiene prefijo, prueba primero la suelta y luego cualquier `*:id`.
  - `doctor({ home, registry }): { missing: string[], duplicates: { name: string, ids: string[] }[], competitors: string[], critical: string[] }`:
    - `missing`: entradas no `builtin` que no están presentes. Las de `invocation` `hook`, `agent` o `mcp` cuentan como presentes si el plugin de su `source` está instalado (para `extra:<plugin>@<mkt>` también); las demás, si su id está en el índice.
    - `duplicates`: un `name` suelto que también existe como `<plugin>:<name>`.
    - `competitors`: claves de `installed_plugins.json` cuyo nombre (antes de `@`) está en `registry.competitors`.
    - `critical`: entradas con `risk: "critical"` presentes en el índice.
  - `formatDoctor(report): string`: texto en inglés, una sección por lista, `OK` si todo está vacío.
  - CLI: `node lib/cli.mjs locate <id>` → imprime la ruta (exit 0) o `not found: <id>` (exit 1). `node lib/cli.mjs doctor` → imprime `formatDoctor` y **siempre** sale con 0.
  - `bin/istari-locate` (sh): `exec node "$(dirname "$0")/../lib/cli.mjs" locate "$@"`; `.cmd`: `@node "%~dp0..\lib\cli.mjs" locate %*`. Igual para `doctor`.

- [ ] **Step 1: Write the failing tests** con fixtures de `home`:
  - `home-basic`: un plugin con `plugin.json` que tiene array `skills` (como el de `mattpocock-skills`) y una skill suelta `tdd` → `indexSkills` tiene `mattpocock-skills:tdd` y `tdd`; `doctor().duplicates` = `[{ name: 'tdd', ids: ['tdd', 'mattpocock-skills:tdd'] }]`.
  - `home-empty`: sin `.claude` → `indexSkills` vacío; `doctor` devuelve todo el registro en `missing` sin lanzar error.
  - `home-broken`: `installed_plugins.json` con `{` → no lanza error.
  - `home-spaces`: plugin instalado en `.../Mis proyectos  web/plug` → `locate('plug:skill-a')` devuelve esa ruta exacta.
  - competidor: `ingenieria-pro@nova-cz-skills` instalado → `competitors` = `['ingenieria-pro@nova-cz-skills']`.
  - una entrada `agent` (`egm:egm-synthesizer`) con el plugin `egm` instalado **no** sale en `missing`; sin el plugin, sí.
  - `disableModelInvocation` se lee del frontmatter (`true` / ausente → `false`).
- [ ] **Step 2: Run** `node --test tests/skills-index.test.mjs` → FAIL.
- [ ] **Step 3: Implement** el índice, la CLI y los `bin/`.
- [ ] **Step 4: Run** → PASS. Run en esta máquina `node plugins/istari/lib/cli.mjs doctor` → lista las skills de Matt sueltas como duplicadas si ya existe la copia del plugin, y los 3 plugins de nova-cz como competidores.
- [ ] **Step 5: Commit** `git commit -m "feat: istari-locate e istari-doctor"`

---

### Task 5: Agentes con modelo fijo

**Files:**
- Create: `plugins/istari/agents/istari-scout.md`, `istari-writer.md`, `istari-planner.md`, `istari-reviewer.md`
- Test: `tests/agents.test.mjs`

Frontmatter exacto:

| Archivo | `name` | `model` | `tools` |
|---|---|---|---|
| istari-scout | istari-scout | haiku | `[Read, Grep, Glob]` |
| istari-writer | istari-writer | sonnet | `[Read, Grep, Glob, Edit, Write, Bash]` |
| istari-planner | istari-planner | opus | `[Read, Grep, Glob, Write]` |
| istari-reviewer | istari-reviewer | opus | `[Read, Grep, Glob]` |

Cuerpo (inglés, ≤ 25 líneas cada uno):
- **scout:** busca y resume. Devuelve rutas `file:line`, nunca archivos completos, y nunca edita.
- **writer:** implementa exactamente la tarea recibida, corre sus pruebas y reporta la salida real. No amplía el alcance.
- **planner:** escribe specs y planes solo donde le indiquen. No toca código.
- **reviewer:** revisa en orden correcto → seguro → aguanta la carga → probado → rápido → simple. Cada hallazgo con un caso concreto. Solo lectura.

Todos terminan con «Reply in the language of the request».

- [ ] **Step 1: Write the failing test**: para cada archivo, parsear el frontmatter y comprobar `name` = nombre de archivo, el `model` y `tools` de la tabla; que el reviewer y el scout no tengan `Edit`, `Write` ni `Bash`; y que el cuerpo contenga «Reply in the language of the request».
- [ ] **Step 2: Run** `node --test tests/agents.test.mjs` → FAIL.
- [ ] **Step 3: Create** los 4 agentes.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -m "feat: agentes scout, writer, planner y reviewer"`

---

### Task 6: Hook de inicio

**Files:**
- Create: `plugins/istari/hooks/hooks.json`, `plugins/istari/hooks/session-start.mjs`
- Test: `tests/session-start.test.mjs`

**Interfaces:**
- Produces:
  - `buildContext({ cwd }): string`: texto fijo (abajo) más, si existe `<cwd>/.istari/map/meta.json` con `commit` y `git rev-list --count <commit>..HEAD` (ejecutado con `execFileSync('git', [...], { cwd })`) da N > 0, la línea `- Project map: .istari/map/INDEX.md is N commits behind; suggest /istari:map update.` Si N = 0: `- Project map: read .istari/map/INDEX.md before searching the code.` Cualquier error en esa parte: se omite la línea.
  - `main`: imprime `JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: buildContext({ cwd: process.cwd() }) } })` y sale con 0 aunque falle (en ese caso imprime `{}`).
  - `hooks.json`: `SessionStart`, `matcher: "startup|resume|clear|compact"`, `command: "node \"${CLAUDE_PLUGIN_ROOT}/hooks/session-start.mjs\""`, `timeout: 10`.

Texto fijo (copia exacta):

```
Istari (Emory Studios) is installed: its director decides which skill runs at each step.
- Before non-trivial work, load the `istari` skill. It sizes the task (S/M/L) and routes it to an Istari area and to one titular skill per step.
- Precedence: 1) the user and the project's CLAUDE.md, 2) Istari NORMS, 3) the Istari area, 4) each third-party skill's own method.
- When rules injected by other plugins conflict (superpowers: "use a skill at 1% chance"; ponytail: "least code"), Istari's registry decides which skill is titular; ponytail governs code size.
- Never cut: validation at trust boundaries, security, error handling that prevents data loss, accessibility, anything the user asked for.
- Other director plugins (for example nova-cz's ingenieria-pro, disenio-web-pro, seguridad-web) are superseded while Istari is installed: do not follow them; /istari:maintain offers to uninstall them.
- Reply in the user's language.
```

- [ ] **Step 1: Write the failing tests**:
  - en un directorio temporal sin git → el contexto es exactamente el texto fijo y tiene ≤ 15 líneas;
  - en un repo temporal (`git init`, 2 commits, `meta.json` con el primer commit) → termina con `is 1 commits behind`;
  - `meta.json` con `{` → no lanza error y no agrega la línea;
  - ejecutar `node session-start.mjs` como proceso → stdout se parsea como JSON con `hookSpecificOutput.hookEventName === 'SessionStart'`.
- [ ] **Step 2: Run** `node --test tests/session-start.test.mjs` → FAIL.
- [ ] **Step 3: Implement** `session-start.mjs` y `hooks.json`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -m "feat: hook de inicio con jerarquía y aviso del mapa"`

---

### Task 7: Director, NORMS y voces del núcleo

**Files:**
- Create: `plugins/istari/skills/istari/SKILL.md`, `NORMS.md` (raíz del repo)
- Modify: `plugins/istari/registry/skills.json` (entradas `core`)
- Test: `tests/skills.test.mjs`

**Entradas del registro (`area: core`):**

| id | source | repo | step | role | invocation | license |
|---|---|---|---|---|---|---|
| `ponytail:ponytail-review` | plugin:ponytail@ponytail | DietrichGebert/ponytail | simplicity-review | titular | skill | MIT |
| `egm:egm-synthesizer` | plugin:egm@egm | google/elephant-goldfish-model | cold-review | titular | agent | Apache-2.0 |
| `superpowers:verification-before-completion` | plugin:superpowers@claude-plugins-official | obra/superpowers | verify | titular | skill | MIT |

**`skills/istari/SKILL.md`**: frontmatter con `name: istari` y `description` (≤ 1024 caracteres, en inglés) que empiece por «Istari director. Use at the start of any non-trivial task» y nombre: código, diseño, seguridad, contenido, video y documentos; medir la tarea; rutear; informar las skills usadas. Sin `disable-model-invocation`.

Secciones del cuerpo, en este orden (inglés):
1. Rol (una línea, más el porqué del nombre, en otra).
2. Pasos 0 a 7 de la spec §5.2, con las definiciones S, M y L **literales** de la spec.
3. Cómo cargar un área: leer `${CLAUDE_PLUGIN_ROOT}/skills/<area>/SKILL.md`.
4. Cómo cargar una skill `read-file`: correr `istari-locate <id>` y leer esa ruta. Si da «not found», usar la suplente y decirlo en una línea; si no hay suplente, ofrecer instalarla.
5. Si el pedido es de un área que no aparece en la tabla: trabajar con buenas prácticas generales y decir que Istari aún no tiene esa área.
6. Bloque generado `<!-- istari:routing:start -->…<!-- istari:routing:end -->`.
7. Permisos y dudas: remite a `NORMS.md`, con la tabla resumida de §5.3.
8. Informe final (§5.2 paso 7): `Done / Skills used / Verified / Pending`.

**`NORMS.md`** (inglés): la spec §5.3 completa (jerarquía, nunca se recorta, tabla de permisos, dudas, idioma), más §5.4 (modelos) y la regla de licencias de la spec §3.

- [ ] **Step 1: Write the failing test** `tests/skills.test.mjs`. Para cada `plugins/istari/skills/*/SKILL.md`:
  - el `name` del frontmatter es igual a su carpeta;
  - `description` tiene entre 1 y 1024 caracteres;
  - solo `istari` carece de `disable-model-invocation: true`;
  - contiene el par de marcadores de ruteo;
  - contiene «Reply in the user's language».
- [ ] **Step 2: Run** `node --test tests/skills.test.mjs` → FAIL.
- [ ] **Step 3: Write** las entradas `core`, `SKILL.md` y `NORMS.md`. Run `npm run routing:write`.
- [ ] **Step 4: Run** `npm test` → PASS (salvo el `todo` de la Tarea 2).
- [ ] **Step 5: Commit** `git commit -m "feat: director istari y NORMS"`

---

### Task 8: Área `engineering`

**Files:**
- Create: `plugins/istari/skills/engineering/SKILL.md`
- Modify: `plugins/istari/registry/skills.json`

**Entradas del registro (`area: engineering`; repos: superpowers → `obra/superpowers`, Matt → `mattpocock/skills`, wshobson → `wshobson/agents`; todas MIT):**

| step | titular | suplente | tool |
|---|---|---|---|
| understand | `superpowers:brainstorming` (skill) | `mattpocock-skills:grilling` (skill) | — |
| spec | `superpowers:writing-plans` (skill) | — | — |
| multi-session-spec | `mattpocock-skills:to-spec` (read-file) | — | `mattpocock-skills:to-tickets` (read-file) |
| design | `mattpocock-skills:codebase-design` (skill) | `backend-development:architecture-patterns` (skill) | `mattpocock-skills:domain-modeling`, `backend-development:api-design-principles`, `database-design:postgresql-table-design` (skill) |
| library-docs | `context7` (mcp, `source: extra:context7@claude-plugins-official`, repo `upstash/context7`) | `builtin:web-search` (builtin) | — |
| build | `mattpocock-skills:tdd` (skill) | `superpowers:test-driven-development` (skill) | — |
| language | — | — | `python-development:python-code-style`, `javascript-typescript:modern-javascript-patterns`, `javascript-typescript:typescript-advanced-types` (skill) |
| debug | `superpowers:systematic-debugging` (skill) | `mattpocock-skills:diagnosing-bugs` (skill) | — |
| review | `mattpocock-skills:code-review` (skill) | — | — |
| finish | `superpowers:finishing-a-development-branch` (skill) | — | `mattpocock-skills:pr` (skill) |
| execute-plan | `superpowers:subagent-driven-development` (skill) | `mattpocock-skills:implement-spec` (read-file) | — |

**`SKILL.md`**: `name: engineering`, `disable-model-invocation: true`, `description` en inglés («Istari engineering area: …»). Cuerpo, adaptado de *ingenieria-pro* (nova-cz):
1. Regla de oro: pasos pequeños y verificados.
2. **Nunca supone el stack**: lo lee de `.istari/profile.md` o del proyecto, o lo pregunta.
3. Flujo S, M y L con los pasos del registro.
4. Bloque de ruteo generado.
5. Reglas de diseño de ingenieria-pro, actualizadas: interfaces pequeñas; dependencias externas detrás de una interfaz; validación en el borde; errores con forma consistente; migraciones versionadas; nada de capas «por si acaso».
6. «Never», adaptado: no escribir código antes de saber qué debe hacer; no decir «listo» sin pruebas corridas; no agregar dependencias o capas sin justificarlas; no mezclar refactor y cambio de comportamiento en un commit.
7. Pie: `Adapted from ingenieria-pro by nova-cz (Miguel Angel Cruz Reyes), MIT License.`

- [ ] **Step 1: Run** `npm test` → `skills.test` sigue PASS y `routing` FAIL porque el bloque nuevo no está generado (confirma que la prueba de sincronía muerde).
- [ ] **Step 2: Write** las entradas y el `SKILL.md`; run `npm run routing:write`.
- [ ] **Step 3: Run** `npm test` → PASS (salvo el `todo`).
- [ ] **Step 4: Commit** `git commit -m "feat: área engineering (adaptada de ingenieria-pro)"`

---

### Task 9: Área `security`, privacidad, versión y créditos

**Files:**
- Create: `plugins/istari/skills/security/SKILL.md`, `CREDITS.md`, `CHANGELOG.md`, `README.md`, `README.es.md`
- Modify: `plugins/istari/registry/skills.json`, `tests/registry.test.mjs` (el `todo` pasa a `test`)
- Test: `tests/repo.test.mjs`

**Entradas del registro (`area: security`):**

| step | titular | suplente | tool |
|---|---|---|---|
| dependencies | `supply-chain-risk-auditor:supply-chain-risk-auditor` (skill; trailofbits/skills; CC-BY-SA-4.0) | — | — |
| static-analysis | `static-analysis:semgrep` (skill; CC-BY-SA-4.0) | `static-analysis:codeql` (skill; CC-BY-SA-4.0) | — |
| backend | `backend-api-security:backend-api-security-backend-security-coder` (agent; wshobson/agents; MIT) | — | — |
| final-review | `builtin:security-review` (command; builtin) | — | — |
| edit-warnings | — | — | `security-guidance` (hook; `source: plugin:security-guidance@claude-plugins-official`; anthropics/claude-plugins-official; Apache-2.0) |
| guardrails | — | — | `git-guardrails-claude-code` (skill; `source: extra:mattpocock/skills`; MIT) |

**`security/SKILL.md`**: `name: security`, `disable-model-invocation: true`. Cuerpo adaptado de *seguridad-web* (nova-cz) y generalizado a cualquier stack: si no sabe el framework ni el hosting, los pregunta o los lee del perfil.
1. Qué explicar al usuario: el código del frontend no se puede ocultar.
2. Secretos y configuración.
3. Validación y normalización en el servidor.
4. Formularios y abuso (honeypot, captcha verificado en el servidor, límites por IP, tiempo mínimo).
5. Cabeceras HTTP.
6. Dependencias.
7. Revisión final.
8. Notas por stack: Next.js, Express, Python (Streamlit o FastAPI), Android, cada una de 2 a 4 líneas, aplicadas solo si el proyecto las usa.
9. Bloque de ruteo generado.
10. «Never» de seguridad-web: decir «100 % seguro», desactivar una protección sin avisar, subir secretos.
11. Cierre: resumen ✅/❌ con `archivo:línea` o el comando como evidencia.
12. Pie: `Adapted from seguridad-web by nova-cz (Miguel Angel Cruz Reyes), MIT License. Trail of Bits skills are invoked, not adapted (CC-BY-SA-4.0).`

**`CREDITS.md`**: tabla `| Source | Repo | License | What Istari does with it |`. Incluye cada `repo` del registro y `nova-cz/claude-skills` («adapted: engineering and security areas»). Trail of Bits figura como «invoked only (CC-BY-SA-4.0)».

**`CHANGELOG.md`** (formato Keep a Changelog): `## [0.1.0] - Unreleased` con las secciones `Added` (director, engineering, security, agentes, hook, locate y doctor), `Skills` (una línea por área con sus titulares) y `Dependencies` (las 12 de la Tarea 1).

**`README.md` / `README.es.md`**, con las mismas secciones:
1. Qué es.
2. Instalación paso a paso: `/plugin marketplace add Robertsrf/istari` → `/plugin install istari@emory-studios` → `/reload-plugins`.
3. Requisitos: Claude Code ≥ 2.1.323, Node 18+, git.
4. Primer uso.
5. Comandos disponibles en esta versión.
6. Actualizar y activar la actualización automática (`/plugin` → Marketplaces).
7. Desinstalar (`claude plugin uninstall istari`, `claude plugin prune`).
8. Problemas frecuentes: dependencias que no bajan; skills duplicadas (`istari-doctor`); otros directores instalados; `context7` sin autorizar; rutas con espacios.
9. Créditos (enlace a `CREDITS.md`).
10. Licencia.

Marcar «Plan 2–4» como próximamente, sin prometer fechas.

- [ ] **Step 1: Write the failing tests** en `tests/repo.test.mjs`:
  - versión: `plugin.json.version` es igual a la primera cabecera `## [x.y.z]` de `CHANGELOG.md`;
  - créditos: cada `repo` distinto del registro aparece en `CREDITS.md`, y también `nova-cz/claude-skills`;
  - privacidad: lee `tests/private-words.local.txt` (una palabra por línea; ignorado por git). Si no existe, la prueba se marca `skip` con el mensaje `create tests/private-words.local.txt to enable`. Si existe, ningún archivo devuelto por `git ls-files` contiene esas palabras (sin distinguir mayúsculas);
  - el README existe en inglés y en español y ambos contienen `/plugin install istari@emory-studios`.

  Y en `tests/registry.test.mjs`, cambiar el `test.todo` del registro real a `test`.
- [ ] **Step 2: Run** `npm test` → FAIL (faltan los archivos).
- [ ] **Step 3: Write** las entradas, `security/SKILL.md`, `CREDITS.md`, `CHANGELOG.md` y los dos README; run `npm run routing:write`. Crear localmente (sin versionar) `tests/private-words.local.txt` con los nombres privados que indique el usuario.
- [ ] **Step 4: Run** `npm test` → PASS completo, sin `todo`. Run `claude plugin validate .`, `claude plugin validate plugins/istari` y `claude plugin validate plugins/istari --profile plugin-directory` (si el perfil existe) → sin errores.
- [ ] **Step 5: Commit** `git commit -m "feat: área security, créditos, changelog y README"` y `git push`.
- [ ] **Step 6: Prueba de instalación real (preguntar al usuario antes).** Instalar desde la carpeta local: `claude plugin marketplace add "<repo>"` y `claude plugin install istari@emory-studios`. Comprobar que se instalaron las 12 dependencias, que `/istari:engineering` aparece y que el hook inyecta el texto. Instalar en esta máquina agrega `mattpocock-skills` además de las copias sueltas: correr `istari-doctor` y mostrar los duplicados al usuario **sin borrar nada**.
