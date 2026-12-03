# Istari · Plan 3: mapa del código, setup, mantenimiento y extras — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/istari:map` (con el índice de símbolos sin IA), `/istari:setup`, `/istari:maintain` e `istari-extras`, más la instalación real en el PC del usuario.

**Architecture:** El código determinista va en `plugins/istari/lib/` y se expone por `bin/`. Las skills orquestan: preguntan, recorren y escriben. El hook pasa a usar `lib/map.mjs` para saber si el mapa está viejo.

**Tech Stack:** Node ≥ 18 sin dependencias.

**Spec:** `docs/specs/2026-12-03-istari-design.md` (§5.8, §5.9, §5.10, §5.12)

## Global Constraints

Las de los planes 1 y 2, más:
- La salida del mapa vive en `.istari/map/` con estos nombres: `INDEX.md`, `symbols.md`, `areas/*.md`, `rules.md`, `flows/*.md`, `glossary.md`, `questions.md`, `meta.json`. El contenido se escribe en el idioma del usuario.
- `INDEX.md` tiene como mucho 150 líneas.
- APK y apps compiladas: solo propias o con autorización escrita; si no, se niega.
- `istari-extras` imprime el plan por defecto y solo instala con `--yes`; la skill que lo llama pide permiso antes.
- Un solo script de Node para las extras (no `.sh` + `.ps1`): Node ya es requisito y funciona igual en Windows, macOS y Linux.

## Review Focus

1. **Repo sin git** (carpeta suelta o APK descompilado): `istari-map symbols` recorre el disco y no falla. Prueba en la Tarea 1.
2. **Archivos enormes o binarios con extensión de código** (por ejemplo un `.js` minificado de 5 MB): se saltan los archivos de más de 1 MB y los `*.min.*`. Prueba en la Tarea 1.
3. **Una skill registrada como `skill` que ahora es `disable-model-invocation`** (lo que le pasó a nova-cz): `doctor` la lista en `blocked`. Prueba en la Tarea 2.
4. **`istari-extras` sin `npx` o sin `claude` en el PATH**: dice qué falta y sale con 1, sin cortar a medias. Prueba en la Tarea 3.
5. **`meta.json` de una versión vieja del mapa** (sin `commit`): `istari-map stale` dice «unknown» y sugiere `update`. Prueba en la Tarea 1.

---

### Task 1: Índice de símbolos y estado del mapa (`lib/map.mjs`, `bin/istari-map`)

**Files:**
- Create: `plugins/istari/lib/map.mjs`, `bin/istari-map`, `bin/istari-map.cmd`
- Modify: `plugins/istari/lib/cli.mjs` (subcomando `map`), `plugins/istari/hooks/session-start.mjs` (usa `mapStatus`)
- Test: `tests/map.test.mjs`

**Interfaces:**
- `extractSymbols(text: string, lang: string): { line: number, kind: string, name: string }[]`. Lenguajes y patrones (solo nivel superior, con regex por línea):
  - `js` (js, jsx, ts, tsx, mjs, cjs): `export (default)? (async)? function|class|const|let|interface|type|enum NAME`, `function NAME(` al inicio de la línea, `module.exports.NAME =`;
  - `py`: `def NAME` / `async def NAME` / `class NAME` en la columna 0;
  - `kt` / `java`: `class|interface|object|enum class|fun NAME` al nivel superior (indentación ≤ 4);
  - `go`: `func (recv)? NAME`, `type NAME`;
  - `rs`: `pub (async)? fn|struct|enum|trait NAME`;
  - `php`: `function NAME`, `class NAME`;
  - `dart`: `class NAME`, funciones de nivel superior `TYPE NAME(`.

  Línea a marcar en el código: `// shortcut: regex per line, not a parser; misses nested and dynamic definitions. Upgrade to tree-sitter if the map must be exact.`
- `listSourceFiles(root: string): string[]`: rutas relativas con `/`. Usa `git ls-files` si es un repo; si no, recorre el disco. Salta `node_modules`, `.git`, `dist`, `build`, `out`, `vendor`, `venv`, `.venv`, `__pycache__`, `coverage`, `.next`, `target`, `.istari`, `.gradle`, las carpetas de tests (`test`, `tests`, `__tests__`, `spec`), los `*.min.*`, los `*.test.*` y los `*.spec.*`, y los archivos de más de 1 MB.
- `buildSymbolIndex(root): { file: string, symbols: Symbol[] }[]`: solo archivos con símbolos, en orden alfabético.
- `renderSymbols(index): string`: `# Symbols` y, por archivo, `## path` seguido de `- \`name\` (kind) · path:line`.
- `mapStatus(cwd): { exists: boolean, behind: number | null }`. `behind` es `null` si no hay `commit` o si git falla.
- CLI `istari-map`:
  - `symbols [root]` escribe `<root>/.istari/map/symbols.md`;
  - `meta [root]` escribe `meta.json` con `{ commit: <HEAD o null>, date: <ISO>, istari: <versión de plugin.json> }`;
  - `stale [root]` imprime `up to date`, `N commits behind` o `unknown` (exit 0);
  - `check [root]` lista las rutas `path:line` o `` `path` `` citadas en `INDEX.md`, `areas/*.md`, `rules.md` y `flows/*.md` que ya no existen (exit 1 si hay alguna).
- El hook: `buildContext` usa `mapStatus` (se quita la lógica duplicada); cuando `behind === null` y el mapa existe, la línea dice `read .istari/map/INDEX.md before searching the code (age unknown).`

- [ ] **Step 1: Write the failing tests**:
  - `extractSymbols` con un fragmento por lenguaje (JS, Python y Kotlin como mínimo), con número de línea exacto;
  - `listSourceFiles` en una carpeta sin git con `node_modules/x.js`, `src/a.min.js`, `src/big.js` (1.2 MB), `tests/a.test.js` y `src/ok.ts` → `['src/ok.ts']`;
  - `renderSymbols` produce `- \`foo\` (function) · src/ok.ts:3`;
  - `istari-map check` con un `INDEX.md` que cita `src/gone.ts:4` → exit 1 y lista `src/gone.ts`;
  - `mapStatus` con un `meta.json` sin `commit` → `{ exists: true, behind: null }`;
  - las pruebas del hook del plan 1 siguen pasando.
- [ ] **Step 2: Run** `npm test` → FAIL.
- [ ] **Step 3: Implement** `map.mjs`, la CLI, los `bin/` y el cambio del hook.
- [ ] **Step 4: Run** `npm test` → PASS. Run `node plugins/istari/lib/cli.mjs map symbols` sobre el propio repo de Istari → escribe `.istari/map/symbols.md` con `validateRegistry` y `syncBlocks`. **No versionar** esa salida: agregar `.istari/` al `.gitignore` de Istari.
- [ ] **Step 5: Commit** `git commit -m "feat: istari-map (símbolos, meta, stale, check)"`

---

### Task 2: `doctor` detecta skills bloqueadas y candidatas

**Files:** Modify `plugins/istari/lib/skills-index.mjs`, `tests/skills-index.test.mjs`.

**Interfaces:**
- `doctor()` devuelve además:
  - `blocked: string[]`: entradas del registro con `invocation: "skill"` cuya skill instalada tiene `disableModelInvocation: true`. Hay que pasarlas a `read-file`.
  - `candidates: string[]`: skills de los plugins que son dependencias de Istari y que no están en el registro. Recibe `pluginJson` como parámetro nuevo: `doctor({ home, registry, pluginJson })`.
- Del revisor del plan 1 (menores pasados aquí): `installedPlugins` respeta `enabledPlugins` de `~/.claude/settings.json` (un plugin desactivado no cuenta como presente); un manifest con `skills` como string se trata como una ruta; `locate` de un id con prefijo cae a la copia suelta del mismo nombre cuando el plugin no está, y `doctor` no la cuenta como faltante. Una prueba por cada uno.
- `formatDoctor` agrega las secciones «Registered as skill but now blocked (switch to read-file)» y «Not in the registry yet (candidates for /istari:maintain)».

- [ ] **Step 1: Write the failing tests**: una entrada `skill` con la skill instalada bloqueada → `blocked`; una skill de un plugin dependencia sin entrada → `candidates`; y una skill de un plugin que **no** es dependencia → no aparece.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** `npm test` → PASS.
- [ ] **Step 5: Run** `node plugins/istari/lib/cli.mjs doctor` en esta máquina y mostrar la salida; si hay `blocked` en el registro real, corregir esas entradas a `read-file` y anotar la decisión en el registro de avance.
- [ ] **Step 6: Commit** `git commit -m "feat: doctor detecta skills bloqueadas y candidatas"`

---

### Task 3: `istari-extras`

**Files:** Create `plugins/istari/lib/extras.mjs`, `bin/istari-extras`, `bin/istari-extras.cmd`. Modify `registry/skills.json` (clave `extraMarketplaces: { "agent-browser": "vercel-labs/agent-browser", "claude-plugins-official": "anthropics/claude-plugins-official" }`), `lib/cli.mjs` (subcomando `extras`). Test: `tests/extras.test.mjs`.

**Interfaces:**
- `planExtras(registry): { label: string, command: string, args: string[] }[]`:
  - las entradas `extra:<owner>/<repo>` se agrupan por repo en un solo `npx -y skills@latest add <owner/repo> -g -a claude-code -y --skill <id1> <id2> …`, con los ids ordenados alfabéticamente;
  - cada `extra:<plugin>@<mkt>` genera `claude plugin marketplace add <extraMarketplaces[mkt]>`, sin repetir marketplaces, y luego `claude plugin install <plugin>@<mkt>`;
  - si aparece `agent-browser:agent-browser`, se agrega `npm install -g agent-browser` (el CLI).
- CLI `istari-extras`: sin `--yes` imprime el plan numerado y sale con 0. Con `--yes`, primero comprueba que `npx`, `npm` y `claude` existan (con `where` en Windows y `which` en los demás); si falta alguno, dice cuál, no corre nada y sale con 1. Luego corre cada comando con `spawnSync` (sin shell), informa ✅/❌ por comando y sale con 1 si alguno falló.

- [ ] **Step 1: Write the failing tests**: `planExtras` sobre un registro de ejemplo agrupa 3 skills de un mismo repo en un comando; no repite `marketplace add`; incluye el CLI de agent-browser; y la CLI sin `--yes` no ejecuta nada (verificado con un `PATH` vacío: igual sale con 0 e imprime el plan).
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** `npm test` → PASS.
- [ ] **Step 5: Commit** `git commit -m "feat: istari-extras"`

---

### Task 4: Skill `map`

**Files:** Create `plugins/istari/skills/map/SKILL.md`, `skills/map/references/templates.md`. Modify `registry/skills.json`: área `map`, `command: "/istari:map"`, pasos `context`, `domain`, `apk`, con estas entradas:
- `context`: `codebase-onboarding` (extra:affaan-m/everything-claude-code, MIT) como suplente;
- `domain`: `mattpocock-skills:domain-modeling` como tool;
- `apk`: `android-reverse-engineering` como titular `read-file`, con `source: extra:SimoneAvogadro/android-reverse-engineering-skill`, Apache-2.0. Verificar el nombre de la skill en el repo al implementar.

**`SKILL.md`** (`name: map`, `disable-model-invocation: true`), según la spec §5.8:
- Modos: `init`, `update`, `explain <area>`, `trace <flow>` y `check`. Sin argumento: `init` si no existe `.istari/map/`, `update` si existe. La primera línea de la respuesta dice el modo.
- `init`:
  1. Preguntas primero, en un solo mensaje: qué es el producto, para quién, qué no dice el código, y cuáles son las reglas de negocio o los cálculos críticos.
  2. `istari-map symbols`.
  3. Recorrido por niveles. Si hay más de 15 carpetas con código, se detiene y pide permiso.
  4. Por área: leer, resumir en `areas/<area>.md` (interfaz, invariantes, efectos, archivos clave con `path:line`), soltar y pasar a la siguiente.
  5. `rules.md`.
  6. `glossary.md`.
  7. `questions.md`.
  8. `INDEX.md`, con 150 líneas como mucho.
  9. `istari-map meta`.
  10. Ofrecer agregar la línea al `CLAUDE.md`: «Before searching the code, read `.istari/map/INDEX.md`».
- `update`: `git diff --stat <commit>..HEAD`, releer solo las áreas tocadas, conservar las ediciones del usuario, borrar lo que el código contradice, y luego `symbols` y `meta`.
- `explain` y `trace`: solo el área o el flujo pedido, en `areas/` o `flows/`. Si el rastro se corta (despacho dinámico, servicio externo), decir dónde y por qué, sin inventar.
- `check`: solo lectura, con `istari-map check` y `istari-map stale`, y recomendar `update` o `init`.
- Etiquetas de evidencia en cada afirmación: `[code]`, `[inferred]` o `[user]`.
- `rules.md`: una tabla `| Rule | Formula / condition | Where (path:line) | Test | Origin | Evidence |`.
- `questions.md`: cada pregunta con estado `open` o `answered` y la respuesta del usuario.
- APK y apps compiladas: confirmar que la app es propia o está autorizada **antes** de descompilar. Si no, negarse. Usar el paso `apk`.
- `references/templates.md`: las plantillas de `INDEX.md`, de la ficha de área y de `rules.md`.
- Pie de créditos: «Ideas from rdilruba/codebase-map (MIT), ekuttan/codewiki (MIT), google/elephant-goldfish-model egm-bootstrap (Apache-2.0), DietrichGebert/ponytail codebase map (MIT) and SimoneAvogadro/android-reverse-engineering-skill (Apache-2.0); no text copied.»
- Bloque de ruteo e idioma.

- [ ] **Steps:** marcadores vacíos → FAIL; entradas y `routing:write` → PASS; commit `feat: skill map`.

---

### Task 5: Skills `setup` y `maintain`

**Files:** Create `skills/setup/SKILL.md`, `skills/setup/references/profile-template.md`, `skills/maintain/SKILL.md`. Modify `registry/skills.json`:
- área `setup` (`command: "/istari:setup"`, pasos `recommend` y `onboarding`): `claude-code-setup:claude-automation-recommender` como titular `read-file` (plugin:claude-code-setup@claude-plugins-official, Apache-2.0) y `codebase-onboarding` como suplente en `onboarding`;
- área `maintain` (`command: "/istari:maintain"`, paso `doctor`): sin entradas de terceros;
- `plugin.json`: agregar `claude-code-setup@claude-plugins-official`.

**`setup/SKILL.md`** (`name: setup`):
1. Leer el proyecto y correr el paso `recommend`.
2. Preguntar en un solo mensaje: stack, hosting y despliegue, comandos de prueba, lint y tipos, idioma, y reglas propias o changelog.
3. Escribir `.istari/profile.md` con la plantilla.
4. Correr `istari-doctor` y ofrecer, **con permiso por cada punto**: desinstalar directores que compiten, borrar copias sueltas duplicadas, `istari-extras --yes` y `/istari:map init`.
5. Ofrecer las líneas para el `CLAUDE.md`.

**`maintain/SKILL.md`** (`name: maintain`), según la spec §5.10:
1. Actualizar: `claude plugin marketplace update` y `claude plugin update istari@emory-studios`, y luego `npx -y skills@latest update -g -y`. **Pide permiso antes**, porque cambia la instalación del usuario.
2. Correr `istari-doctor` y presentar `missing`, `duplicates`, `competitors`, `critical`, `blocked` y `candidates`.
3. Proponer cambios concretos al registro (entradas nuevas, roles, `read-file`). **Nunca los aplica solo**; si el usuario acepta, edita el registro, corre `npm run routing:write` y las pruebas (cuando trabaja dentro del repo de Istari) o le indica cómo proponerlo como PR al repo.

Las dos llevan bloque de ruteo e idioma.

- [ ] **Steps:** marcadores vacíos → FAIL; entradas, dependencia y `routing:write` → PASS; validate; commit `feat: setup y maintain`.

---

### Task 6: Documentos e instalación real

**Files:** Modify `CHANGELOG.md`, `CREDITS.md` (rdilruba/codebase-map, ekuttan/codewiki, SimoneAvogadro/android-reverse-engineering-skill como «ideas, no text copied»), `README.md` / `README.es.md` (comandos `map`, `setup`, `maintain`, `istari-map`, `istari-extras`; problemas frecuentes: «agent-browser se cuelga en Windows → la suplente es Playwright»; «el mapa quedó viejo → `/istari:map update`»).

- [ ] **Step 1: Run** `npm test` → créditos FAIL. **Step 2: Write.** **Step 3: Run** `npm test` → PASS; validate.
- [ ] **Step 4: Commit y push.**
- [ ] **Step 5: Instalación real (preguntar al usuario antes, una sola vez):**
  1. `claude plugin marketplace add "<repo>"`.
  2. `claude plugin install istari@emory-studios`.
  3. Comprobar que se instalaron las dependencias, que aparecen los comandos `/istari:*` y que el hook inyecta su texto.
  4. Correr `istari-doctor` y mostrarle al usuario los duplicados y los competidores **sin borrar nada**.
