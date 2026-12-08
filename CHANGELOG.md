# Changelog

All notable changes to Istari. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: [SemVer](https://semver.org/) — major when the norms or commands change, minor for a new area, command or skill, patch for fixes.

## [0.2.0] - 2026-12-08

### Added
- `istari-usage`: how many tokens the current task used and its share of the weekly limit, by model, subagent and active skill, plus the week so far; `istari-usage session` gives the total and lists every task of the session. A task runs from one message of yours to the next. It reads Claude Code's local transcripts and sends nothing anywhere.
  - The share is an estimate. It is measured against what this machine had spent, at API list prices, when it last hit the weekly limit (within four weeks); without one it shows the API-price equivalent instead. Use on other machines or on claude.ai is not counted.
  - The first run reads the last four weeks of transcripts and can take several seconds; later runs read only what changed. The cache, `istari/usage-cache.json` in Claude's config folder, holds costs and times but no conversation text.
- The director's report ends with a `Usage:` line.

## [0.1.2] - 2026-12-03

### Added
- `istari-map html`: an interactive map of the project in one self-contained page (modules with their rules, untested rules and open questions; rules with search and module filter; glossary; questions). Works on desktop and phone (rules stack as cards on narrow screens), light and dark. The map skill now asks whether you want it and regenerates it after each update.

### Fixed
- `istari-map check` no longer reports API routes or absolute server paths (`/reportes/...`, `/run/...`) as missing files.
- The stale-map notice ignores commits that only touch `.istari/`, so committing the map does not make it look one commit behind.
- `istari-extras` finds `claude` inside the VS Code extension when it is not on PATH, and quotes its path when it has spaces.

## [0.1.1] - 2026-12-03

### Fixed
- The Playwright backup of the design area is `document-skills:webapp-testing` (it ships with the document-skills dependency); it is no longer an optional extra, so it no longer duplicates a loose copy.
- README: what to do when `istari-extras` reports `claude` missing from PATH (Claude Code used only from the VS Code extension).

## [0.1.0] - 2026-12-03

### Added
- The `istari` director: sizes each task (S, M, L), routes it to an area and to one titular skill per step, verifies and reports the skills it used.
- Areas: `/istari:engineering` (adapted from nova-cz's ingenieria-pro), `/istari:security` (adapted from nova-cz's seguridad-web), `/istari:design` (adapted from nova-cz's disenio-web-pro), `/istari:content`, `/istari:video` and `/istari:docs`, each usable on its own.
- `/istari:map` with `istari-map` (symbol index without a model, map metadata, staleness and drift checks): areas, business rules and calculations, flows, glossary and questions in `.istari/map/`.
- `/istari:setup` (project profile, cleanup, extras, map) and `/istari:maintain` (update, audit, propose registry changes).
- `istari-extras`: shows and, with `--yes`, installs the optional extras.
- `istari-doctor` also reports newly blocked skills and candidates; respects disabled plugins and loose copies.
- `/istari:council` (voices with a dissenter) and `/istari:review` (cold review with a verdict).
- A skill may serve several steps in the registry (for example impeccable as a build backup and as a craft critic).
- Agents with a fixed model: `istari-scout` (haiku), `istari-writer` (sonnet), `istari-planner` and `istari-reviewer` (opus).
- SessionStart hook: precedence between plugins, the never-cut list, the backup rule for missing skills and a stale-map notice.
- Five behavior evals for `claude plugin eval` (`npm run eval:build` builds the copy they run on) and a medieval icon.
- `istari-locate` (finds a skill's SKILL.md) and `istari-doctor` (missing skills, duplicates, competing directors, critical-risk skills).
- The skill registry as the single source of routing; every area's table is generated from it.
- `NORMS.md`, `CREDITS.md`, README in English and Spanish.

### Skills
- core: `ponytail:ponytail-review` (simplicity review), `egm:egm-synthesizer` (cold review), `superpowers:verification-before-completion` (verify), `unslop:audit` (craft review, backup `impeccable:impeccable`).
- engineering: `superpowers:brainstorming`, `superpowers:writing-plans`, `mattpocock-skills:to-spec`, `mattpocock-skills:codebase-design`, `context7`, `mattpocock-skills:tdd`, `superpowers:systematic-debugging`, `mattpocock-skills:code-review`, `superpowers:finishing-a-development-branch`, `superpowers:subagent-driven-development` as titulars.
- design: `ui-ux-pro-max:ui-ux-pro-max`, `frontend-design:frontend-design`, `emil:animate`, `emil:remove-animations`, `web-design-guidelines` (extra), `unslop:audit`, `agent-browser:agent-browser` (extra) as titulars.
- content: Corey Haines's `marketing-skills` for context, research, strategy, copy, editing, social, SMS, offers and council.
- video: `marketing-skills:video`, `remotion-video-creation`, `manim-video`, `video-editing` (extras).
- docs: `document-skills` (docx, pdf, pptx, xlsx), `mattpocock-skills:writing-for-agents`, `living-docs-governance` and `perfect-docs` (extras).
- map: `android-reverse-engineering` (extra, own or authorized apps only), `codebase-onboarding` (extra), `mattpocock-skills:domain-modeling`.
- setup: `claude-code-setup:claude-automation-recommender`.
- security: `supply-chain-risk-auditor`, `static-analysis:semgrep`, `backend-api-security` security coder, `security-review` as titulars; `security-guidance` hooks.

### Dependencies
- superpowers, security-guidance (claude-plugins-official); ponytail; egm; mattpocock-skills (mattpocock); backend-development, database-design, python-development, javascript-typescript, backend-api-security (claude-code-workflows); static-analysis, supply-chain-risk-auditor (trailofbits); frontend-design (claude-plugins-official); ui-ux-pro-max; emil (emilkowalski); impeccable; unslop; marketing-skills (marketingskills); document-skills (anthropic-agent-skills); claude-code-setup (claude-plugins-official).
