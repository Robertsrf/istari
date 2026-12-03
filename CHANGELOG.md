# Changelog

All notable changes to Istari. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: [SemVer](https://semver.org/) — major when the norms or commands change, minor for a new area, command or skill, patch for fixes.

## [0.1.0] - Unreleased

### Added
- The `istari` director: sizes each task (S, M, L), routes it to an area and to one titular skill per step, verifies and reports the skills it used.
- Areas: `/istari:engineering` (adapted from nova-cz's ingenieria-pro) and `/istari:security` (adapted from nova-cz's seguridad-web), each usable on its own.
- Agents with a fixed model: `istari-scout` (haiku), `istari-writer` (sonnet), `istari-planner` and `istari-reviewer` (opus).
- SessionStart hook: precedence between plugins, the never-cut list and a stale-map notice.
- `istari-locate` (finds a skill's SKILL.md) and `istari-doctor` (missing skills, duplicates, competing directors, critical-risk skills).
- The skill registry as the single source of routing; every area's table is generated from it.
- `NORMS.md`, `CREDITS.md`, README in English and Spanish.

### Skills
- core: `ponytail:ponytail-review` (simplicity review), `egm:egm-synthesizer` (cold review), `superpowers:verification-before-completion` (verify).
- engineering: `superpowers:brainstorming`, `superpowers:writing-plans`, `mattpocock-skills:to-spec`, `mattpocock-skills:codebase-design`, `context7`, `mattpocock-skills:tdd`, `superpowers:systematic-debugging`, `mattpocock-skills:code-review`, `superpowers:finishing-a-development-branch`, `superpowers:subagent-driven-development` as titulars.
- security: `supply-chain-risk-auditor`, `static-analysis:semgrep`, `backend-api-security` security coder, `security-review` as titulars; `security-guidance` hooks.

### Dependencies
- superpowers, security-guidance (claude-plugins-official); ponytail; egm; mattpocock-skills (mattpocock); backend-development, database-design, python-development, javascript-typescript, backend-api-security (claude-code-workflows); static-analysis, supply-chain-risk-auditor (trailofbits).
