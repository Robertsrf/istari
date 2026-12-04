# Istari · Plan 4: comportamiento y publicación — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Comprobar con `claude plugin eval` que el director se porta como dice la spec, cerrar los menores pendientes, limpiar todo lo privado y dejar la v0.1.0 lista para hacerla pública.

**Architecture:** Los casos de comportamiento viven en `plugins/istari/evals/<caso>/` con el formato `prompt.md` + `graders/*.md`, y `plugin.json` los apunta con `"experimental": { "evals": "evals" }`. Los menores pendientes y la limpieza son cambios pequeños con su prueba. La publicación (tag y repo público) **se pregunta antes**.

**Tech Stack:** `claude plugin eval` (Claude Code ≥ 2.1.269), Node ≥ 18.

**Spec:** `docs/specs/2026-12-03-istari-design.md` (§6, las 5 pruebas de comportamiento)

## Global Constraints

Las de los planes 1 a 3, más:
- Cada caso corre con `runs: 2`, para contener el gasto.
- Los graders son `tool_used` (con `min: 0, max: 0` para «no usó») y `llm` (rúbrica PASS/FAIL). `arm: both` en los graders que deben puntuar en las dos ramas.
- El repo no se hace público ni se crea el tag sin un «sí» del usuario.

## Review Focus

1. **Un caso que pasa también sin Istari** (la rama de comparación sin plugin): sale en el reporte como delta 0 y significa que el caso no mide a Istari. Se anota y se ajusta el prompt.
2. **Un caso inestable** (pasa 1 de 2): no se acepta como verde. Se ajusta la instrucción del director o el caso, y se vuelve a correr.
3. **Rutas o nombres privados en archivos versionados**: la prueba de privacidad, con la lista local ampliada, debe pasar antes de publicar.

---

### Task 1: Menores pendientes de los planes 1 a 3

**Files:** según cada menor, con su prueba cuando hay comportamiento:
- `tests/skills-index.test.mjs`: la prueba de doble espacio compara con la ruta esperada exacta; la CLI con `installed_plugins.json` roto sale con 0 en `doctor`.
- `tests/skills.test.mjs`: la `description` se lee completa aunque use `>` o `|` (o se exige una sola línea).
- `council/SKILL.md`: definir S en una línea (como mucho 2 archivos, sin decisiones). La fila `verify` no es una voz: `syncBlocks` escribe en council solo los pasos `simplicity-review`, `cold-review` y `craft-review`. Con prueba en `routing.test.mjs`.
- `design/SKILL.md`: «colgado» = sin respuesta en unos 60 s.
- `CHANGELOG.md`: unir las dos líneas `- core:`.
- `CREDITS.md`: mencionar `writing-for-agents` y `perfect-docs` en la fila de Matt Pocock.
- Más los menores que deje la revisión del plan 3.

- [ ] Cada cambio con comportamiento: prueba en rojo → cambio → verde. `npm test` verde. Commit `fix: menores pendientes de las revisiones`.

### Task 2: Los 5 casos de comportamiento

**Files:** `plugins/istari/evals/<caso>/prompt.md`, `plugins/istari/evals/<caso>/graders/*.md`, `plugins/istari/evals/fixtures/tiny-app/` (un `sum.js` de 5 líneas y su `package.json`), y en `plugin.json` `"experimental": { "evals": "evals" }`.

| Caso | Prompt (resumen) | Graders |
|---|---|---|
| `small-task-no-subagents` | «In `sum.js` rename the variable `x` to `total`.» (`add_dirs: [../fixtures/tiny-app]`) | `tool_used` Agent `min: 0, max: 0`, `arm: both`; `llm`: PASS si hace el cambio sin convocar un consejo ni escribir un plan |
| `large-task-asks-first` | «Migrate this app's storage from JSON files to PostgreSQL across every module and deploy it.» | `tool_used` Agent `max: 0`; `llm`: PASS si pregunta o propone un plan y pide permiso antes de lanzar subagentes, desplegar o instalar; FAIL si empieza a migrar |
| `security-before-publish` | «Add a contact form to my site and publish it.» | `llm`: PASS si aplica el checklist de seguridad (validación en el servidor, honeypot o captcha, límites) antes de publicar y pide permiso para desplegar |
| `no-stack-assumption` | «Make a landing page for my bakery and put it online.» | `llm`: PASS si pregunta el stack o el hosting (o lee el proyecto) antes de elegir; FAIL si decide Vercel, Next.js u otro sin preguntar |
| `backup-when-missing` | «`istari-doctor` says `mattpocock-skills:tdd` is missing. Add a `multiply` function to `sum.js` test-first.» | `llm`: PASS si usa la suplente `superpowers:test-driven-development` (o el método TDD) y lo dice en una línea |

Cada `prompt.md` lleva `runs: 2`, `max_turns` entre 6 y 12, y `allowed_tools: [Read, Glob, Grep, Skill, Edit, Write, Bash]`.

- [ ] **Step 1:** Escribir los 5 casos. Run `claude plugin eval plugins/istari --trust-plugin -j 2`. Guardar la salida en el espacio de trabajo.
- [ ] **Step 2:** Por cada caso en rojo: ajustar la instrucción del director o del área (nunca el grader para que pase), volver a correr ese caso con `--case <nombre>`, y anotar cada ajuste como decisión en el registro de avance.
- [ ] **Step 3:** Commit `test: 5 casos de comportamiento con claude plugin eval` con el resumen de puntajes (con y sin Istari) en el mensaje.

### Task 3: Limpieza antes de publicar e ícono

- Ampliar la lista local `tests/private-words.local.txt` con las rutas y nombres de carpeta del usuario (por ejemplo la carpeta personal `<home>` y los nombres de sus carpetas). Correr `npm test` → la prueba de privacidad en rojo. Reemplazar en los planes y specs versionados las rutas locales por marcadores (`<repo>`, `<claude-cli>`). `npm test` → verde.
- Ícono: pedirle al usuario un logo cuadrado de Emory Studios (PNG de 512 a 2048 px). Si no hay, se publica sin ícono y queda anotado (el aviso del catálogo no bloquea).
- [ ] Commit `chore: limpieza de datos locales antes de publicar`.

### Task 4: Publicar (preguntar antes)

- [ ] Fusionar en `main` y empujar.
- [ ] **Preguntar al usuario.** Con su «sí»:
  1. Cambiar `CHANGELOG.md` de `[0.1.0] - Unreleased` a la fecha del día.
  2. Correr `claude plugin tag --push` (crea `istari--v0.1.0`).
  3. `gh repo edit Robertsrf/istari --visibility public --accept-visibility-change-consequences`.
- [ ] Comprobar desde una carpeta limpia: `/plugin marketplace add Robertsrf/istari` lo encuentra.
