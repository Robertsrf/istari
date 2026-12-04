---
name: map
description: Istari project map. Reads a website, web app or Android app deeply - its logic, its calculations and business rules, its code - asks what the code cannot say, and writes a structured map in .istari/map/ so Claude goes straight to the functions and areas it needs instead of reading the whole system every time. Modes - init, update, explain, trace, check.
disable-model-invocation: true
---

# Istari · map

The map is for the next agent session: it should find any function, rule or flow from `INDEX.md` in one or two reads.

## Modes

| Mode | Use | Writes |
|---|---|---|
| `init` | No `.istari/map/` yet | Everything |
| `update` | After changes | Only what changed |
| `explain <area>` | One feature or domain | `areas/<area>.md` |
| `trace <flow>` | One user action end to end | `flows/<flow>.md` |
| `check` | Is the map still true? | Nothing |

No mode given: `init` if `.istari/map/` does not exist, otherwise `update`. State the mode in the first line of your reply.

## init

1. **Questions first, in one message.** What the product is and who uses it; what the code will not tell you (business context, terms, upcoming changes); which business rules or calculations are critical. If the user cannot answer, scan first (the `context` step) and come back with your best guesses to confirm.
2. **Symbols:** run `istari-map symbols` (no model, seconds). It writes `symbols.md`: every top-level function, class and export with `path:line`.
3. **Walk by levels**, from the entry points (routes, screens, CLI, jobs) inward. Skip generated, vendored and test code. **If more than 15 folders hold code, stop and ask before going on.**
4. **One area at a time:** read it, write `areas/<area>.md` (template in `references/templates.md`: interface, invariants, side effects, key files with `path:line`), then drop the details from your working memory and move to the next area. Never hold the whole codebase at once.
5. **Rules and calculations** in `rules.md`: every business rule, formula, threshold, rounding or permission, with where it lives, the test that covers it (or "no test"), and who decided it when the code or history says so.
6. **Glossary** in `glossary.md`: the business words as the code and the user use them. The domain step helps.
7. **Questions** in `questions.md`: what the code could not settle, each `open` or `answered` with the user's answer.
8. **INDEX.md**, at most 150 lines: what the system is, the areas with one line each and their file, where the rules and flows are, the commands to build and test, and "start here" pointers.
9. Run `istari-map meta` (records the commit).
10. Offer to add to the project's `CLAUDE.md`: "Before searching the code, read `.istari/map/INDEX.md`." Ask first.
11. Ask whether the user wants an **interactive map**: `istari-map html` writes `.istari/map/map.html`, one self-contained page (modules, rules with search and filter, glossary, open questions) that works on desktop and phone. Regenerate it after every `update`.

## update

Read `INDEX.md` and `meta.json`; run `git diff --stat <commit>..HEAD`; re-read only the touched areas; keep what is still true, including the user's own edits; delete what the code now contradicts; then `istari-map symbols` and `istari-map meta` (and `istari-map html` if the interactive map exists). Report what changed in the repo, which map files changed and which were left alone. If the map is too far behind to patch coherently, say so and recommend `init`.

## explain and trace

Only the named area or flow. Follow imports, calls, routes and data writes. Where the trail stops (dynamic dispatch, an external service, a runtime plugin), say where and why; never invent the rest. If nothing matches the name, list the closest candidates.

## check

Read-only. Run `istari-map check` (paths the map cites that no longer exist) and `istari-map stale` (commits behind). Report drift worst first and recommend `update` or `init`.

## Evidence

Every claim in the map carries one label: `[code]` read in the code, `[inferred]` deduced, `[user]` said by the user. Never present an inference as a fact.

## Compiled apps (APK, JAR, AAR)

**Only apps the user owns or is authorized in writing to analyze.** Ask before decompiling; without that confirmation, refuse. Then use the `apk` step (jadx or Fernflower) and map the decompiled sources the same way, marking names that obfuscation hides.

## Routing

<!-- istari:routing:start -->
| Step | Titular | Backup | Also | How to call |
|---|---|---|---|---|
| context | — | `codebase-onboarding` | — | Skill `codebase-onboarding` |
| domain | — | — | `mattpocock-skills:domain-modeling` | Skill `mattpocock-skills:domain-modeling` |
| apk | `android-reverse-engineering` | — | — | Skill `android-reverse-engineering` |
<!-- istari:routing:end -->

Reply in the user's language; write the map's content in the user's language too.

---
Ideas from rdilruba/codebase-map (MIT), ekuttan/codewiki (MIT), google/elephant-goldfish-model egm-bootstrap (Apache-2.0), DietrichGebert/ponytail codebase map (MIT) and SimoneAvogadro/android-reverse-engineering-skill (Apache-2.0); no text copied.
