---
name: engineering
description: Istari engineering area. Build or change code with small verified steps - understand, spec, design modules and APIs, build test-first, debug the root cause, review and finish the branch. Never assumes a stack.
disable-model-invocation: true
---

# Istari · engineering

Golden rule: **small, verified steps**. Nothing is done until a test you watched fail now passes, and the real output is shown.

## Before anything

- **Never assume the stack.** Read it from `.istari/profile.md`, the project's `CLAUDE.md` or its manifests (`package.json`, `pyproject.toml`, `build.gradle`, …). If it is still unclear, ask.
- Read `.istari/map/INDEX.md` when it exists and go straight to the files it points to instead of reading the whole codebase.
- Before using a library, check its current documentation (`library-docs` step) instead of trusting memory.

## Flow by size

- **S** (clear, at most 2 files, no decisions): `build` test-first → `verify` → report.
- **M** (several files or one decision): `understand` → `spec` (short plan) → `design` if there is a decision → `build` → `debug` when something fails → `review` → `finish`.
- **L** (several sessions, a new module, a migration, anything irreversible): `understand` → `multi-session-spec` → council → `execute-plan` (ask before launching subagents) → cold review → `finish`.

Each step uses the titular skill in the table; the backup only when the titular is missing or does not fit, and you say so.

The `review` titular (`mattpocock-skills:code-review`) runs its two axes in parallel subagents: in S and M tasks run both axes inline yourself; in L tasks ask before launching them.

## Routing

<!-- istari:routing:start -->
| Step | Titular | Backup | Also | How to call |
|---|---|---|---|---|
| understand | `superpowers:brainstorming` | `mattpocock-skills:grilling` | — | Skill `superpowers:brainstorming`; Skill `mattpocock-skills:grilling` |
| spec | `superpowers:writing-plans` | — | — | Skill `superpowers:writing-plans` |
| multi-session-spec | `mattpocock-skills:to-spec` | — | `mattpocock-skills:to-tickets` | read: `istari-locate mattpocock-skills:to-spec`; read: `istari-locate mattpocock-skills:to-tickets` |
| design | `mattpocock-skills:codebase-design` | `backend-development:architecture-patterns` | `mattpocock-skills:domain-modeling`, `backend-development:api-design-principles`, `database-design:postgresql-table-design` | Skill `mattpocock-skills:codebase-design`; Skill `backend-development:architecture-patterns`; Skill `mattpocock-skills:domain-modeling`; Skill `backend-development:api-design-principles`; Skill `database-design:postgresql-table-design` |
| library-docs | `context7` | `builtin:web-search` | — | MCP tools; built-in tool |
| build | `mattpocock-skills:tdd` | `superpowers:test-driven-development` | — | Skill `mattpocock-skills:tdd`; Skill `superpowers:test-driven-development` |
| language | — | — | `python-development:python-code-style`, `javascript-typescript:modern-javascript-patterns`, `javascript-typescript:typescript-advanced-types` | Skill `python-development:python-code-style`; Skill `javascript-typescript:modern-javascript-patterns`; Skill `javascript-typescript:typescript-advanced-types` |
| debug | `superpowers:systematic-debugging` | `mattpocock-skills:diagnosing-bugs` | — | Skill `superpowers:systematic-debugging`; Skill `mattpocock-skills:diagnosing-bugs` |
| review | `mattpocock-skills:code-review` | — | — | Skill `mattpocock-skills:code-review` |
| finish | `superpowers:finishing-a-development-branch` | — | `mattpocock-skills:pr` | Skill `superpowers:finishing-a-development-branch`; Skill `mattpocock-skills:pr` |
| execute-plan | `superpowers:subagent-driven-development` | `mattpocock-skills:implement-spec` | — | Skill `superpowers:subagent-driven-development`; read: `istari-locate mattpocock-skills:implement-spec` |
<!-- istari:routing:end -->

## Design rules

- Small interfaces over deep modules. External dependencies (database, email, third-party APIs) live behind an interface.
- Patterns only when they solve a problem that exists today. No layers "just in case".
- Validate at the edge (zod, pydantic or the project's own validator). Errors have one consistent shape.
- Data: versioned migrations, indexes for the real queries, transactions where there are invariants.
- Configuration comes from environment variables, validated at startup. Logs are useful and never carry secrets.

## Never

- Write code before it is clear what it must do.
- Say "done" without running the tests.
- Add dependencies or layers without a reason the user can see.
- Mix a refactor and a behavior change in one commit.
- Patch until it passes: find the root cause.

Reply in the user's language.

---
Adapted from *ingenieria-pro* by nova-cz (Miguel Angel Cruz Reyes), MIT License.
