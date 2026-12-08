# Istari

*by Emory Studios* · [Leer en español](README.es.md)

A director plugin for Claude Code. You probably have dozens of skills from different authors, and they compete: three methods with their own mandatory steps, duplicates, rules injected by hooks that contradict each other. Istari puts one director in front of them. It sizes each task, routes it to the right area and to **one titular skill per step**, convenes a council when a decision weighs, verifies with real output, and tells you which skills it used.

> The Istari were sent to Middle-earth to counsel and unite the free peoples, not to rule them. Istari coordinates other authors' skills without replacing them.

## Install

0. Add the marketplaces Istari depends on. Claude Code installs a plugin's dependencies only from marketplaces you have already added, and Istari does not load until all of them are present. Paste these lines (skip any you already have):
   ```
   /plugin marketplace add DietrichGebert/ponytail
   /plugin marketplace add google/elephant-goldfish-model
   /plugin marketplace add mattpocock/skills
   /plugin marketplace add wshobson/agents
   /plugin marketplace add trailofbits/skills
   /plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill
   /plugin marketplace add emilkowalski/skills
   /plugin marketplace add pbakaus/impeccable
   /plugin marketplace add 0design/unslop-skill
   /plugin marketplace add coreyhaines31/marketingskills
   /plugin marketplace add anthropics/skills
   ```
1. Add the Istari marketplace:
   ```
   /plugin marketplace add Robertsrf/istari
   ```
2. Install Istari. Its dependencies (Superpowers, ponytail, EGM, unslop, Matt Pocock's, Emil Kowalski's and Corey Haines's skills, UI UX Pro Max, impeccable, frontend-design, Anthropic's document skills, wshobson's agents, Trail of Bits) install with it:
   ```
   /plugin install istari@emory-studios
   ```
3. Reload:
   ```
   /reload-plugins
   ```
4. Check the result: run `istari-doctor` in the terminal Claude uses (Istari's `bin/` is on that PATH).
5. In each project, run `/istari:setup` once. It offers the optional extras (Vercel's web guidelines, agent-browser, Context7, a few ECC and Matt Pocock skills) and the project map.

**Requirements:** Claude Code 2.1.323 or later, Node.js 18+, git.

## First use

Just ask for what you need. For any non-trivial task, Istari's director loads first, decides the size (S, M, L) and the area, and follows the area's routing table. To skip the director, call an area directly.

## Commands (v0.2)

| Command | What it does |
|---|---|
| `/istari:engineering` | Build or change code: understand, spec, design, build test-first, debug, review, finish |
| `/istari:security` | Secrets, server-side validation, auth, forms and abuse, headers, dependencies, final review |
| `/istari:design` | Pages and apps with one visual direction (`DESIGN.md`), motion with purpose, quality checks, browser review |
| `/istari:content` | Product context, research, strategy, copy, editing, social, SMS/WhatsApp, offers, marketing council |
| `/istari:video` | Video approach, programmatic video, animated explainers, editing |
| `/istari:docs` | Word, PDF, slides, spreadsheets, docs for agents, living docs, documentation sites |
| `/istari:council` | Short voices on a weighty decision, with a dissenter |
| `/istari:review` | Cold review of a diff, branch or document, with a verdict |
| `/istari:map` | A map of your project for Claude: symbols, areas, business rules and calculations, flows, glossary, open questions (`init`, `update`, `explain`, `trace`, `check`) |
| `/istari:setup` | First time in a project: stack and hosting questions, `.istari/profile.md`, cleanup, extras, map |
| `/istari:maintain` | Update everything, audit what is installed, propose registry changes |
| `istari-doctor` (shell) | Missing skills, duplicates, competing directors, critical-risk, blocked and candidate skills |
| `istari-map` (shell) | `symbols`, `meta`, `stale`, `check` and `html` (interactive map) for `.istari/map/` |
| `istari-extras` (shell) | Shows the optional extras; `--yes` installs them |
| `istari-usage` (shell) | Tokens and share of the weekly limit the current task used, by model, subagent and active skill; `istari-usage session` lists every task. Reads Claude Code's local transcripts; nothing leaves your machine |
| `istari-locate <id>` (shell) | Path of a skill's SKILL.md |


## Update

```
/plugin marketplace update emory-studios
claude plugin update istari@emory-studios
/reload-plugins
```
To update automatically: `/plugin` → Marketplaces → emory-studios → enable auto-update.

## Uninstall

```
claude plugin uninstall istari@emory-studios
claude plugin prune
```
`prune` removes the dependencies that only Istari needed.

## Troubleshooting

| Problem | What to do |
|---|---|
| "istari will not load without them" after installing | A dependency's marketplace was missing. Add it (step 0) and run `/reload-plugins`: missing dependencies install automatically. |
| A dependency did not install | Run `istari-doctor`; install the missing plugin by hand with `/plugin install <name>@<marketplace>`, then `/reload-plugins`. |
| Duplicate skills (a loose copy and a plugin copy) | `istari-doctor` lists them. Remove the loose copy from `~/.claude/skills/` if you no longer need it. |
| Another director plugin is installed (for example nova-cz) | It competes with Istari. Istari tells Claude to ignore it; uninstall it with `claude plugin uninstall <name>`. |
| `context7` does not answer | It needs authorization: run `/mcp` in an interactive session. Istari falls back to web search. |
| Paths with spaces | Supported. If a shell command fails, quote the path. |
| `istari-extras` says `claude` is missing from PATH | You use Claude Code only from the VS Code extension. Add the extension's `resources/native-binary` folder to PATH for that command, or run the listed commands in Claude Code with `/plugin`. |
| agent-browser hangs (seen on Windows) | Istari falls back to Playwright (`webapp-testing`) and says so. |
| The map is out of date | The session start says how many commits behind it is; run `/istari:map update`. |
| A skill says it cannot be invoked | Expected for skills with `disable-model-invocation`. Istari reads them with `istari-locate`. |

## How it decides

- [`plugins/istari/NORMS.md`](plugins/istari/NORMS.md): precedence, permissions, what is never cut, models, licenses.
- `plugins/istari/registry/skills.json`: which skill is titular, backup or tool at each step. Each area's table is generated from it.

## Credits

Istari stands on the work of many authors. See [CREDITS.md](CREDITS.md).

## License

MIT © 2026 Emory Studios. Third-party skills keep their own licenses.
