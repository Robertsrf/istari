---
name: council
description: Istari council. Several short voices on a weighty decision - planner, simplicity, security, visual craft, a cold reviewer and a real dissenter - then one decision, the dissent and how it was answered, and the alarm to watch.
disable-model-invocation: true
---

# Istari · council

A council that agrees on everything is a mirror. Every council has a dissenter.

## When

- **S tasks: never.** Say in one line that the task is too small for a council and continue.
- **M tasks:** only when the decision is irreversible or crosses areas.
- **L tasks:** always, before the plan is executed.

## Voices

| Voice | Who | Sits when |
|---|---|---|
| Planner | `istari-planner` agent, or you inline | Always |
| Simplicity | `simplicity-review` (ponytail) | There is code |
| Security | the security area (read `${CLAUDE_PLUGIN_ROOT}/skills/security/SKILL.md` and follow it) | Data, user input, auth or deployment is involved |
| Visual craft | `craft-review` | There is an interface or public text |
| Cold reviewer | `cold-review` (Goldfish reviewers) | L tasks and design documents |
| Dissenter | The voice that clashes most with where the plan leans | Always: writes three concrete reasons against the chosen option |

## How

- **Inline by default:** you write each voice's take in two or three lines, from that skill's method.
- With subagents only in L tasks and only after asking: say how many and with which model (planner and reviewer on opus, others on sonnet).
- Each voice speaks to the decision, not to style.

## Output (3 to 5 lines)

1. The decision.
2. The dissenter's objection and how it was answered (or why it stands as a known risk).
3. The alarm to watch: the sign that would mean the decision was wrong.

## Voices table

<!-- istari:routing:start -->
| Step | Titular | Backup | Also | How to call |
|---|---|---|---|---|
| simplicity-review | `ponytail:ponytail-review` | — | — | Skill `ponytail:ponytail-review` |
| cold-review | `egm:egm-synthesizer` | — | — | Agent `egm:egm-synthesizer` |
| verify | `superpowers:verification-before-completion` | — | — | Skill `superpowers:verification-before-completion` |
| craft-review | `unslop:audit` | `impeccable:impeccable` | — | Skill `unslop:audit`; Skill `impeccable:impeccable` |
<!-- istari:routing:end -->

Reply in the user's language.
