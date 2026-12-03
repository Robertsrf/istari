# Istari · Plan 2: áreas restantes, consejo y revisión — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sumar a Istari las áreas `design`, `content`, `video` y `docs`, y las skills `council` y `review`, con sus dependencias, entradas del registro y tablas generadas.

**Architecture:** Se reutiliza todo lo del plan 1: el registro como única fuente, `syncBlocks` para las tablas y las pruebas de skills, repo y registro. El único cambio de código: una skill puede aparecer en varios pasos, y `syncBlocks` también escribe la tabla de `core` en `council` y `review`.

**Tech Stack:** Node ≥ 18 sin dependencias, Markdown, JSON.

**Spec:** `docs/specs/2026-12-03-istari-design.md` (§5.5, §5.6, §5.12)

## Global Constraints

Las del plan 1, más:
- Las skills de Vercel (sin licencia declarada) y las de Trail of Bits solo se llaman. En el registro, las de Vercel llevan `license: "none declared (invoke only)"`.
- `agent-browser`, las skills de Vercel y las de ECC son `extra:` (las instala `install-extras` en el plan 3), nunca `dependencies`.
- `design` sigue la regla de disenio-web-pro: **una sola dirección visual en `DESIGN.md`**, que gana sobre lo que sugiera cualquier skill. Pie de crédito MIT a nova-cz.
- Ninguna área supone Next.js, Vercel ni otro stack o hosting: lo pregunta o lo lee del perfil.

## Review Focus

1. **La misma skill en dos pasos** (impeccable: suplente de `build` y de `craft-review`): el registro la acepta; el doctor y los créditos la cuentan una vez. Prueba en la Tarea 1.
2. **Un proyecto que no es React**: `design` no aplica `vercel-react-best-practices`. La regla va escrita en el `SKILL.md` y la verifica el caso de comportamiento 4 del plan 4.
3. **agent-browser colgado o ausente** (pasa en Windows): `design` usa la suplente (`webapp-testing`, Playwright) y lo dice. La regla está en el `SKILL.md`.
4. **Consejo en tarea S**: `council` se niega a convocarse en una tarea S y lo dice en una línea. La regla está en el `SKILL.md` y la verifica el caso 1 del plan 4.
5. **Revisión de un diff vacío**: `review` dice «nothing to review» y no lanza agentes. La regla está en el `SKILL.md`.

---

### Task 1: Una skill en varios pasos y tablas de `core` en `council` y `review`

**Files:**
- Modify: `plugins/istari/lib/registry.mjs`, `plugins/istari/lib/routing.mjs`, `plugins/istari/lib/skills-index.mjs` (`doctor`: ids sin repetir)
- Test: `tests/registry.test.mjs`, `tests/routing.test.mjs`, `tests/skills-index.test.mjs`

**Interfaces:**
- `validateRegistry`: la regla 1 pasa a ser «la terna (`id`, `area`, `step`) es única». Error: `duplicate entry: <id> in <area>/<step>`. El resto no cambia.
- `syncBlocks`: además de las áreas con `command` y del director, escribe `renderAreaTable(reg, 'core')` en `skills/council/SKILL.md` y en `skills/review/SKILL.md` (si existen).
- `doctor().missing` y `critical`: sin ids repetidos.

- [ ] **Step 1: Write the failing tests**:
  - `the same skill may serve two steps`: `impeccable:impeccable` como `suplente` en `design/build` y como `suplente` en `core/craft-review` → sin errores;
  - `the same skill twice in one step is reported` → `duplicate entry: p:a in engineering/build`;
  - `syncBlocks writes the core table into council and review`;
  - `doctor lists a missing skill once even if it serves two steps`.
- [ ] **Step 2: Run** `npm test` → las 4 FAIL.
- [ ] **Step 3: Implement** los tres cambios.
- [ ] **Step 4: Run** `npm test` → PASS.
- [ ] **Step 5: Commit** `git commit -m "feat: una skill puede servir varios pasos; core en council y review"`

---

### Task 2: Área `design`

**Files:**
- Create: `plugins/istari/skills/design/SKILL.md`
- Modify: `registry/skills.json` (área `design` con `command: "/istari:design"` y pasos `content`, `direction`, `build`, `stack-practices`, `motion`, `trim-motion`, `quality`, `pre-ship`, `browser`), `plugin.json` (dependencias), `.claude-plugin/marketplace.json` (`allowCrossMarketplaceDependenciesOn` + `ui-ux-pro-max-skill`, `emilkowalski`, `impeccable`, `unslop`)

Dependencias nuevas: `frontend-design@claude-plugins-official`, `ui-ux-pro-max@ui-ux-pro-max-skill`, `emil@emilkowalski`, `impeccable@impeccable`, `unslop@unslop`.

| step | titular | suplente | tool |
|---|---|---|---|
| content | — | — | `marketing-skills:copywriting` (skill; se agrega en la Tarea 3) |
| direction | `ui-ux-pro-max:ui-ux-pro-max` (skill; nextlevelbuilder/ui-ux-pro-max-skill; MIT) | `impeccable:impeccable` (skill; pbakaus/impeccable; Apache-2.0) | `ui-ux-pro-max:design-system` |
| build | `frontend-design:frontend-design` (skill; anthropics/claude-plugins-official; Apache-2.0) | `impeccable:impeccable` | — |
| stack-practices | — | — | `vercel-react-best-practices`, `vercel-composition-patterns` (skill; `extra:vercel-labs/agent-skills`; `license: "none declared (invoke only)"`; notes «React only») |
| motion | `emil:animate` (skill; emilkowalski/skills; MIT) | — | `emil:choreograph`, `emil:gestures`, `emil:apple-design` |
| trim-motion | `emil:remove-animations` (skill) | `emil:review-animations` (read-file) | — |
| quality | `web-design-guidelines` (skill; extra:vercel-labs/agent-skills; none declared) | `emil:emil-design-eng` (skill) | `emil:break-ui`, `emil:fix-layout-shift` |
| pre-ship | `unslop:audit` (skill; 0design/unslop-skill; MIT AND CC-BY-4.0) | — | — |
| browser | `agent-browser:agent-browser` (skill; `extra:agent-browser@agent-browser`; vercel-labs/agent-browser; Apache-2.0) | `webapp-testing` (skill; `extra:anthropics/skills`; Apache-2.0) | — |

`SKILL.md` (`name: design`, `disable-model-invocation: true`), adaptado de *disenio-web-pro*:
1. El contenido antes que el diseño: preguntar para quién es, qué acción se busca y los textos reales. No inventar logros, cifras ni clientes; marcar `[PENDING]`.
2. Una sola dirección visual escrita en `DESIGN.md` (paleta con tokens, como mucho 2 fuentes, escala, espaciado, radios, sombras, lo que no se hace). `DESIGN.md` gana sobre cualquier skill. Si el proyecto ya tiene un sistema de diseño o un `DESIGN.md`, se obedece ese.
3. Construir respetando el stack del proyecto. Las prácticas de Vercel solo si es React.
4. Movimiento solo donde comunica algo; respetar `prefers-reduced-motion`; al final, quitar lo que sobra.
5. Revisar con ojos: escritorio (1440 px) y móvil (390 px) en el navegador. Si agent-browser falla o se cuelga, usar la suplente y decirlo.
6. Antes de publicar: `pre-ship`, y luego `/istari:security` si hay formularios, APIs o claves.
7. Bloque de ruteo, «Never» (mezclar estilos sin pasar por `DESIGN.md`, animar por animar, gradientes o glass que no estén en `DESIGN.md`, inventar contenido), idioma y pie de crédito.

- [ ] **Step 1: Run** `npm test` después de crear el `SKILL.md` con los marcadores vacíos → `routing` FAIL.
- [ ] **Step 2: Write** las entradas, las dependencias y el allow-list; run `npm run routing:write`.
- [ ] **Step 3: Run** `npm test` → PASS. Run `claude plugin validate .` → OK.
- [ ] **Step 4: Commit** `git commit -m "feat: área design (adaptada de disenio-web-pro)"`

---

### Task 3: Área `content`

**Files:** Create `skills/content/SKILL.md`. Modify `registry/skills.json` (área `content`, `command: "/istari:content"`, pasos `context`, `research`, `strategy`, `write`, `edit`, `social`, `messaging`, `offer`, `council`), `plugin.json` (`marketing-skills@marketingskills`), marketplace (allow `marketingskills`).

Todas en `plugin:marketing-skills@marketingskills`, repo `coreyhaines31/marketingskills`, MIT, `skill`:

| step | titular | suplente |
|---|---|---|
| context | `marketing-skills:product-marketing` | `brand-voice` (`extra:affaan-m/everything-claude-code`, MIT) |
| research | `marketing-skills:customer-research` | `builtin:web-search` (`tool`) |
| strategy | `marketing-skills:content-strategy` | — |
| write | `marketing-skills:copywriting` | — |
| edit | `marketing-skills:copy-editing` | — |
| social | `marketing-skills:social` | — |
| messaging | `marketing-skills:sms` | — |
| offer | `marketing-skills:offers` | `marketing-skills:marketing-psychology` |
| council | `marketing-skills:marketing-council` | — |

Y en `design/content`, como `tool`: `marketing-skills:copywriting`.

`SKILL.md` (`name: content`):
- Primero el contexto del producto (`.agents/product-marketing.md` si existe).
- No inventar pruebas, cifras, testimonios ni urgencia; cada afirmación necesita fuente.
- Sin tics de IA («no es X, es Y», listas de «sin X, sin Y», frases que se alargan con comas). La voz de la marca del proyecto manda.
- Bloque de ruteo e idioma.

- [ ] **Steps:** igual que la Tarea 2 (marcadores vacíos → FAIL; entradas y `routing:write` → PASS; validate; commit `feat: área content`).

---

### Task 4: Área `video`

**Files:** Create `skills/video/SKILL.md`. Modify `registry/skills.json` (área `video`, `command: "/istari:video"`, pasos `strategy`, `programmatic`, `explainer`, `edit`).

| step | titular | suplente |
|---|---|---|
| strategy | `marketing-skills:video` (plugin:marketing-skills@marketingskills) | — |
| programmatic | `remotion-video-creation` (extra:affaan-m/everything-claude-code, MIT) | — |
| explainer | `manim-video` (extra:affaan-m/everything-claude-code) | — |
| edit | `video-editing` (extra:affaan-m/everything-claude-code) | — |

`SKILL.md` (`name: video`):
- Decidir primero el enfoque (grabación de pantalla, generado o con código) con la estrategia.
- La música y la edición se eligen para cada video, no se repiten por defecto.
- Si faltan las extras, usar la estrategia y ofrecer `install-extras`.
- Bloque de ruteo e idioma.

- [ ] **Steps:** como la Tarea 2; commit `feat: área video`.

---

### Task 5: Área `docs`

**Files:** Create `skills/docs/SKILL.md`. Modify `registry/skills.json` (área `docs`, `command: "/istari:docs"`, pasos `word`, `pdf`, `slides`, `spreadsheet`, `agent-docs`, `living-docs`, `docs-site`), `plugin.json` (`document-skills@anthropic-agent-skills`), marketplace (allow `anthropic-agent-skills`).

| step | titular | source / repo / license |
|---|---|---|
| word | `document-skills:docx` | plugin:document-skills@anthropic-agent-skills · anthropics/skills · Apache-2.0 (verificar la licencia en el repo al implementar; si es otra, usar esa) |
| pdf | `document-skills:pdf` | igual |
| slides | `document-skills:pptx` | igual |
| spreadsheet | `document-skills:xlsx` | igual |
| agent-docs | `mattpocock-skills:writing-for-agents` | plugin:mattpocock-skills@mattpocock · MIT |
| living-docs | `living-docs-governance` | extra:affaan-m/everything-claude-code · MIT |
| docs-site | `perfect-docs` | extra:mattpocock/skills · MIT |

`SKILL.md` (`name: docs`): elegir el formato por el destino del documento; preguntar el formato si no se dijo; bloque de ruteo e idioma.

- [ ] **Steps:** como la Tarea 2; commit `feat: área docs`.

---

### Task 6: `council` y `review`

**Files:** Create `skills/council/SKILL.md`, `skills/review/SKILL.md`. Modify `registry/skills.json`: paso `craft-review` en `core` con `unslop:audit` como titular e `impeccable:impeccable` como suplente.

**`council/SKILL.md`** (`name: council`, `disable-model-invocation: true`), según la spec §5.5:
- Voces: planificador (`istari-planner`), simplicidad (ponytail), seguridad (área security), calidad visual (`craft-review`), revisor en frío (`cold-review`) y un disidente: la voz que más choca con el plan, que escribe 3 razones en contra.
- Cuándo: en M solo si la decisión es irreversible o cruza áreas; en L siempre; **en S nunca** (lo dice en una línea).
- En línea por defecto. Con subagentes solo en L y con permiso, diciendo cuántos y con qué modelo.
- Salida de 3 a 5 líneas: la decisión, la objeción del disidente y cómo se atendió, y la alarma a vigilar.
- Bloque `core` generado, e idioma.

**`review/SKILL.md`** (`name: review`):
- Revisión en frío de un diff, una rama o un documento.
- Pasos: estándares y spec (`mattpocock-skills:code-review`), simplicidad (`ponytail:ponytail-review`), seguridad (`/istari:security` si hay superficie), calidad visual (`craft-review`, si hay interfaz), y en L, peces dorados (`cold-review`).
- Un diff vacío → «nothing to review», sin agentes.
- Salida: Must fix / Should fix / Nice to have, numerados, con veredicto.
- Bloque `core` generado, e idioma.

- [ ] **Step 1: Run** `npm test` con los dos `SKILL.md` y marcadores vacíos → `routing` FAIL.
- [ ] **Step 2: Write** el paso `craft-review` y los `SKILL.md`; `routing:write`.
- [ ] **Step 3: Run** `npm test` → PASS.
- [ ] **Step 4: Commit** `git commit -m "feat: council y review"`

---

### Task 7: Documentos del plan 2

**Files:** Modify `CHANGELOG.md` (en `0.1.0`: las nuevas áreas, skills y dependencias), `CREDITS.md` (filas: nextlevelbuilder/ui-ux-pro-max-skill, emilkowalski/skills, pbakaus/impeccable, 0design/unslop-skill, coreyhaines31/marketingskills, affaan-m/everything-claude-code, anthropics/skills, vercel-labs/agent-skills con «invoked only, no license declared», vercel-labs/agent-browser), `README.md` y `README.es.md` (tabla de comandos: design, content, video, docs, council, review; actualizar «Próximamente»), `plugins/istari/skills/istari/SKILL.md` (quitar «areas Istari does not cover yet» si ya no aplica a ninguna de las áreas de la spec).

- [ ] **Step 1: Run** `npm test` → la prueba de créditos FAIL (faltan los repos nuevos).
- [ ] **Step 2: Write** los documentos.
- [ ] **Step 3: Run** `npm test` → PASS; `claude plugin validate .` y `claude plugin validate plugins/istari` → OK.
- [ ] **Step 4: Commit** `git commit -m "docs: plan 2 en changelog, créditos y README"` y `git push`.
